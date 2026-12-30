-- Opérations sensibles : une seule transaction, contrôles refaits ici, jamais confiés à l'écran.
-- Les messages levés avec le code P0001 sont destinés à être affichés tels quels.

create function prive.exiger_gerant() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare r uuid := prive.mon_restaurant();
begin
  if r is null then raise exception 'Connectez-vous avec le compte du restaurant.'; end if;
  return r;
end $$;

create function prive.empreinte(jeton text) returns bytea language sql immutable set search_path = '' as
$$ select sha256(convert_to(jeton, 'UTF8')) $$;

-- Relie un client à une expérience, crée la relation et crédite la visite une seule fois.
create function prive.crediter_visite(e public.experiences, c uuid) returns int language plpgsql security definer set search_path = '' as $$
declare gain int; ajoute int;
begin
  insert into public.relations (restaurant_id, client_id) values (e.restaurant_id, c) on conflict do nothing;
  insert into public.experience_clients (experience_id, client_id, restaurant_id) values (e.id, c, e.restaurant_id) on conflict do nothing;
  select points_par_visite into gain from public.restaurants where id = e.restaurant_id;
  insert into public.points (restaurant_id, client_id, points, motif, detail, experience_id)
    values (e.restaurant_id, c, gain, 'visite', 'Visite n° ' || e.numero, e.id) on conflict do nothing;
  get diagnostics ajoute = row_count;
  return gain * ajoute;
end $$;

-- p_plats : [{"plat_id": "...", "quantite": 2}]. Le jeton n'est rendu qu'ici, une seule fois.
create function public.creer_ticket(p_table text, p_couverts int, p_plats jsonb, p_depense int default null)
returns table (experience_id uuid, numero int, jeton text, expire_le timestamptz)
language plpgsql security definer set search_path = '' as $$
declare
  r uuid := prive.exiger_gerant();
  n int; e public.experiences;
  secret text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''); -- 244 bits aléatoires
begin
  if prive.statut_abonnement(r) not in ('essai', 'actif') then
    raise exception 'Votre abonnement n’est pas actif. Contactez TablePulse pour créer de nouveaux tickets.';
  end if;
  if jsonb_typeof(p_plats) is distinct from 'array' or jsonb_array_length(p_plats) not between 1 and 40 then
    raise exception 'Choisissez au moins un plat servi.';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_plats) l(plat_id uuid, quantite int)
    left join public.plats p on p.id = l.plat_id and p.restaurant_id = r and p.retire_le is null
    where p.id is null) then
    raise exception 'Un des plats ne fait pas partie de votre menu.';
  end if;
  insert into prive.compteurs as c (restaurant_id, dernier_ticket) values (r, 1001)
    on conflict (restaurant_id) do update set dernier_ticket = c.dernier_ticket + 1 returning dernier_ticket into n;
  insert into public.experiences (restaurant_id, numero, table_no, couverts, depense, jeton_empreinte)
    values (r, n, trim(p_table), p_couverts, p_depense, prive.empreinte(secret)) returning * into e;
  insert into public.experience_plats (experience_id, plat_id, restaurant_id, quantite)
    select e.id, l.plat_id, r, sum(l.quantite) from jsonb_to_recordset(p_plats) l(plat_id uuid, quantite int) group by l.plat_id;
  perform prive.noter(r, 'Ticket créé', 'N° ' || n || ', table ' || e.table_no);
  return query select e.id, n, secret, e.expire_le;
end $$;

-- Ce que voit la personne qui scanne : le serveur retrouve seul le restaurant et les plats.
create function public.lire_visite(p_jeton text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'statut', case when e.annulee_le is not null then 'annulee' when e.expire_le <= now() then 'expiree'
      when e.couverts <= (select count(*) from public.avis a where a.experience_id = e.id) then 'complete' else 'ouverte' end,
    'restaurant', jsonb_build_object('nom', r.nom, 'slug', r.slug, 'points_par_visite', r.points_par_visite),
    'table', e.table_no, 'servie_le', e.servie_le,
    'plats', (select jsonb_agg(jsonb_build_object('id', p.id, 'nom', p.nom, 'photo', p.photo, 'quantite', l.quantite) order by p.nom)
      from public.experience_plats l join public.plats p on p.id = l.plat_id where l.experience_id = e.id))
  from public.experiences e join public.restaurants r on r.id = e.restaurant_id
  where e.jeton_empreinte = prive.empreinte(p_jeton)
$$;

-- p_notes : [{"plat_id": "...", "note": 4, "criteres": {}, "commentaire": null}]
create function public.envoyer_avis(p_jeton text, p_notes jsonb, p_service int default null, p_accueil int default null,
  p_globale int default null, p_recommande boolean default null, p_commentaire text default null, p_pseudo text default null)
returns table (avis_id uuid, points_gagnes int) language plpgsql security definer set search_path = '' as $$
declare e public.experiences; c uuid := prive.mon_client(); a uuid; gagnes int := 0; texte text := nullif(trim(p_commentaire), '');
begin
  -- Verrou : deux personnes qui envoient en même temps ne peuvent pas dépasser le nombre de couverts.
  select * into e from public.experiences where jeton_empreinte = prive.empreinte(p_jeton) for update;
  if e.id is null or e.annulee_le is not null then raise exception 'Ce QR n’est plus valable.'; end if;
  if e.expire_le <= now() then raise exception 'Ce QR a expiré. Il était valable 5 heures après le repas.'; end if;
  if (select count(*) from public.avis x where x.experience_id = e.id) >= e.couverts then
    raise exception 'Toutes les personnes de cette table ont déjà donné leur avis.';
  end if;
  if c is not null and exists (select 1 from public.avis x where x.experience_id = e.id and x.client_id = c) then
    raise exception 'Vous avez déjà donné votre avis sur ce repas.';
  end if;
  if texte is null and not exists (select 1 from jsonb_to_recordset(p_notes) n(note int) where n.note is not null) then
    raise exception 'Notez au moins un plat, ou laissez un commentaire.';
  end if;
  insert into public.avis (restaurant_id, experience_id, client_id, pseudo, note_service, note_accueil, note_globale, recommande, commentaire)
    values (e.restaurant_id, e.id, c, case when c is null then nullif(trim(p_pseudo), '') end, p_service, p_accueil, p_globale, p_recommande, texte)
    returning id into a;
  -- Un plat qui n'a pas été servi ici fait échouer tout l'envoi (clé étrangère).
  insert into public.avis_plats (avis_id, experience_id, plat_id, note, criteres, commentaire)
    select a, e.id, n.plat_id, n.note, coalesce(n.criteres, '{}'), nullif(trim(n.commentaire), '')
    from jsonb_to_recordset(p_notes) n(plat_id uuid, note int, criteres jsonb, commentaire text);
  if c is not null then gagnes := prive.crediter_visite(e, c); end if;
  return query select a, gagnes;
end $$;

create function public.repondre(p_avis uuid, p_texte text) returns void language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant();
begin
  if not exists (select 1 from public.avis where id = p_avis and restaurant_id = r) then raise exception 'Avis introuvable.'; end if;
  insert into public.reponses (avis_id, restaurant_id, texte) values (p_avis, r, trim(p_texte))
    on conflict (avis_id) do update set texte = excluded.texte, cree_le = now();
  perform prive.noter(r, 'Réponse publiée', p_texte);
end $$;

create function public.attribuer_recompense(p_client uuid, p_recompense uuid, p_motif text default 'Client fidèle')
returns text language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant(); g public.recompenses; s int; c text;
begin
  -- Verrou sur la relation : un double clic ne dépense pas deux fois les mêmes points.
  perform 1 from public.relations where restaurant_id = r and client_id = p_client for update;
  if not found then raise exception 'Cette personne n’est pas cliente de votre restaurant.'; end if;
  select * into g from public.recompenses where id = p_recompense and restaurant_id = r and actif;
  if g.id is null then raise exception 'Cette récompense n’est plus proposée.'; end if;
  s := prive.solde(r, p_client);
  if g.points > s then raise exception 'Il faut % points. Ce client en a %.', g.points, s; end if;
  c := upper(left(replace(gen_random_uuid()::text, '-', ''), 6));
  insert into public.attributions (restaurant_id, client_id, recompense_id, motif, code) values (r, p_client, g.id, p_motif, c);
  if g.points > 0 then
    insert into public.points (restaurant_id, client_id, points, motif, detail) values (r, p_client, -g.points, 'recompense', g.nom);
  end if;
  perform prive.noter(r, 'Récompense attribuée', g.nom);
  return c;
end $$;

-- Seul chemin vers un numéro : relation réelle + accord du client, une fiche à la fois, consultation notée.
create function public.consulter_telephone(p_client uuid) returns text language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant(); t text;
begin
  select p.telephone into t from public.relations l join public.clients_prives p on p.client_id = l.client_id
    where l.restaurant_id = r and l.client_id = p_client and l.contact_autorise_le is not null;
  if t is null then raise exception 'Ce client n’a pas autorisé votre restaurant à le contacter.'; end if;
  perform prive.noter(r, 'Numéro consulté', (select nom_public from public.clients where id = p_client));
  return t;
end $$;

-- Le restaurant décide pour les photos Story Time ; pour un avis, il ne peut que le signaler à TablePulse.
create function public.decider_story(p_story uuid, p_publier boolean, p_motif text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant();
begin
  if not p_publier and length(trim(coalesce(p_motif, ''))) < 3 then raise exception 'Indiquez le motif du refus.'; end if;
  -- Une décision déjà rendue ne se change plus ici : en cas de désaccord, TablePulse tranche.
  update public.stories set moderation = case when p_publier then 'publie' else 'retire' end::public.moderation,
    retrait_motif = case when p_publier then null else trim(p_motif) end
    where id = p_story and restaurant_id = r and moderation = 'en_attente';
  if not found then raise exception 'Cette publication n’est plus à vérifier.'; end if;
  perform prive.noter(r, case when p_publier then 'Photo publiée' else 'Photo refusée' end, coalesce(p_motif, ''));
end $$;

create function public.signaler_avis(p_avis uuid, p_motif text) returns void language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant();
begin
  if not exists (select 1 from public.avis where id = p_avis and restaurant_id = r) then raise exception 'Avis introuvable.'; end if;
  insert into public.moderations (restaurant_id, cible_type, cible_id, origine, motif) values (r, 'avis', p_avis, 'restaurant', trim(p_motif));
  perform prive.noter(r, 'Avis signalé à TablePulse', p_motif);
end $$;

-- ── Administration TablePulse ──────────────────────────────────────────────
create function public.activer_essai(p_restaurant uuid) returns timestamptz language plpgsql security definer set search_path = '' as $$
declare fin timestamptz;
begin
  if not prive.est_admin() then raise exception 'Réservé à TablePulse.'; end if;
  insert into public.abonnements as a (restaurant_id, essai_debut, essai_fin) values (p_restaurant, now(), now() + interval '1 month')
    on conflict (restaurant_id) do update set essai_debut = excluded.essai_debut, essai_fin = excluded.essai_fin where a.essai_debut is null
    returning essai_fin into fin;
  if fin is null then raise exception 'Ce restaurant a déjà eu son mois d’essai.'; end if;
  update public.restaurants set valide_le = coalesce(valide_le, now()) where id = p_restaurant;
  perform prive.noter(p_restaurant, 'Essai activé', 'Jusqu’au ' || to_char(fin, 'DD/MM/YYYY'));
  return fin;
end $$;

create function public.statut_restaurant(p_restaurant uuid) returns text language plpgsql stable security definer set search_path = '' as $$
begin
  if not prive.est_admin() and prive.mon_restaurant() is distinct from p_restaurant then raise exception 'Accès refusé.'; end if;
  return prive.statut_abonnement(p_restaurant);
end $$;

-- ── Droits d'appel ─────────────────────────────────────────────────────────
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on function prive.exiger_gerant(), prive.empreinte(text), prive.crediter_visite(public.experiences, uuid) from public, anon, authenticated;
-- Le QR fonctionne sans compte : le jeton secret sert de preuve.
grant execute on function public.lire_visite(text), public.envoyer_avis(text, jsonb, int, int, int, boolean, text, text) to anon, authenticated;
grant execute on function public.creer_ticket(text, int, jsonb, int), public.repondre(uuid, text), public.attribuer_recompense(uuid, uuid, text),
  public.consulter_telephone(uuid), public.decider_story(uuid, boolean, text), public.signaler_avis(uuid, text),
  public.activer_essai(uuid), public.statut_restaurant(uuid) to authenticated;
