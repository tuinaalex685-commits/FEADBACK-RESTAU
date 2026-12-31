-- Étape 4 : l'espace du restaurant. Un gérant crée son restaurant, remplit son menu, répond, offre des cadeaux.
-- Chaque fonction retrouve elle-même le restaurant de la personne connectée : aucune ne reçoit d'identifiant de restaurant.
-- Rien n'est supprimé ni remplacé : le site déjà en ligne continue de fonctionner.

-- ── 1. Créer son restaurant (D-54) ─────────────────────────────────────────
create function prive.numero(p text) returns text language plpgsql immutable set search_path = '' as $$
declare n text := regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g');
begin
  if trim(coalesce(p, '')) = '' then return null; end if;
  if trim(p) like '+%' then null; elsif n like '00%' then n := substr(n, 3); elsif length(n) = 8 then n := '226' || n; end if;
  if length(n) not between 10 and 15 then raise exception 'Vérifiez le numéro de téléphone : 8 chiffres, ou l’indicatif du pays devant.'; end if;
  return '+' || n;
end $$;
create function prive.propre(p text, maxi int) returns text language sql immutable set search_path = '' as
$$ select left(regexp_replace(trim(coalesce(p, '')), '[[:space:]]+', ' ', 'g'), maxi) $$;
create function prive.adresse_web(p text, sinon text) returns text language sql immutable set search_path = '' as
$$ select coalesce(nullif(trim(both '-' from left(replace(prive.normaliser(p), ' ', '-'), 50)), ''), sinon) $$;

-- Invisible du public tant que TablePulse n'a pas activé l'essai (`activer_essai`).
create function public.creer_restaurant(p_nom text, p_ville text, p_quartier text, p_telephone text) returns text
language plpgsql security definer set search_path = '' as $$
declare u uuid := (select auth.uid()); r uuid; nom_net text := prive.propre(p_nom, 81); base text; adresse text; n int := 1; tel text;
begin
  if u is null then raise exception 'Connectez-vous d’abord.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('gerant' || u, 0));
  if exists (select 1 from public.gerants where user_id = u) then raise exception 'Ce compte gère déjà un restaurant.'; end if;
  if length(nom_net) not between 2 and 80 or nom_net !~ '[[:alpha:]]' then raise exception 'Indiquez le nom du restaurant, entre 2 et 80 lettres.'; end if;
  tel := prive.numero(p_telephone);
  if tel is null then raise exception 'Indiquez le numéro du restaurant.'; end if;
  base := prive.adresse_web(nom_net, 'restaurant'); adresse := base;
  loop
    insert into public.restaurants (slug, nom, ville, quartier, telephone, whatsapp) values (adresse, nom_net, trim(p_ville), prive.propre(p_quartier, 60), tel, tel)
      on conflict (slug) do nothing returning id into r;
    exit when r is not null;
    n := n + 1; adresse := base || '-' || n;
  end loop;
  insert into public.gerants (restaurant_id, user_id) values (r, u);
  insert into public.categories (restaurant_id, nom, ordre) values (r, 'Plats', 1), (r, 'Boissons', 2);
  perform prive.noter(r, 'Restaurant créé', nom_net);
  return adresse;
end $$;

-- ── 2. Les photos : un dossier par restaurant, écrit par son seul gérant ───
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('photos', 'photos', true, 1500000, array['image/jpeg'])
  on conflict (id) do update set public = true, file_size_limit = 1500000, allowed_mime_types = array['image/jpeg'];
create function prive.peut_deposer(chemin text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(chemin ~ ('^' || prive.mon_restaurant() || '/[0-9a-f-]{36}\.jpg$')
    and (select count(*) from storage.objects o where o.bucket_id = 'photos' and o.name like prive.mon_restaurant() || '/%') < 1000, false)
$$;
create policy photos_du_restaurant on storage.objects for insert to authenticated with check (bucket_id = 'photos' and prive.peut_deposer(name));

-- Une photo vient du dossier du restaurant, ou c'est celle qui était déjà là.
create function prive.exiger_photo(r uuid, nouvelle text, actuelle text) returns text language plpgsql immutable set search_path = '' as $$
begin
  if nouvelle is null or nouvelle = actuelle or nouvelle ~ ('^/photos/' || r || '/[0-9a-f-]{36}\.jpg$') then return nouvelle; end if;
  raise exception 'Cette photo n’a pas pu être enregistrée.';
end $$;

-- ── 3. Ce que l'espace affiche. Chaque liste est bornée ────────────────────
-- Nul si la personne n'a pas encore de restaurant.
create function public.mon_espace() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', r.id, 'nom', r.nom, 'slug', r.slug, 'photo', r.photo, 'visible', r.valide_le is not null, 'statut', prive.statut_abonnement(r.id),
    'fin', (select greatest(a.essai_fin, a.paye_jusquau) from public.abonnements a where a.restaurant_id = r.id),
    'plats', (select count(*) from public.plats p where p.restaurant_id = r.id and p.retire_le is null),
    'adresse', r.adresse <> '', 'horaires', jsonb_array_length(r.horaires) > 0,
    'recompenses', (select count(*) from public.recompenses g where g.restaurant_id = r.id and g.actif),
    'a_repondre', (select count(*) from public.avis a where a.restaurant_id = r.id and a.moderation = 'publie' and a.commentaire is not null
      and a.cree_le > now() - interval '90 days' and not exists (select 1 from public.reponses x where x.avis_id = a.id)),
    'messages', (select count(*) from public.signalements_prives s where s.restaurant_id = r.id and s.statut = 'nouveau'))
  from public.restaurants r where r.id = (select prive.mon_restaurant())
$$;

-- Les trente derniers jours, comptés sur ce qui s'est vraiment passé.
create function public.mon_tableau() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant(); debut timestamptz := now() - interval '30 days';
begin
  return jsonb_build_object(
    'tickets', (select count(*) from public.experiences e where e.restaurant_id = r and e.servie_le > debut and e.annulee_le is null),
    'scannes', (select count(*) from public.experiences e where e.restaurant_id = r and e.servie_le > debut and e.annulee_le is null and e.scanne_le is not null),
    'avis', (select count(*) from public.avis a where a.restaurant_id = r and a.cree_le > debut and a.moderation = 'publie'),
    'clients', (select count(*) from public.relations l where l.restaurant_id = r and l.premiere_visite_le > debut),
    'revenus', (select count(*) from (select x.client_id from public.experience_clients x where x.restaurant_id = r and x.confirmee_le > debut group by x.client_id having count(*) > 1) v),
    'service', (select jsonb_build_object('bons', count(*) filter (where a.note_service >= 4), 'nombre', count(a.note_service)) from public.avis a where a.restaurant_id = r and a.cree_le > debut and a.moderation = 'publie'),
    'accueil', (select jsonb_build_object('bons', count(*) filter (where a.note_accueil >= 4), 'nombre', count(a.note_accueil)) from public.avis a where a.restaurant_id = r and a.cree_le > debut and a.moderation = 'publie'),
    'plats', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'nom', t.nom, 'nombre', t.n, 'bons', t.bons, 'decus', t.decus) order by t.n desc, t.nom), '[]') from (
      select p.id, p.nom, count(n.note) n, count(*) filter (where n.note >= 4) bons, count(*) filter (where n.note <= 2) decus
      from public.avis a join public.avis_plats n on n.avis_id = a.id and n.note is not null join public.plats p on p.id = n.plat_id
      where a.restaurant_id = r and a.cree_le > debut and a.moderation = 'publie' group by p.id order by count(n.note) desc limit 60) t));
end $$;

create function public.mon_menu() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant();
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'nom', c.nom, 'plats', (
      select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'nom', p.nom, 'description', p.description, 'prix', p.prix, 'photo', p.photo, 'disponible', p.disponible) order by p.cree_le, p.nom), '[]')
      from public.plats p where p.categorie_id = c.id and p.restaurant_id = r and p.retire_le is null)) order by c.ordre, c.nom), '[]')
    from public.categories c where c.restaurant_id = r);
end $$;

-- Les avis publiés, les plus récents d'abord. Le nom est celui que tout le monde voit, rien de plus.
create function public.mes_avis(p_a_repondre boolean default false, p_limite int default 30) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant();
begin
  return (select coalesce(jsonb_agg(x.o order by x.le desc), '[]') from (
    select a.cree_le le, jsonb_build_object('id', a.id, 'nom', coalesce(c.nom_public, a.pseudo, 'Client de passage'), 'le', a.cree_le, 'commentaire', a.commentaire,
      'service', a.note_service, 'accueil', a.note_accueil, 'globale', a.note_globale, 'recommande', a.recommande, 'reponse', q.texte,
      'signale', exists (select 1 from public.moderations m where m.cible_type = 'avis' and m.cible_id = a.id and m.origine = 'restaurant' and m.statut = 'a_traiter'),
      'plats', (select coalesce(jsonb_agg(jsonb_build_object('nom', p.nom, 'note', n.note) order by p.nom), '[]') from public.avis_plats n join public.plats p on p.id = n.plat_id where n.avis_id = a.id and n.note is not null)) o
    from public.avis a left join public.clients c on c.id = a.client_id left join public.reponses q on q.avis_id = a.id
    where a.restaurant_id = r and a.moderation = 'publie' and (not coalesce(p_a_repondre, false) or (a.commentaire is not null and q.avis_id is null and a.cree_le > now() - interval '90 days'))
    order by a.cree_le desc limit least(greatest(coalesce(p_limite, 30), 1), 301)) x);
end $$;

create function public.mes_messages() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant();
begin
  return (select coalesce(jsonb_agg(x.o order by x.fini, x.le desc), '[]') from (
    select s.statut = 'traite' fini, s.cree_le le, jsonb_build_object('id', s.id, 'sujet', s.sujet, 'message', s.message, 'contact', s.contact, 'statut', s.statut, 'le', s.cree_le, 'table', e.table_no, 'suivi', s.suivi) o
    from public.signalements_prives s join public.experiences e on e.id = s.experience_id where s.restaurant_id = r order by s.statut = 'traite', s.cree_le desc limit 100) x);
end $$;

create function public.mes_clients(p_texte text default '', p_limite int default 50) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant(); cherche text := prive.normaliser(left(coalesce(p_texte, ''), 60));
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'nom', t.nom_public, 'visites', t.n, 'derniere', t.d, 'solde', prive.solde(r, t.id), 'regulier', t.recentes >= t.visites_regulier) order by t.d desc nulls last, t.nom_public), '[]') from (
    select c.id, c.nom_public, x.visites_regulier, count(v.client_id) n, max(v.confirmee_le) d, count(*) filter (where v.confirmee_le > now() - make_interval(days => x.fenetre_jours)) recentes
    from public.relations l join public.restaurants x on x.id = l.restaurant_id join public.clients c on c.id = l.client_id
      left join public.experience_clients v on v.client_id = l.client_id and v.restaurant_id = r
    where l.restaurant_id = r and (cherche = '' or position(cherche in prive.normaliser(c.nom_public)) > 0)
    group by c.id, x.visites_regulier order by max(v.confirmee_le) desc nulls last, c.nom_public limit least(greatest(coalesce(p_limite, 50), 1), 301)) t);
end $$;

create function public.mes_cadeaux() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant();
begin
  return jsonb_build_object(
    'points_par_visite', (select points_par_visite from public.restaurants where id = r),
    'proposes', (select coalesce(jsonb_agg(g.o order by g.actif desc, g.points, g.nom), '[]') from (select g.actif, g.points, g.nom, jsonb_build_object('id', g.id, 'nom', g.nom, 'description', g.description, 'points', g.points,
      'actif', g.actif, 'fin_le', g.fin_le, 'stock', g.stock, 'donnes', (select count(*) from public.attributions a where a.recompense_id = g.id)) o from public.recompenses g where g.restaurant_id = r order by g.actif desc, g.points limit 100) g),
    'donnes', (select coalesce(jsonb_agg(x.o order by x.le desc), '[]') from (select a.attribuee_le le, jsonb_build_object('id', a.id, 'nom', g.nom, 'client', c.nom_public, 'code', a.code, 'le', a.attribuee_le, 'utilisee_le', a.utilisee_le, 'expire_le', a.expire_le) o
      from public.attributions a join public.recompenses g on g.id = a.recompense_id join public.clients c on c.id = a.client_id where a.restaurant_id = r order by a.attribuee_le desc limit 50) x));
end $$;

create function public.ma_fiche() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant();
begin
  return (select jsonb_build_object('nom', x.nom, 'slug', x.slug, 'photo', x.photo, 'accroche', x.accroche, 'description', x.description, 'ville', x.ville, 'quartier', x.quartier, 'adresse', x.adresse,
    'lat', x.lat, 'lng', x.lng, 'telephone', x.telephone, 'whatsapp', x.whatsapp, 'horaires', x.horaires, 'points_par_visite', x.points_par_visite,
    'salle_ouverte_le', (select s.cree_le from prive.services s where s.restaurant_id = r)) from public.restaurants x where x.id = r);
end $$;

-- ── 4. Le menu ─────────────────────────────────────────────────────────────
create function public.enregistrer_plat(p_id uuid, p_categorie uuid, p_nom text, p_description text, p_prix int, p_photo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant(); nom_net text := prive.propre(p_nom, 81); texte text := left(trim(coalesce(p_description, '')), 400); a public.plats; base text; adresse text; n int := 1; nouveau uuid;
begin
  if length(nom_net) not between 2 and 80 or nom_net !~ '[[:alpha:]]' then raise exception 'Indiquez le nom du plat.'; end if;
  if p_prix is null or p_prix not between 0 and 1000000 then raise exception 'Indiquez un prix entre 0 et 1 000 000 FCFA.'; end if;
  if not exists (select 1 from public.categories where id = p_categorie and restaurant_id = r) then raise exception 'Choisissez une catégorie de votre menu.'; end if;
  if p_id is not null then
    select * into a from public.plats where id = p_id and restaurant_id = r and retire_le is null for update;
    if a.id is null then raise exception 'Ce plat n’est plus au menu.'; end if;
    -- Une nouvelle photo n'a plus l'auteur de l'ancienne.
    update public.plats set categorie_id = p_categorie, nom = nom_net, description = texte, prix = p_prix, photo = prive.exiger_photo(r, p_photo, a.photo),
      credit = case when p_photo is not distinct from a.photo then a.credit end where id = a.id;
    return a.id;
  end if;
  -- « avis » est déjà une page du restaurant.
  base := prive.adresse_web(nom_net, 'plat'); if base in ('avis', 'suite') then base := base || '-plat'; end if; adresse := base;
  loop
    insert into public.plats (restaurant_id, categorie_id, slug, nom, description, prix, photo) values (r, p_categorie, adresse, nom_net, texte, p_prix, prive.exiger_photo(r, p_photo, null))
      on conflict (restaurant_id, slug) do nothing returning id into nouveau;
    exit when nouveau is not null;
    n := n + 1; adresse := base || '-' || n;
  end loop;
  return nouveau;
end $$;

create function public.servir_plat(p_id uuid, p_oui boolean) returns void language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant();
begin
  update public.plats set disponible = coalesce(p_oui, true) where id = p_id and restaurant_id = r and retire_le is null;
  if not found then raise exception 'Ce plat n’est plus au menu.'; end if;
end $$;
-- Retiré, jamais effacé : ses anciens avis restent lisibles.
create function public.retirer_plat(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant();
begin
  update public.plats set retire_le = now() where id = p_id and restaurant_id = r and retire_le is null;
  if not found then raise exception 'Ce plat n’est plus au menu.'; end if;
end $$;

create function public.enregistrer_categorie(p_id uuid, p_nom text) returns uuid language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant(); nom_net text := prive.propre(p_nom, 60); c uuid;
begin
  if nom_net !~ '[[:alpha:]]' then raise exception 'Indiquez le nom de la catégorie.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('categories' || r, 0));
  if exists (select 1 from public.categories where restaurant_id = r and id is distinct from p_id and prive.normaliser(nom) = prive.normaliser(nom_net)) then raise exception 'Vous avez déjà cette catégorie.'; end if;
  if p_id is null then
    insert into public.categories (restaurant_id, nom, ordre) select r, nom_net, coalesce(max(ordre), 0) + 1 from public.categories where restaurant_id = r returning id into c;
  else
    update public.categories set nom = nom_net where id = p_id and restaurant_id = r returning id into c;
    if c is null then raise exception 'Catégorie introuvable.'; end if;
  end if;
  return c;
end $$;
create function public.monter_categorie(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant();
begin
  perform pg_advisory_xact_lock(hashtextextended('categories' || r, 0));
  -- On renumérote de deux en deux, puis la catégorie passe juste devant la précédente.
  update public.categories c set ordre = x.rang * 2 - case when c.id = p_id then 3 else 0 end
    from (select id, row_number() over (order by ordre, nom)::int rang from public.categories where restaurant_id = r) x where x.id = c.id;
end $$;
create function public.supprimer_categorie(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant(); autre uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('categories' || r, 0));
  if not exists (select 1 from public.categories where id = p_id and restaurant_id = r) then raise exception 'Catégorie introuvable.'; end if;
  if exists (select 1 from public.plats where categorie_id = p_id and restaurant_id = r and retire_le is null) then raise exception 'Déplacez ou retirez d’abord les plats de cette catégorie.'; end if;
  select id into autre from public.categories where restaurant_id = r and id <> p_id order by ordre, nom limit 1;
  if autre is null then raise exception 'Gardez au moins une catégorie.'; end if;
  -- Les plats déjà retirés gardent une place : leurs anciens avis en ont besoin.
  update public.plats set categorie_id = autre where categorie_id = p_id and restaurant_id = r;
  delete from public.categories where id = p_id and restaurant_id = r;
end $$;

-- ── 5. La fiche, les messages, les cadeaux ─────────────────────────────────
create function public.enregistrer_fiche(p_accroche text, p_description text, p_ville text, p_quartier text, p_adresse text, p_lat double precision, p_lng double precision,
  p_telephone text, p_whatsapp text, p_horaires jsonb, p_points int) returns void language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant();
begin
  if p_points is null or p_points not between 1 and 1000 then raise exception 'Entre 1 et 1 000 points par visite.'; end if;
  if (p_lat is null) <> (p_lng is null) or p_lat not between -90 and 90 or p_lng not between -180 and 180 then raise exception 'La position n’est pas valable.'; end if;
  if prive.horaires_valides(p_horaires) is not true then raise exception 'Vérifiez les horaires : une heure manque.'; end if;
  update public.restaurants set accroche = prive.propre(p_accroche, 140), description = left(trim(coalesce(p_description, '')), 1200), ville = trim(p_ville), quartier = prive.propre(p_quartier, 60),
    adresse = prive.propre(p_adresse, 160), lat = p_lat, lng = p_lng, telephone = prive.numero(p_telephone), whatsapp = prive.numero(p_whatsapp), horaires = p_horaires, points_par_visite = p_points where id = r;
  perform prive.noter(r, 'Fiche modifiée', '');
end $$;
create function public.changer_photo(p_photo text) returns void language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant();
begin
  update public.restaurants set photo = prive.exiger_photo(r, p_photo, photo) where id = r;
  perform prive.noter(r, 'Photo du restaurant changée', '');
end $$;

create function public.suivre_message(p_id uuid, p_statut text, p_note text default null) returns void language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant(); note text := prive.propre(p_note, 300);
begin
  if p_statut is null or p_statut not in ('nouveau', 'en_cours', 'traite') then raise exception 'État inconnu.'; end if;
  update public.signalements_prives set statut = p_statut, suivi = case when note = '' or jsonb_array_length(suivi) >= 50 then suivi else suivi || jsonb_build_object('texte', note, 'le', now()) end
    where id = p_id and restaurant_id = r;
  if not found then raise exception 'Message introuvable.'; end if;
end $$;

create function public.enregistrer_recompense(p_id uuid, p_nom text, p_description text, p_points int, p_fin date, p_stock int, p_actif boolean) returns uuid language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant(); nom_net text := prive.propre(p_nom, 61); g uuid;
begin
  if length(nom_net) not between 2 and 60 or nom_net !~ '[[:alpha:]]' then raise exception 'Indiquez le nom du cadeau, 60 lettres au plus.'; end if;
  if p_points is null or p_points not between 0 and 100000 then raise exception 'Indiquez le nombre de points.'; end if;
  if p_stock not between 1 and 100000 then raise exception 'La quantité doit être d’au moins 1.'; end if;
  if p_id is null then
    insert into public.recompenses (restaurant_id, nom, description, points, fin_le, stock, actif) values (r, nom_net, prive.propre(p_description, 200), p_points, p_fin, p_stock, coalesce(p_actif, true)) returning id into g;
  else
    update public.recompenses set nom = nom_net, description = prive.propre(p_description, 200), points = p_points, fin_le = p_fin, stock = p_stock, actif = coalesce(p_actif, true) where id = p_id and restaurant_id = r returning id into g;
    if g is null then raise exception 'Cadeau introuvable.'; end if;
  end if;
  return g;
end $$;

-- ── 6. TablePulse valide les nouveaux restaurants ──────────────────────────
create function public.restaurants_a_valider() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not prive.est_admin() then raise exception 'Réservé à TablePulse.'; end if;
  return (select coalesce(jsonb_agg(x.o order by x.le desc), '[]') from (
    select r.cree_le le, jsonb_build_object('id', r.id, 'nom', r.nom, 'slug', r.slug, 'ville', r.ville, 'quartier', r.quartier, 'telephone', r.telephone, 'le', r.cree_le,
      'statut', prive.statut_abonnement(r.id), 'plats', (select count(*) from public.plats p where p.restaurant_id = r.id and p.retire_le is null)) o
    from public.restaurants r where not r.exemple order by r.cree_le desc limit 200) x);
end $$;

-- ── 7. Qui peut quoi ───────────────────────────────────────────────────────
revoke all on function prive.numero(text), prive.propre(text, int), prive.adresse_web(text, text), prive.peut_deposer(text), prive.exiger_photo(uuid, text, text) from public, anon, authenticated;
grant execute on function prive.peut_deposer(text) to authenticated;
do $$ declare f text; begin
  foreach f in array array['creer_restaurant(text, text, text, text)', 'mon_espace()', 'mon_tableau()', 'mon_menu()', 'mes_avis(boolean, int)', 'mes_messages()', 'mes_clients(text, int)', 'mes_cadeaux()', 'ma_fiche()',
    'enregistrer_plat(uuid, uuid, text, text, int, text)', 'servir_plat(uuid, boolean)', 'retirer_plat(uuid)', 'enregistrer_categorie(uuid, text)', 'monter_categorie(uuid)', 'supprimer_categorie(uuid)',
    'enregistrer_fiche(text, text, text, text, text, double precision, double precision, text, text, jsonb, int)', 'changer_photo(text)', 'suivre_message(uuid, text, text)',
    'enregistrer_recompense(uuid, text, text, int, date, int, boolean)', 'restaurants_a_valider()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
