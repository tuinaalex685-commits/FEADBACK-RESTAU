-- Étape 5 : le tableau de bord de TablePulse (D-53). Croissance, activité, commercial, argent, par période et par ville.
-- Les restaurants et clients d'exemple ne comptent nulle part. Rien d'existant n'est supprimé ni remplacé.

create function prive.exiger_admin() returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not prive.est_admin() then raise exception 'Réservé à TablePulse.'; end if;
end $$;

-- ── 1. L'argent. Une erreur s'annule, elle ne s'efface pas ─────────────────
-- L'identifiant vient de l'écran : un double clic ou un réseau qui répète n'enregistre qu'une fois.
create table public.paiements (
  id uuid primary key,
  restaurant_id uuid references public.restaurants on delete set null,
  restaurant_nom text not null,
  montant int not null check (montant between 1 and 100000000), -- francs CFA, sans décimales
  mois int not null check (mois between 1 and 24),
  moyen text not null check (moyen in ('especes', 'orange_money', 'moov_money', 'virement', 'autre')),
  recu_le date not null,
  avant timestamptz, -- fin d'abonnement avant ce paiement, rendue si on l'annule
  apres timestamptz not null,
  annule_le timestamptz,
  auteur uuid references auth.users on delete set null,
  cree_le timestamptz not null default now()
);
create index on public.paiements (restaurant_id, cree_le desc);
create index on public.paiements (recu_le desc);
create index on public.paiements (auteur);

create table public.depenses (
  id uuid primary key,
  libelle text not null check (length(libelle) between 2 and 100),
  categorie text not null check (categorie in ('site', 'communication', 'deplacement', 'materiel', 'equipe', 'autre')),
  montant int not null check (montant between 1 and 100000000),
  faite_le date not null,
  annulee_le timestamptz,
  auteur uuid references auth.users on delete set null,
  cree_le timestamptz not null default now()
);
create index on public.depenses (faite_le desc);
create index on public.depenses (auteur);

alter table public.paiements enable row level security;
alter table public.depenses enable row level security;
revoke all on public.paiements, public.depenses from public, anon, authenticated;

create function prive.fcfa(n int) returns text language sql immutable set search_path = '' as $$ select replace(to_char(n, 'FM999,999,999'), ',', ' ') || ' FCFA' $$;
create function prive.date_saisie(d date) returns date language plpgsql stable set search_path = '' as $$
declare jour date := (now() at time zone 'Africa/Ouagadougou')::date;
begin
  if d is null or d > jour or d < jour - 730 then raise exception 'Vérifiez la date : elle ne peut pas être à venir, ni remonter à plus de deux ans.'; end if;
  return d;
end $$;

create function public.enregistrer_paiement(p_id uuid, p_restaurant uuid, p_montant int, p_mois int, p_moyen text, p_date date) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare r public.restaurants; a public.abonnements; fin timestamptz;
begin
  perform prive.exiger_admin();
  select * into r from public.restaurants where id = p_restaurant for update;
  if r.id is null then raise exception 'Restaurant introuvable.'; end if;
  select apres into fin from public.paiements where id = p_id;
  if found then return fin; end if;
  if p_montant is null or p_montant not between 1 and 100000000 then raise exception 'Indiquez le montant reçu, en FCFA.'; end if;
  if p_mois is null or p_mois not between 1 and 24 then raise exception 'Un paiement couvre de 1 à 24 mois.'; end if;
  if p_moyen is null or p_moyen not in ('especes', 'orange_money', 'moov_money', 'virement', 'autre') then raise exception 'Choisissez le moyen de paiement.'; end if;
  insert into public.abonnements (restaurant_id) values (r.id) on conflict do nothing;
  select * into a from public.abonnements where restaurant_id = r.id;
  if a.suspendu_le is not null then raise exception 'Ce restaurant est suspendu. Rétablissez-le d’abord.'; end if;
  -- Les jours déjà acquis ne sont jamais perdus : l'abonnement commence quand l'essai ou le mois en cours finit.
  fin := greatest(a.paye_jusquau, a.essai_fin, now()) + make_interval(months => p_mois);
  insert into public.paiements (id, restaurant_id, restaurant_nom, montant, mois, moyen, recu_le, avant, apres, auteur)
    values (p_id, r.id, r.nom, p_montant, p_mois, p_moyen, prive.date_saisie(p_date), a.paye_jusquau, fin, auth.uid());
  update public.abonnements set paye_jusquau = fin where restaurant_id = r.id;
  update public.restaurants set valide_le = now() where id = r.id and valide_le is null;
  perform prive.noter(r.id, 'Paiement reçu', prive.fcfa(p_montant) || ', abonné jusqu’au ' || to_char(fin, 'DD/MM/YYYY'));
  return fin;
end $$;

create function public.annuler_paiement(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare p public.paiements;
begin
  perform prive.exiger_admin();
  perform 1 from public.restaurants where id = (select restaurant_id from public.paiements where id = p_id) for update;
  select * into p from public.paiements where id = p_id for update;
  if p.id is null or p.annule_le is not null then raise exception 'Ce paiement est déjà annulé.'; end if;
  if exists (select 1 from public.paiements x where x.restaurant_id = p.restaurant_id and x.annule_le is null and x.apres > p.apres) then
    raise exception 'Annulez d’abord le paiement plus récent de ce restaurant.';
  end if;
  update public.paiements set annule_le = now() where id = p_id;
  if p.restaurant_id is null then return; end if;
  update public.abonnements set paye_jusquau = p.avant where restaurant_id = p.restaurant_id;
  -- Il n'avait ouvert que grâce à ce paiement : il redevient « à activer ».
  update public.restaurants r set valide_le = null where r.id = p.restaurant_id and prive.statut_abonnement(r.id) = 'en_attente';
  perform prive.noter(p.restaurant_id, 'Paiement annulé', prive.fcfa(p.montant));
end $$;

create function public.enregistrer_depense(p_id uuid, p_libelle text, p_categorie text, p_montant int, p_date date) returns void language plpgsql security definer set search_path = '' as $$
declare l text := prive.propre(p_libelle, 100);
begin
  perform prive.exiger_admin();
  if l is null or length(l) < 2 then raise exception 'Dites à quoi a servi cette dépense.'; end if;
  if p_montant is null or p_montant not between 1 and 100000000 then raise exception 'Indiquez le montant dépensé, en FCFA.'; end if;
  if p_categorie is null or p_categorie not in ('site', 'communication', 'deplacement', 'materiel', 'equipe', 'autre') then raise exception 'Choisissez une catégorie.'; end if;
  insert into public.depenses (id, libelle, categorie, montant, faite_le, auteur) values (p_id, l, p_categorie, p_montant, prive.date_saisie(p_date), auth.uid()) on conflict (id) do nothing;
end $$;

create function public.annuler_depense(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform prive.exiger_admin();
  update public.depenses set annulee_le = now() where id = p_id and annulee_le is null;
  if not found then raise exception 'Cette dépense est déjà annulée.'; end if;
end $$;

-- Douze mois, du plus ancien au plus récent, puis les dernières lignes.
create function public.admin_argent() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare debut date := date_trunc('month', now() at time zone 'Africa/Ouagadougou')::date;
begin
  perform prive.exiger_admin();
  return jsonb_build_object(
    'mois', (select jsonb_agg(jsonb_build_object('mois', to_char(m, 'YYYY-MM-DD'),
        'recu', (select coalesce(sum(p.montant), 0) from public.paiements p where p.annule_le is null and p.recu_le >= m::date and p.recu_le < (m + interval '1 month')::date),
        'depense', (select coalesce(sum(d.montant), 0) from public.depenses d where d.annulee_le is null and d.faite_le >= m::date and d.faite_le < (m + interval '1 month')::date)) order by m)
      from generate_series(debut::timestamp - interval '11 months', debut::timestamp, interval '1 month') m),
    'recu_total', (select coalesce(sum(montant), 0) from public.paiements where annule_le is null),
    'depense_total', (select coalesce(sum(montant), 0) from public.depenses where annulee_le is null),
    'abonnes', (select count(*) from public.abonnements a join public.restaurants r on r.id = a.restaurant_id where not r.exemple and a.suspendu_le is null and a.paye_jusquau > now()),
    'paiements', (select coalesce(jsonb_agg(x.o order by x.j desc, x.le desc), '[]') from (select p.recu_le j, p.cree_le le, jsonb_build_object('id', p.id, 'nom', p.restaurant_nom, 'montant', p.montant, 'mois', p.mois,
        'moyen', p.moyen, 'le', p.recu_le, 'annule', p.annule_le is not null) o from public.paiements p order by p.recu_le desc, p.cree_le desc limit 60) x),
    'depenses', (select coalesce(jsonb_agg(x.o order by x.j desc, x.le desc), '[]') from (select d.faite_le j, d.cree_le le, jsonb_build_object('id', d.id, 'nom', d.libelle, 'categorie', d.categorie, 'montant', d.montant,
        'le', d.faite_le, 'annule', d.annulee_le is not null) o from public.depenses d order by d.faite_le desc, d.cree_le desc limit 60) x));
end $$;

-- ── 2. Suspendre, rétablir, noter ──────────────────────────────────────────
-- Suspendu : plus de tickets, et la page quitte le site. Rien n'est effacé, tout revient en le rétablissant.
create function public.suspendre_restaurant(p_restaurant uuid, p_suspendre boolean, p_motif text default null) returns void language plpgsql security definer set search_path = '' as $$
declare motif text := prive.propre(p_motif, 200);
begin
  perform prive.exiger_admin();
  perform 1 from public.restaurants where id = p_restaurant for update;
  if not found then raise exception 'Restaurant introuvable.'; end if;
  if p_suspendre then
    if motif is null or length(motif) < 3 then raise exception 'Indiquez pourquoi, en quelques mots.'; end if;
    insert into public.abonnements as a (restaurant_id, suspendu_le) values (p_restaurant, now()) on conflict (restaurant_id) do update set suspendu_le = now() where a.suspendu_le is null;
    if not found then raise exception 'Ce restaurant est déjà suspendu.'; end if;
    update public.restaurants set valide_le = null where id = p_restaurant;
    perform prive.noter(p_restaurant, 'Restaurant suspendu', motif);
  else
    update public.abonnements set suspendu_le = null where restaurant_id = p_restaurant and suspendu_le is not null;
    if not found then raise exception 'Ce restaurant n’est pas suspendu.'; end if;
    update public.restaurants set valide_le = now() where id = p_restaurant and prive.statut_abonnement(p_restaurant) <> 'en_attente';
    perform prive.noter(p_restaurant, 'Restaurant rétabli', '');
  end if;
end $$;

-- Notes de TablePulse. À part : le gérant peut lire sa ligne d'abonnement, jamais ceci.
create table prive.notes_commerciales (restaurant_id uuid primary key references public.restaurants on delete cascade, texte text not null check (length(texte) <= 1000), modifiee_le timestamptz not null default now());
alter table prive.notes_commerciales enable row level security;
revoke all on prive.notes_commerciales from public, anon, authenticated;
create function public.noter_restaurant(p_restaurant uuid, p_texte text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform prive.exiger_admin();
  if not exists (select 1 from public.restaurants where id = p_restaurant) then raise exception 'Restaurant introuvable.'; end if;
  insert into prive.notes_commerciales values (p_restaurant, left(trim(coalesce(p_texte, '')), 1000)) on conflict (restaurant_id) do update set texte = excluded.texte, modifiee_le = now();
end $$;

-- ── 3. Les restaurants ─────────────────────────────────────────────────────
create function public.admin_restaurants(p_texte text default '', p_statut text default null, p_ville text default null, p_limite int default 40) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare t text := prive.normaliser(left(coalesce(p_texte, ''), 60)); n int := least(greatest(coalesce(p_limite, 40), 1), 200);
begin
  perform prive.exiger_admin();
  return (with tous as (
      select r.id, r.nom, r.slug, r.photo, r.ville, r.quartier, r.telephone, r.cree_le, prive.statut_abonnement(r.id) statut, greatest(a.essai_fin, a.paye_jusquau) fin
      from public.restaurants r left join public.abonnements a on a.restaurant_id = r.id
      where not r.exemple and (p_ville is null or r.ville_slug = p_ville) and (t = '' or prive.normaliser(r.nom || ' ' || r.quartier || ' ' || r.ville) like '%' || t || '%')),
    vus as (select * from tous where p_statut is null or statut = p_statut
      order by array_position(array['en_attente', 'essai', 'actif', 'expire', 'suspendu'], statut), fin nulls last, cree_le desc, id limit n)
    select jsonb_build_object('total', (select count(*) from tous where p_statut is null or statut = p_statut),
      'par_statut', (select coalesce(jsonb_object_agg(s.statut, s.n), '{}') from (select statut, count(*) n from tous group by statut) s),
      'liste', coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'nom', v.nom, 'slug', v.slug, 'photo', v.photo, 'ville', v.ville, 'quartier', v.quartier, 'telephone', v.telephone, 'le', v.cree_le,
        'statut', v.statut, 'fin', v.fin,
        'plats', (select count(*) from public.plats p where p.restaurant_id = v.id and p.retire_le is null),
        'tickets', (select count(*) from public.experiences e where e.restaurant_id = v.id and e.servie_le > now() - interval '30 days' and e.annulee_le is null))
        order by array_position(array['en_attente', 'essai', 'actif', 'expire', 'suspendu'], v.statut), v.fin nulls last, v.cree_le desc, v.id), '[]'))
    from vus v);
end $$;

create function public.admin_restaurant(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform prive.exiger_admin();
  return (select jsonb_build_object('id', r.id, 'nom', r.nom, 'slug', r.slug, 'photo', r.photo, 'ville', r.ville, 'quartier', r.quartier, 'adresse', r.adresse, 'telephone', r.telephone, 'whatsapp', r.whatsapp, 'le', r.cree_le,
      'visible', r.valide_le is not null, 'statut', prive.statut_abonnement(r.id), 'fin', greatest(a.essai_fin, a.paye_jusquau), 'essai_fait', a.essai_debut is not null,
      'horaires', jsonb_array_length(r.horaires) > 0, 'position', r.lat is not null,
      'plats', (select count(*) from public.plats p where p.restaurant_id = r.id and p.retire_le is null),
      'plats_photo', (select count(*) from public.plats p where p.restaurant_id = r.id and p.retire_le is null and p.photo is not null),
      'tickets', (select count(*) from public.experiences e where e.restaurant_id = r.id and e.servie_le > now() - interval '30 days' and e.annulee_le is null),
      'dernier_ticket', (select max(e.servie_le) from public.experiences e where e.restaurant_id = r.id and e.annulee_le is null),
      'avis', (select count(*) from public.avis v where v.restaurant_id = r.id and v.cree_le > now() - interval '30 days'),
      'clients', (select count(*) from public.relations l where l.restaurant_id = r.id),
      'note', coalesce((select n.texte from prive.notes_commerciales n where n.restaurant_id = r.id), ''),
      'paye', (select coalesce(sum(p.montant), 0) from public.paiements p where p.restaurant_id = r.id and p.annule_le is null),
      'journal', (select coalesce(jsonb_agg(jsonb_build_object('id', j.id, 'action', j.action, 'detail', j.detail, 'le', j.cree_le) order by j.cree_le desc), '[]')
        from (select * from public.journal x where x.restaurant_id = r.id order by x.cree_le desc limit 12) j))
    from public.restaurants r left join public.abonnements a on a.restaurant_id = r.id where r.id = p_id and not r.exemple);
end $$;

-- ── 4. Les signalements : TablePulse tranche (D-36) ────────────────────────
-- Une ligne par contenu, même signalé plusieurs fois.
create function public.admin_signalements(p_limite int default 40) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform prive.exiger_admin();
  return (select coalesce(jsonb_agg(x.o order by x.le), '[]') from (
    select min(m.cree_le) le, jsonb_build_object('type', m.cible_type, 'id', m.cible_id, 'le', min(m.cree_le), 'restaurant', r.nom, 'slug', r.slug,
      'motifs', jsonb_agg(jsonb_build_object('origine', m.origine, 'motif', m.motif) order by m.cree_le),
      'contenu', case when m.cible_type = 'avis'
        then (select jsonb_build_object('texte', a.commentaire, 'nom', coalesce(c.nom_public, a.pseudo), 'moderation', a.moderation, 'retrait', a.retrait_motif, 'le', a.cree_le) from public.avis a left join public.clients c on c.id = a.client_id where a.id = m.cible_id)
        else (select jsonb_build_object('texte', s.legende, 'nom', c.nom_public, 'moderation', s.moderation, 'retrait', s.retrait_motif, 'le', s.cree_le,
          'photo', (select d.src from public.story_medias d where d.story_id = s.id and d.type = 'photo' order by d.position limit 1)) from public.stories s join public.clients c on c.id = s.client_id where s.id = m.cible_id) end) o
    from public.moderations m join public.restaurants r on r.id = m.restaurant_id
    where m.statut = 'a_traiter' and (m.cible_type = 'avis' and exists (select 1 from public.avis a where a.id = m.cible_id) or m.cible_type = 'story' and exists (select 1 from public.stories s where s.id = m.cible_id))
    group by m.cible_type, m.cible_id, r.id order by min(m.cree_le) limit least(greatest(coalesce(p_limite, 40), 1), 100)) x);
end $$;

create function public.trancher_signalement(p_type text, p_id uuid, p_en_ligne boolean, p_motif text default null) returns void language plpgsql security definer set search_path = '' as $$
declare r uuid; motif text := prive.propre(p_motif, 200); etat public.moderation := case when p_en_ligne then 'publie' else 'retire' end;
begin
  perform prive.exiger_admin();
  if p_en_ligne is null then raise exception 'Choisissez de garder ou de retirer.'; end if;
  if not p_en_ligne and (motif is null or length(motif) < 3) then raise exception 'Indiquez la raison du retrait : son auteur la lira.'; end if;
  update public.moderations set statut = case when p_en_ligne then 'conserve' else 'retire' end where cible_type = p_type and cible_id = p_id and statut = 'a_traiter' returning restaurant_id into r;
  if r is null then raise exception 'Ce signalement est déjà réglé.'; end if;
  if p_type = 'avis' then update public.avis set moderation = etat, retrait_motif = case when p_en_ligne then null else motif end where id = p_id;
  else update public.stories set moderation = etat, retrait_motif = case when p_en_ligne then null else motif end where id = p_id; end if;
  perform prive.noter(r, case when p_en_ligne then 'Contenu gardé par TablePulse' else 'Contenu retiré par TablePulse' end, coalesce(motif, ''));
end $$;

-- ── 5. L'accueil : ce qui attend, et ce qui s'est vraiment passé ───────────
-- Une seule lecture du registre des étapes donne la période, la précédente, la courbe et les villes.
create function public.admin_tableau(p_jours int default 30, p_ville text default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare j int := case when p_jours in (7, 30, 90) then p_jours else 30 end; fin date := (now() at time zone 'Africa/Ouagadougou')::date + 1; debut date := fin - j;
begin
  perform prive.exiger_admin();
  return (with resto as materialized (
      select r.id, r.ville, r.ville_slug, r.cree_le, prive.statut_abonnement(r.id) statut, a.essai_fin, a.paye_jusquau, a.essai_debut from public.restaurants r left join public.abonnements a on a.restaurant_id = r.id
      where not r.exemple and (p_ville is null or r.ville_slug = p_ville)),
    faits as materialized (
      select e.type, (e.cree_le at time zone 'Africa/Ouagadougou')::date jour, r.ville_slug, count(*)::int n
      from public.evenements e join resto r on r.id = e.restaurant_id
      where e.cree_le >= (debut - j)::timestamp at time zone 'Africa/Ouagadougou' and e.type in ('ticket', 'scan', 'visite', 'avis', 'cadeau_utilise') group by 1, 2, 3),
    -- Un client n'appartient à aucune ville : avec une ville choisie, on compte ceux qui y sont venus pour la première fois.
    arrivees as materialized (
      select (x.le at time zone 'Africa/Ouagadougou')::date jour, count(*)::int n from (
        select c.cree_le le from public.clients c where p_ville is null and not c.exemple and c.cree_le >= (debut - j)::timestamp at time zone 'Africa/Ouagadougou'
        union all select l.premiere_visite_le from public.relations l join resto r on r.id = l.restaurant_id where p_ville is not null and l.premiere_visite_le >= (debut - j)::timestamp at time zone 'Africa/Ouagadougou') x group by 1),
    mesures as (
      select f.type nom, coalesce(sum(f.n) filter (where f.jour >= debut), 0) n, coalesce(sum(f.n) filter (where f.jour < debut), 0) avant from faits f group by f.type
      union all select 'client', coalesce(sum(n) filter (where jour >= debut), 0), coalesce(sum(n) filter (where jour < debut), 0) from arrivees
      union all select 'restaurant', count(*) filter (where cree_le >= debut::timestamp at time zone 'Africa/Ouagadougou'),
        count(*) filter (where cree_le < debut::timestamp at time zone 'Africa/Ouagadougou' and cree_le >= (debut - j)::timestamp at time zone 'Africa/Ouagadougou') from resto)
    select jsonb_build_object('jours', j,
      'statuts', (select coalesce(jsonb_object_agg(s.statut, s.n), '{}') from (select statut, count(*) n from resto group by statut) s),
      'mesures', (select jsonb_object_agg(nom, jsonb_build_object('n', n, 'avant', avant)) from mesures),
      'courbe', (select jsonb_agg(jsonb_build_object('jour', to_char(d, 'YYYY-MM-DD'),
          'ticket', (select coalesce(sum(n), 0) from faits where type = 'ticket' and jour >= d::date and jour < d::date + pas.n),
          'avis', (select coalesce(sum(n), 0) from faits where type = 'avis' and jour >= d::date and jour < d::date + pas.n),
          'client', (select coalesce(sum(n), 0) from arrivees where jour >= d::date and jour < d::date + pas.n)) order by d)
        from (select case when j = 90 then 7 else 1 end n) pas, generate_series((case when j = 90 then fin - 91 else debut end)::timestamp, (fin - 1)::timestamp, make_interval(days => pas.n)) d),
      'parcours', jsonb_build_object('inscrits', (select count(*) from resto),
        'menu', (select count(*) from resto r where exists (select 1 from public.plats p where p.restaurant_id = r.id and p.retire_le is null)),
        'ouverts', (select count(*) from resto where essai_debut is not null or paye_jusquau is not null),
        'ticket', (select count(*) from resto r where exists (select 1 from public.experiences e where e.restaurant_id = r.id and e.annulee_le is null)),
        'abonnes', (select count(*) from resto where paye_jusquau is not null)),
      'villes', (select coalesce(jsonb_agg(jsonb_build_object('slug', v.ville_slug, 'nom', v.ville, 'restaurants', v.n,
          'tickets', (select coalesce(sum(f.n), 0) from faits f where f.ville_slug = v.ville_slug and f.type = 'ticket' and f.jour >= debut),
          'avis', (select coalesce(sum(f.n), 0) from faits f where f.ville_slug = v.ville_slug and f.type = 'avis' and f.jour >= debut)) order by v.n desc, v.ville), '[]')
        from (select ville_slug, min(ville) ville, count(*) n from resto group by ville_slug order by count(*) desc, min(ville) limit 40) v),
      'choix_villes', (select coalesce(jsonb_agg(jsonb_build_object('slug', v.ville_slug, 'nom', v.ville) order by v.ville), '[]') from (select ville_slug, min(ville) ville from public.restaurants where not exemple group by ville_slug) v),
      'finissent', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'nom', f.nom, 'statut', f.statut, 'fin', f.fin) order by f.fin), '[]') from (
        select r.id, x.nom, r.statut, greatest(r.essai_fin, r.paye_jusquau) fin from resto r join public.restaurants x on x.id = r.id
        where r.statut in ('essai', 'actif') and greatest(r.essai_fin, r.paye_jusquau) < now() + interval '7 days' order by 4 limit 20) f)));
end $$;

-- Ce que montre le cadre, sur chaque écran. Nul pour toute autre personne : pour elle, ces pages n'existent pas.
create function public.mon_administration() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('a_activer', (select count(*) from public.restaurants r where not r.exemple and prive.statut_abonnement(r.id) = 'en_attente'),
    'signalements', (select count(distinct (m.cible_type, m.cible_id)) from public.moderations m where m.statut = 'a_traiter'
      and (exists (select 1 from public.avis a where a.id = m.cible_id) or exists (select 1 from public.stories s where s.id = m.cible_id))))
  where (select prive.est_admin())
$$;

-- ── 6. Qui peut quoi ───────────────────────────────────────────────────────
revoke all on function prive.exiger_admin(), prive.date_saisie(date), prive.fcfa(int) from public, anon, authenticated;
do $$ declare f text; begin
  foreach f in array array['enregistrer_paiement(uuid, uuid, int, int, text, date)', 'annuler_paiement(uuid)', 'enregistrer_depense(uuid, text, text, int, date)', 'annuler_depense(uuid)', 'admin_argent()',
    'suspendre_restaurant(uuid, boolean, text)', 'noter_restaurant(uuid, text)', 'admin_restaurants(text, text, text, int)', 'admin_restaurant(uuid)', 'admin_signalements(int)',
    'trancher_signalement(text, uuid, boolean, text)', 'admin_tableau(int, text)', 'mon_administration()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
