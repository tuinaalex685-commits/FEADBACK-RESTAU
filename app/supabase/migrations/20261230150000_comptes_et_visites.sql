-- Étape 3 : comptes des clients, visites, points, récompenses, cœurs, signalements.
-- Deux règles du produit, tenues ici et nulle part ailleurs (D-47) :
--   1. une visite confirmée donne les points, avec ou sans avis ;
--   2. la note donnée ne change jamais les points.
-- Rien n'est supprimé. Le site déjà en ligne n'appelle aucune des fonctions remplacées.

-- ── 1. Avant d'ouvrir l'écriture aux restaurants ───────────────────────────
-- Chaque texte a une longueur maximale : une fiche ne peut pas alourdir les pages communes.
alter table public.restaurants
  add constraint textes_courts check (length(ville) <= 60 and length(quartier) <= 60 and length(adresse) <= 160 and length(photo) <= 200),
  add constraint horaires_courts check (length(horaires::text) <= 1000),
  add constraint numeros check (telephone ~ '^\+[0-9]{8,15}$' and whatsapp ~ '^\+[0-9]{8,15}$');
alter table public.plats add constraint textes_courts check (length(slug) <= 90 and length(photo) <= 200);
alter table public.avis_plats add constraint criteres_courts check (length(criteres::text) <= 500);

-- La liste officielle des villes : le nom affiché partout ne dépend plus de ce qu'un restaurant a tapé.
create table public.villes (
  slug text primary key generated always as (replace(prive.normaliser(nom), ' ', '-')) stored,
  nom text not null check (length(nom) between 2 and 60),
  pays text not null default 'BF' check (pays ~ '^[A-Z]{2}$')
);
insert into public.villes (nom) values ('Ouagadougou'), ('Bobo-Dioulasso'), ('Koudougou'), ('Ouahigouya'), ('Banfora'), ('Kaya'), ('Tenkodogo'),
  ('Fada N’Gourma'), ('Dédougou'), ('Gaoua'), ('Houndé'), ('Dori'), ('Ziniaré'), ('Manga'), ('Koupéla'), ('Pouytenga'), ('Kombissiri'), ('Réo'),
  ('Boromo'), ('Nouna'), ('Diébougou'), ('Djibo'), ('Kongoussi'), ('Pô'), ('Léo'), ('Orodara'), ('Tougan'), ('Yako'), ('Zorgho'), ('Boulsa');
insert into public.villes (nom, pays) select distinct on (ville_slug) ville, pays from public.restaurants order by ville_slug on conflict do nothing;

create function prive.ville_officielle() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select v.nom, v.pays into new.ville, new.pays from public.villes v where v.slug = replace(prive.normaliser(new.ville), ' ', '-');
  if not found then raise exception 'Cette ville n’est pas encore ouverte sur TablePulse. Écrivez-nous pour l’ajouter.'; end if;
  return new;
end $$;
-- Le nom commence par « a » : ce déclencheur doit passer avant « indexer », qui lit la ville.
create trigger a_ville_officielle before insert or update of ville on public.restaurants for each row execute function prive.ville_officielle();
update public.restaurants set ville = ville;
alter table public.restaurants add constraint ville_connue foreign key (ville_slug) references public.villes (slug);

-- Le vocabulaire de recherche suit les menus visibles, dans les deux sens : un mot qui n'est plus sur aucun menu s'en va.
create function prive.mot_visible(m text) returns boolean language sql stable security definer set search_path = '' set enable_seqscan = off as $$
  with r as materialized (select 1 from public.restaurants r where r.valide_le is not null and r.recherche like '%' || m || '%' and r.recherche || ' ' like '% ' || m || ' %'),
    p as materialized (select p.restaurant_id from public.plats p where p.retire_le is null and p.recherche like '%' || m || '%' and p.recherche || ' ' like '% ' || m || ' %')
  select exists (select 1 from r) or exists (select 1 from p where exists (select 1 from public.restaurants r where r.id = p.restaurant_id and r.valide_le is not null))
$$;
create function prive.suivre_mots(avant text[], apres text[]) returns void language sql security definer set search_path = '' as $$
  insert into prive.mots select distinct m from unnest(apres) m where length(m) between 4 and 30 order by m on conflict do nothing;
  delete from prive.mots v where v.mot in (select m from unnest(avant) m where m <> '' except select m from unnest(apres) m) and not prive.mot_visible(v.mot);
$$;
create function prive.mots_du_menu() returns trigger language plpgsql security definer set search_path = '' as $$
declare avant text[]; apres text[];
begin
  -- Un avis change les totaux d'un plat, pas ses mots : on s'arrête tout de suite.
  if tg_op = 'UPDATE' then
    if not exists (select 1 from anciens a join nouveaux n on n.id = a.id
      where a.recherche <> n.recherche or (a.retire_le is null) <> (n.retire_le is null)) then return null; end if;
  end if;
  if tg_op <> 'INSERT' then
    select array_agg(distinct m) into avant from anciens a, unnest(string_to_array(a.recherche, ' ')) m where a.retire_le is null;
  end if;
  if tg_op <> 'DELETE' then
    select array_agg(distinct m) into apres from nouveaux n join public.restaurants r on r.id = n.restaurant_id and r.valide_le is not null,
      unnest(string_to_array(n.recherche, ' ')) m where n.retire_le is null;
  end if;
  perform prive.suivre_mots(coalesce(avant, '{}'), coalesce(apres, '{}'));
  return null;
end $$;
create trigger mots_ajout after insert on public.plats referencing new table as nouveaux for each statement execute function prive.mots_du_menu();
create trigger mots_changement after update on public.plats referencing old table as anciens new table as nouveaux for each statement execute function prive.mots_du_menu();
create trigger mots_retrait after delete on public.plats referencing old table as anciens for each statement execute function prive.mots_du_menu();

create function prive.mots_du_restaurant() returns trigger language plpgsql security definer set search_path = '' as $$
declare avant text[] := '{}'; apres text[] := '{}'; menu text[] := '{}';
begin
  -- Un restaurant qui ouvre ou ferme amène ou emporte aussi les mots de son menu.
  if tg_op = 'UPDATE' and (old.valide_le is null) <> (new.valide_le is null) then
    select coalesce(array_agg(distinct m), '{}') into menu from public.plats p, unnest(string_to_array(p.recherche, ' ')) m where p.restaurant_id = new.id and p.retire_le is null;
  end if;
  if tg_op <> 'INSERT' then if old.valide_le is not null then avant := string_to_array(old.recherche, ' ') || menu; end if; end if;
  if tg_op <> 'DELETE' then if new.valide_le is not null then apres := string_to_array(new.recherche, ' ') || menu; end if; end if;
  perform prive.suivre_mots(avant, apres);
  return null;
end $$;
create trigger mots after insert or delete or update of nom, quartier, ville, accroche, valide_le on public.restaurants
  for each row execute function prive.mots_du_restaurant();

-- Ces deux fonctions n'écrivent plus le vocabulaire elles-mêmes : les déclencheurs ci-dessus s'en chargent.
create or replace function prive.indexer_restaurant() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.recherche := ' ' || prive.normaliser(concat_ws(' ', new.nom, new.quartier, new.ville, new.accroche));
  return new;
end $$;
create or replace function prive.indexer_plat() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select ' ' || prive.normaliser(concat_ws(' ', new.nom, new.description, r.nom, r.quartier, r.ville)) into new.recherche
    from public.restaurants r where r.id = new.restaurant_id;
  new.recherche := coalesce(new.recherche, '');
  return new;
end $$;
drop function prive.retenir_mots(text);

-- Repart des menus visibles. Sert ici une fois, puis de réparation si un doute apparaît.
create function prive.refaire_vocabulaire() returns void language sql security definer set search_path = '' as $$
  delete from prive.mots;
  insert into prive.mots select distinct m from (
    select r.recherche from public.restaurants r where r.valide_le is not null
    union all select p.recherche from public.plats p join public.restaurants r on r.id = p.restaurant_id and r.valide_le is not null where p.retire_le is null) x,
    unnest(string_to_array(x.recherche, ' ')) m where length(m) between 4 and 30;
$$;
select prive.refaire_vocabulaire();

-- Les limites de D-45 : le verrou fait passer les ajouts d'un restaurant l'un après l'autre, donc deux envois
-- au même instant ne peuvent plus dépasser ensemble. Un plafond total, dix fois plus haut, compte aussi ce qui est retiré.
create or replace function prive.limiter() returns trigger language plpgsql security definer set search_path = '' as $$
declare actifs int; tous int; maxi int := tg_argv[0]::int;
begin
  perform pg_advisory_xact_lock(hashtextextended(tg_table_name || new.restaurant_id, 0));
  if tg_table_name = 'plats' then
    select count(*) filter (where retire_le is null), count(*) into actifs, tous from public.plats where restaurant_id = new.restaurant_id and id <> new.id;
    if new.retire_le is not null then actifs := 0; end if;
  elsif tg_table_name = 'categories' then
    select count(*), count(*) into actifs, tous from public.categories where restaurant_id = new.restaurant_id and id <> new.id;
  else
    select count(*) filter (where actif), count(*) into actifs, tous from public.recompenses where restaurant_id = new.restaurant_id and id <> new.id;
    if not new.actif then actifs := 0; end if;
  end if;
  if actifs >= maxi then raise exception 'Vous avez atteint la limite de % %.', maxi, tg_argv[1]; end if;
  if tg_op = 'INSERT' and tous >= maxi * 10 then raise exception 'Trop d’éléments enregistrés. Écrivez à TablePulse.'; end if;
  return new;
end $$;
-- Une récompense créée « en pause » compte aussi dans le plafond total.
drop trigger limiter_ajout on public.recompenses;
create trigger limiter_ajout before insert on public.recompenses for each row execute function prive.limiter('50', 'récompenses proposées');

-- ── 2. Les étapes clés, en ajout seul (D-52) ───────────────────────────────
-- C'est la source des tableaux de bord. Aucun nom, aucun numéro : seulement ce qui s'est passé, où et quand.
create table public.evenements (
  id bigint generated always as identity primary key,
  type text not null check (type in ('inscription', 'ticket', 'scan', 'visite', 'avis', 'cadeau_donne', 'cadeau_utilise', 'signalement')),
  restaurant_id uuid references public.restaurants on delete cascade,
  client_id uuid references public.clients on delete set null, -- compte supprimé : l'étape reste, sans la personne
  experience_id uuid,
  cree_le timestamptz not null default now()
);
create index on public.evenements (restaurant_id, cree_le desc);
create index on public.evenements (cree_le desc);
create index on public.evenements (client_id);

create function prive.ajout_seul() returns trigger language plpgsql set search_path = '' as $$
begin
  -- Seule la suppression d'un compte ou d'un restaurant, faite par la base elle-même, peut toucher une ligne passée.
  if pg_trigger_depth() < 2 then raise exception 'Ce registre ne se modifie pas.'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger ajout_seul before update or delete on public.evenements for each row execute function prive.ajout_seul();
create trigger ajout_seul before update or delete on public.journal for each row execute function prive.ajout_seul();
create trigger ajout_seul before update or delete on public.points for each row execute function prive.ajout_seul();

create function prive.evenement(t text, r uuid, c uuid default null, e uuid default null) returns void language sql security definer set search_path = '' as
$$ insert into public.evenements (type, restaurant_id, client_id, experience_id) values (t, r, c, e) $$;

-- ── 3. Le compte d'un client ───────────────────────────────────────────────
alter table public.clients add constraint nom_lisible check (nom_public ~ '[[:alpha:]]' and nom_public !~ '[[:cntrl:]]');
-- Un numéro non vérifié ne prouve rien : il ne doit pas empêcher son vrai propriétaire de s'inscrire.
alter table public.clients_prives drop constraint clients_prives_telephone_key;
create unique index telephone_verifie_unique on public.clients_prives (telephone) where telephone_verifie_le is not null;
create index on public.clients_prives (telephone);

create function prive.exiger_client() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare c uuid := prive.mon_client();
begin
  if c is null then raise exception 'Connectez-vous à votre compte.'; end if;
  return c;
end $$;

create function prive.nom_affichable(p_nom text) returns text language plpgsql immutable set search_path = '' as $$
declare nom text := regexp_replace(trim(coalesce(p_nom, '')), '\s+', ' ', 'g');
begin
  if length(nom) not between 2 and 40 or nom !~ '[[:alpha:]]' then raise exception 'Indiquez le nom à afficher, entre 2 et 40 lettres.'; end if;
  return nom;
end $$;

-- Après une connexion réussie. Appelée deux fois, elle rend le même compte.
create function public.ouvrir_mon_compte(p_nom text) returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid := (select auth.uid()); c uuid; nom text;
begin
  if u is null then raise exception 'Connectez-vous d’abord.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('compte' || u, 0));
  select client_id into c from public.clients_prives where user_id = u;
  if c is not null then return c; end if;
  nom := prive.nom_affichable(p_nom);
  insert into public.clients (nom_public) values (nom) returning id into c;
  insert into public.clients_prives (client_id, user_id) values (c, u);
  perform prive.evenement('inscription', null, c);
  return c;
end $$;

create function public.changer_mon_nom(p_nom text) returns void language sql security definer set search_path = '' as
$$ update public.clients set nom_public = prive.nom_affichable(p_nom) where id = prive.exiger_client() $$;

-- Le client modifie lui-même son nom affiché et ses coordonnées, jamais ceux d'un autre.
grant update (nom_public, profil_visible) on public.clients to authenticated;
create policy moi on public.clients for update to authenticated using (id = (select prive.mon_client())) with check (id = (select prive.mon_client()));
grant update (prenom, nom, telephone) on public.clients_prives to authenticated;
create policy moi_modifie on public.clients_prives for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
alter table public.clients_prives add constraint textes_courts check (length(prenom) <= 60 and length(nom) <= 60);
create function prive.numero_change() returns trigger language plpgsql set search_path = '' as $$
begin new.telephone_verifie_le := null; return new; end $$;
create trigger numero_change before update of telephone on public.clients_prives for each row
  when (old.telephone is distinct from new.telephone) execute function prive.numero_change();

-- « Tout supprimer » : points, photos, coordonnées et connexion disparaissent. Les avis restent, sans nom.
create function public.supprimer_mon_compte() returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := (select auth.uid()); c uuid := prive.exiger_client();
begin
  if exists (select 1 from public.gerants where user_id = u) or exists (select 1 from public.administrateurs where user_id = u) then
    raise exception 'Ce compte gère un restaurant. Écrivez à TablePulse pour le fermer.';
  end if;
  with x as (delete from public.coeurs where auteur = c returning cible_type, cible_id),
    y as (update public.avis set nb_coeurs = nb_coeurs - 1 where id in (select cible_id from x where cible_type = 'avis'))
  update public.stories set nb_coeurs = nb_coeurs - 1 where id in (select cible_id from x where cible_type = 'story');
  update public.signalements_prives set contact = null where client_id = c;
  delete from public.clients where id = c;
  delete from auth.users where id = u;
end $$;

-- ── 4. Visites et points ───────────────────────────────────────────────────
alter table public.experiences add column scanne_le timestamptz;
alter table public.experience_clients add column confirmee_le timestamptz not null default now();
update public.experience_clients x set confirmee_le = e.servie_le from public.experiences e where e.id = x.experience_id;

-- Le jour du repas, pas celui du scan : un dîner scanné après minuit compte pour la veille.
alter table public.points add column jour date;
alter table public.points drop constraint points_motif_check;
alter table public.points add constraint points_motif_check check (motif in ('visite', 'recompense', 'ajustement', 'expiration'));
-- Une fois par jour et par restaurant, même si deux scans arrivent au même instant.
create unique index points_une_fois_par_jour on public.points (restaurant_id, client_id, jour) where motif = 'visite';

create function prive.derniere_visite(r uuid, c uuid) returns timestamptz language sql stable security definer set search_path = '' as
$$ select max(confirmee_le) from public.experience_clients where client_id = c and restaurant_id = r $$;

-- Points valables 6 mois après la dernière visite (D-49). Passé ce délai, le solde est nul sans attendre une tâche automatique.
create or replace function prive.solde(r uuid, c uuid) returns int language sql stable security definer set search_path = '' as $$
  select case when prive.derniere_visite(r, c) >= now() - interval '6 months'
    then (select coalesce(sum(points), 0)::int from public.points where restaurant_id = r and client_id = c) else 0 end
$$;

-- Les personnes déjà comptées à cette table : celles qui ont un compte, et les avis laissés sans compte.
create function prive.places_prises(e uuid) returns int language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.experience_clients where experience_id = e)::int
    + (select count(*) from public.avis where experience_id = e and client_id is null)::int
$$;

create or replace function prive.crediter_visite(e public.experiences, c uuid) returns int language plpgsql security definer set search_path = '' as $$
declare gain int; ajoute int; ancien int;
begin
  insert into public.relations (restaurant_id, client_id) values (e.restaurant_id, c) on conflict do nothing;
  -- Même verrou que les récompenses : les mouvements d'un client dans un restaurant passent l'un après l'autre.
  perform 1 from public.relations where restaurant_id = e.restaurant_id and client_id = c for update;
  -- Des points périmés ne reviennent pas à la visite suivante : on écrit leur fin.
  if prive.derniere_visite(e.restaurant_id, c) < now() - interval '6 months' then
    select coalesce(sum(points), 0) into ancien from public.points where restaurant_id = e.restaurant_id and client_id = c;
    if ancien > 0 then
      insert into public.points (restaurant_id, client_id, points, motif, detail) values (e.restaurant_id, c, -ancien, 'expiration', 'Plus de 6 mois sans visite');
    end if;
  end if;
  insert into public.experience_clients (experience_id, client_id, restaurant_id) values (e.id, c, e.restaurant_id) on conflict do nothing;
  get diagnostics ajoute = row_count;
  if ajoute > 0 then perform prive.evenement('visite', e.restaurant_id, c, e.id); end if;
  select points_par_visite into gain from public.restaurants where id = e.restaurant_id;
  insert into public.points (restaurant_id, client_id, points, motif, detail, experience_id, jour)
    values (e.restaurant_id, c, gain, 'visite', 'Visite n° ' || e.numero, e.id, (e.servie_le at time zone 'Africa/Ouagadougou')::date) on conflict do nothing;
  get diagnostics ajoute = row_count;
  return gain * ajoute;
end $$;

-- Un avis laissé sans compte peut être relié ensuite, avec la clé rendue à la personne qui l'a écrit.
create table prive.avis_a_relier (
  avis_id uuid primary key references public.avis on delete cascade,
  empreinte bytea not null unique,
  cree_le timestamptz not null default now()
);

create function prive.refuser_son_restaurant(r uuid) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if prive.mon_restaurant() = r then raise exception 'Le compte du restaurant ne peut ni gagner des points ni donner un avis chez lui.'; end if;
end $$;

-- « Je confirme ma visite » : les points arrivent ici, avant tout avis.
create function public.confirmer_visite(p_jeton text, p_cle text default null)
returns table (points_gagnes int, solde int, valable_jusquau timestamptz) language plpgsql security definer set search_path = '' as $$
declare e public.experiences; c uuid := prive.exiger_client(); a uuid; gagnes int;
begin
  select * into e from public.experiences where jeton_empreinte = prive.empreinte(p_jeton) for update;
  if e.id is null or e.annulee_le is not null then raise exception 'Ce QR n’est plus valable.'; end if;
  perform prive.refuser_son_restaurant(e.restaurant_id);
  if p_cle is not null then
    -- La personne a écrit son avis à temps, puis créé son compte : sa clé le prouve, même si le QR vient d'expirer.
    delete from prive.avis_a_relier x using public.avis v where v.id = x.avis_id and v.experience_id = e.id and v.client_id is null
      and x.empreinte = prive.empreinte(p_cle) and x.cree_le > now() - interval '7 days'
      and not exists (select 1 from public.avis d where d.experience_id = e.id and d.client_id = c) returning x.avis_id into a;
    if a is not null then update public.avis set client_id = c, pseudo = null where id = a; end if;
  end if;
  if a is null and not exists (select 1 from public.experience_clients x where x.experience_id = e.id and x.client_id = c) then
    if e.expire_le <= now() then raise exception 'Ce QR a expiré. Il était valable 5 heures après le repas.'; end if;
    if prive.places_prises(e.id) >= e.couverts then raise exception 'Toutes les personnes de cette table ont déjà confirmé leur visite.'; end if;
  end if;
  gagnes := prive.crediter_visite(e, c);
  return query select gagnes, prive.solde(e.restaurant_id, c), prive.derniere_visite(e.restaurant_id, c) + interval '6 months';
end $$;

-- Ce que voit la personne qui scanne. Écrit une seule fois que le QR a été ouvert.
drop function public.lire_visite(text);
create function public.lire_visite(p_jeton text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e public.experiences; c uuid := prive.mon_client(); la boolean;
begin
  select * into e from public.experiences where jeton_empreinte = prive.empreinte(p_jeton);
  if e.id is null then return null; end if;
  if e.scanne_le is null and e.annulee_le is null then
    update public.experiences set scanne_le = now() where id = e.id and scanne_le is null;
    if found then perform prive.evenement('scan', e.restaurant_id, null, e.id); end if;
  end if;
  la := exists (select 1 from public.experience_clients x where x.experience_id = e.id and x.client_id = c);
  return (select jsonb_build_object(
    'statut', case when e.annulee_le is not null then 'annulee' when e.expire_le <= now() then 'expiree'
      when not la and prive.places_prises(e.id) >= e.couverts then 'complete' else 'ouverte' end,
    'restaurant', jsonb_build_object('id', r.id, 'nom', r.nom, 'slug', r.slug, 'points_par_visite', r.points_par_visite),
    'table', e.table_no, 'servie_le', e.servie_le, 'expire_le', e.expire_le, 'places', greatest(e.couverts - prive.places_prises(e.id), 0),
    'moi', jsonb_build_object('compte', c is not null, 'confirmee', la, 'avis', exists (select 1 from public.avis a where a.experience_id = e.id and a.client_id = c),
      'maison', coalesce(prive.mon_restaurant() = e.restaurant_id, false)),
    'plats', (select jsonb_agg(jsonb_build_object('id', p.id, 'nom', p.nom, 'photo', p.photo, 'quantite', l.quantite) order by p.nom)
      from public.experience_plats l join public.plats p on p.id = l.plat_id where l.experience_id = e.id))
    from public.restaurants r where r.id = e.restaurant_id);
end $$;

-- p_notes : [{"plat_id": "...", "note": 4, "criteres": {}, "commentaire": null}]
drop function public.envoyer_avis(text, jsonb, int, int, int, boolean, text, text);
create function public.envoyer_avis(p_jeton text, p_notes jsonb, p_service int default null, p_accueil int default null,
  p_globale int default null, p_recommande boolean default null, p_commentaire text default null, p_pseudo text default null)
returns table (avis_id uuid, points_gagnes int, cle text) language plpgsql security definer set search_path = '' as $$
declare e public.experiences; c uuid := prive.mon_client(); a uuid; gagnes int := 0; texte text := nullif(trim(p_commentaire), ''); secret text;
begin
  -- Verrou : deux personnes qui envoient en même temps ne peuvent pas dépasser le nombre de couverts.
  select * into e from public.experiences where jeton_empreinte = prive.empreinte(p_jeton) for update;
  if e.id is null or e.annulee_le is not null then raise exception 'Ce QR n’est plus valable.'; end if;
  if e.expire_le <= now() then raise exception 'Ce QR a expiré. Il était valable 5 heures après le repas.'; end if;
  perform prive.refuser_son_restaurant(e.restaurant_id);
  if c is not null and exists (select 1 from public.avis x where x.experience_id = e.id and x.client_id = c) then
    raise exception 'Vous avez déjà donné votre avis sur ce repas.';
  end if;
  -- Qui a déjà confirmé sa visite a déjà sa place.
  if prive.places_prises(e.id) >= e.couverts and not exists (select 1 from public.experience_clients x where x.experience_id = e.id and x.client_id = c) then
    raise exception 'Toutes les personnes de cette table ont déjà donné leur avis.';
  end if;
  if jsonb_typeof(p_notes) is distinct from 'array' or jsonb_array_length(p_notes) > 40 then raise exception 'Notes illisibles. Réessayez.'; end if;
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
  perform prive.evenement('avis', e.restaurant_id, c, e.id);
  if c is not null then gagnes := prive.crediter_visite(e, c);
  else
    secret := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    insert into prive.avis_a_relier (avis_id, empreinte) values (a, prive.empreinte(secret));
  end if;
  return query select a, gagnes, secret;
end $$;

-- Le carnet du client : ses restaurants, ses points, jusqu'à quand.
create function public.mes_restaurants() returns table (restaurant_id uuid, nom text, slug text, photo text, visites int, derniere_visite timestamptz,
  solde int, valable_jusquau timestamptz, contact_autorise boolean) language sql stable security definer set search_path = '' as $$
  select r.id, r.nom, r.slug, r.photo, v.n, v.d, prive.solde(r.id, l.client_id), v.d + interval '6 months', l.contact_autorise_le is not null
  from public.relations l join public.restaurants r on r.id = l.restaurant_id
    cross join lateral (select count(*)::int n, max(x.confirmee_le) d from public.experience_clients x where x.client_id = l.client_id and x.restaurant_id = l.restaurant_id) v
  where l.client_id = (select prive.mon_client()) order by v.d desc nulls last, r.nom limit 200
$$;

-- Accord ou retrait, restaurant par restaurant, à tout moment.
create function public.autoriser_contact(p_restaurant uuid, p_oui boolean) returns void language plpgsql security definer set search_path = '' as $$
declare c uuid := prive.exiger_client();
begin
  update public.relations set contact_autorise_le = case when p_oui then coalesce(contact_autorise_le, now()) end where restaurant_id = p_restaurant and client_id = c;
  if not found then raise exception 'Vous n’avez pas encore mangé dans ce restaurant.'; end if;
end $$;

-- ── 5. Le service en salle : tickets et cadeaux, rien d'autre (D-34) ───────
-- Le téléphone de la salle porte une clé. Elle ne lit ni les clients, ni les avis privés, ni les chiffres.
create table prive.services (
  restaurant_id uuid primary key references public.restaurants on delete cascade,
  empreinte bytea not null unique,
  cree_le timestamptz not null default now()
);
create function prive.qui_sert(p_cle text) returns uuid language plpgsql stable security definer set search_path = '' as $$
declare r uuid := prive.mon_restaurant();
begin
  if r is null and p_cle is not null then select restaurant_id into r from prive.services where empreinte = prive.empreinte(p_cle); end if;
  if r is null then raise exception 'Connectez-vous avec le compte du restaurant.'; end if;
  return r;
end $$;
-- Une nouvelle clé remplace l'ancienne : le téléphone perdu ne sert plus à rien.
create function public.ouvrir_service() returns text language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant(); secret text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  insert into prive.services (restaurant_id, empreinte) values (r, prive.empreinte(secret))
    on conflict (restaurant_id) do update set empreinte = excluded.empreinte, cree_le = now();
  perform prive.noter(r, 'Accès de la salle ouvert', '');
  return secret;
end $$;
create function public.fermer_service() returns void language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant();
begin
  delete from prive.services where restaurant_id = r;
  perform prive.noter(r, 'Accès de la salle fermé', '');
end $$;

drop function public.creer_ticket(text, int, jsonb, int);
create function public.creer_ticket(p_table text, p_couverts int, p_plats jsonb, p_depense int default null, p_cle text default null)
returns table (experience_id uuid, numero int, jeton text, expire_le timestamptz) language plpgsql security definer set search_path = '' as $$
declare
  r uuid := prive.qui_sert(p_cle);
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
  -- Bien au-dessus d'une vraie journée : arrête une clé volée ou un programme qui s'emballe.
  if (select count(*) from public.experiences x where x.restaurant_id = r and x.servie_le > now() - interval '24 hours') >= 2000 then
    raise exception 'Trop de tickets aujourd’hui. Écrivez à TablePulse.';
  end if;
  insert into prive.compteurs as c (restaurant_id, dernier_ticket) values (r, 1001)
    on conflict (restaurant_id) do update set dernier_ticket = c.dernier_ticket + 1 returning dernier_ticket into n;
  insert into public.experiences (restaurant_id, numero, table_no, couverts, depense, jeton_empreinte)
    values (r, n, trim(p_table), p_couverts, p_depense, prive.empreinte(secret)) returning * into e;
  insert into public.experience_plats (experience_id, plat_id, restaurant_id, quantite)
    select e.id, l.plat_id, r, sum(l.quantite) from jsonb_to_recordset(p_plats) l(plat_id uuid, quantite int) group by l.plat_id;
  perform prive.noter(r, 'Ticket créé', 'N° ' || n || ', table ' || e.table_no);
  perform prive.evenement('ticket', r, null, e.id);
  return query select e.id, n, secret, e.expire_le;
end $$;

create function public.annuler_ticket(p_experience uuid, p_cle text default null) returns void language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.qui_sert(p_cle); e public.experiences;
begin
  select * into e from public.experiences where id = p_experience and restaurant_id = r for update;
  if e.id is null then raise exception 'Ticket introuvable.'; end if;
  if e.annulee_le is not null then return; end if;
  if prive.places_prises(e.id) > 0 then raise exception 'Un client a déjà confirmé ce repas : ce ticket ne peut plus être annulé.'; end if;
  update public.experiences set annulee_le = now() where id = e.id;
  perform prive.noter(r, 'Ticket annulé', 'N° ' || e.numero || ', table ' || e.table_no);
end $$;

-- L'écran de la salle, en une lecture : les plats servis aujourd'hui et les tickets encore valables.
create function public.lire_service(p_cle text default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r uuid := prive.qui_sert(p_cle);
begin
  return (select jsonb_build_object('nom', x.nom, 'slug', x.slug, 'actif', prive.statut_abonnement(r) in ('essai', 'actif'),
    'menu', (select coalesce(jsonb_agg(jsonb_build_object('nom', m.nom, 'plats', m.plats) order by m.ordre, m.nom), '[]') from (
      select c.nom, c.ordre, jsonb_agg(jsonb_build_object('id', p.id, 'nom', p.nom) order by p.cree_le, p.nom) plats
      from public.categories c join public.plats p on p.categorie_id = c.id and p.retire_le is null and p.disponible where c.restaurant_id = r group by c.id) m),
    'tickets', (select coalesce(jsonb_agg(t.o order by t.numero desc), '[]') from (
      select e.numero, jsonb_build_object('id', e.id, 'numero', e.numero, 'table', e.table_no, 'couverts', e.couverts, 'servie_le', e.servie_le, 'expire_le', e.expire_le,
        'annule', e.annulee_le is not null, 'reponses', prive.places_prises(e.id),
        'plats', (select coalesce(jsonb_agg(jsonb_build_object('nom', p.nom, 'quantite', l.quantite) order by p.nom), '[]') from public.experience_plats l join public.plats p on p.id = l.plat_id where l.experience_id = e.id)) o
      from public.experiences e where e.restaurant_id = r and e.servie_le > now() - interval '5 hours' and e.expire_le > now() order by e.servie_le desc limit 100) t))
    from public.restaurants x where x.id = r);
end $$;

-- La base ne garde pas le secret d'un QR : sur un autre téléphone, on en fait un neuf, et l'ancien ne marche plus.
create function public.refaire_qr(p_experience uuid, p_cle text default null) returns text language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.qui_sert(p_cle); secret text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''); n int;
begin
  update public.experiences set jeton_empreinte = prive.empreinte(secret) where id = p_experience and restaurant_id = r and annulee_le is null and expire_le > now() returning numero into n;
  if n is null then raise exception 'Ce ticket n’est plus valable.'; end if;
  perform prive.noter(r, 'QR refait', 'N° ' || n);
  return secret;
end $$;

-- ── 6. Récompenses : une fin, une quantité, une seule utilisation (D-49) ───
alter table public.recompenses add column fin_le date, add column stock int check (stock between 1 and 100000);
grant insert (fin_le, stock), update (fin_le, stock) on public.recompenses to authenticated;
alter table public.attributions add column expire_le timestamptz not null default now() + interval '6 months';

create or replace function public.attribuer_recompense(p_client uuid, p_recompense uuid, p_motif text default 'Client fidèle')
returns text language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant(); g public.recompenses; s int; c text; aujourdhui date := (now() at time zone 'Africa/Ouagadougou')::date;
begin
  -- Verrou sur la relation : un double clic ne dépense pas deux fois les mêmes points.
  perform 1 from public.relations where restaurant_id = r and client_id = p_client for update;
  if not found then raise exception 'Cette personne n’est pas cliente de votre restaurant.'; end if;
  -- Verrou sur la récompense : la dernière d'un stock ne part pas deux fois.
  select * into g from public.recompenses where id = p_recompense and restaurant_id = r and actif for update;
  if g.id is null or g.fin_le < aujourdhui then raise exception 'Cette récompense n’est plus proposée.'; end if;
  if (select count(*) from public.attributions where recompense_id = g.id) >= g.stock then raise exception 'Il ne reste plus de « % ».', g.nom; end if;
  s := prive.solde(r, p_client);
  if g.points > s then raise exception 'Il faut % points. Ce client en a %.', g.points, s; end if;
  loop
    c := upper(left(replace(gen_random_uuid()::text, '-', ''), 6));
    insert into public.attributions (restaurant_id, client_id, recompense_id, motif, code, expire_le) values (r, p_client, g.id, left(coalesce(p_motif, ''), 100), c,
      coalesce((g.fin_le + 1)::timestamp at time zone 'Africa/Ouagadougou', now() + interval '6 months')) on conflict (restaurant_id, code) do nothing;
    exit when found;
  end loop;
  if g.points > 0 then
    insert into public.points (restaurant_id, client_id, points, motif, detail) values (r, p_client, -g.points, 'recompense', g.nom);
  end if;
  perform prive.noter(r, 'Récompense attribuée', g.nom);
  perform prive.evenement('cadeau_donne', r, p_client);
  return c;
end $$;

-- En salle : le serveur tape le code, le cadeau est donné une seule fois.
create function public.utiliser_recompense(p_code text, p_cle text default null) returns table (recompense text, client text)
language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.qui_sert(p_cle); a public.attributions; g text;
begin
  select * into a from public.attributions where restaurant_id = r and code = upper(trim(p_code)) for update;
  if a.id is null then raise exception 'Ce code n’existe pas dans votre restaurant.'; end if;
  if a.utilisee_le is not null then raise exception 'Ce cadeau a déjà été donné le %.', to_char(a.utilisee_le at time zone 'Africa/Ouagadougou', 'DD/MM/YYYY à HH24:MI'); end if;
  if a.expire_le <= now() then raise exception 'Ce cadeau n’est plus valable.'; end if;
  update public.attributions set utilisee_le = now() where id = a.id;
  select nom into g from public.recompenses where id = a.recompense_id;
  perform prive.noter(r, 'Récompense donnée en salle', g || ', code ' || a.code);
  perform prive.evenement('cadeau_utilise', r, a.client_id);
  return query select g, c.nom_public from public.clients c where c.id = a.client_id;
end $$;

-- ── 7. Cœurs, retraits, signalements ───────────────────────────────────────
grant select on public.coeurs to authenticated;
create policy moi on public.coeurs for select to authenticated using (auteur = (select prive.mon_client()));
create index on public.coeurs (auteur);

-- Un cœur par personne ayant un compte, jamais sur son propre contenu. Rend le nouveau total.
create function public.aimer(p_type text, p_id uuid, p_oui boolean) returns int language plpgsql security definer set search_path = '' as $$
declare c uuid := prive.exiger_client(); a uuid; ecart int; total int;
begin
  if p_type = 'avis' then select client_id into a from public.avis v where v.id = p_id and v.moderation = 'publie' and exists (select 1 from public.restaurants r where r.id = v.restaurant_id and r.valide_le is not null);
  elsif p_type = 'story' then select client_id into a from public.stories v where v.id = p_id and v.moderation = 'publie' and exists (select 1 from public.restaurants r where r.id = v.restaurant_id and r.valide_le is not null);
  else raise exception 'Contenu introuvable.'; end if;
  if not found then raise exception 'Contenu introuvable.'; end if;
  if a = c then raise exception 'C’est votre propre publication.'; end if;
  if p_oui then insert into public.coeurs (cible_type, cible_id, auteur) values (p_type, p_id, c) on conflict do nothing;
  else delete from public.coeurs where cible_type = p_type and cible_id = p_id and auteur = c; end if;
  get diagnostics ecart = row_count;
  ecart := case when p_oui then ecart else -ecart end;
  if p_type = 'avis' then update public.avis set nb_coeurs = nb_coeurs + ecart where id = p_id returning nb_coeurs into total;
  else update public.stories set nb_coeurs = nb_coeurs + ecart where id = p_id returning nb_coeurs into total; end if;
  return total;
end $$;
create function prive.effacer_coeurs() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.coeurs where cible_type = tg_argv[0] and cible_id = old.id;
  return null;
end $$;
create trigger effacer_coeurs after delete on public.avis for each row execute function prive.effacer_coeurs('avis');
create trigger effacer_coeurs after delete on public.stories for each row execute function prive.effacer_coeurs('story');

-- L'auteur retire ce qu'il a écrit. Ses points restent : ils viennent de la visite, pas de l'avis.
create function public.supprimer_ma_publication(p_type text, p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare c uuid := prive.exiger_client();
begin
  if p_type = 'avis' then delete from public.avis where id = p_id and client_id = c;
  elsif p_type = 'story' then delete from public.stories where id = p_id and client_id = c;
  else raise exception 'Publication introuvable.'; end if;
  if not found then raise exception 'Publication introuvable.'; end if;
end $$;

-- « Dire au restaurant, en privé » : avec le QR, avec ou sans compte. Toujours proposé, quelle que soit la note.
create function public.ecrire_au_restaurant(p_jeton text, p_sujet text, p_message text, p_contact text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.experiences; c uuid := prive.mon_client();
begin
  select * into e from public.experiences where jeton_empreinte = prive.empreinte(p_jeton) for update;
  if e.id is null or e.annulee_le is not null then raise exception 'Ce QR n’est plus valable.'; end if;
  if e.expire_le <= now() then raise exception 'Ce QR a expiré. Il était valable 5 heures après le repas.'; end if;
  if length(trim(coalesce(p_message, ''))) not between 5 and 1000 then raise exception 'Expliquez en quelques mots ce qui s’est passé.'; end if;
  if (select count(*) from public.signalements_prives s where s.experience_id = e.id) >= e.couverts then raise exception 'Cette table a déjà envoyé ses messages au restaurant.'; end if;
  insert into public.signalements_prives (restaurant_id, experience_id, client_id, sujet, message, contact)
    values (e.restaurant_id, e.id, c, left(trim(coalesce(p_sujet, '')), 60), trim(p_message), nullif(left(trim(coalesce(p_contact, '')), 80), ''));
  perform prive.evenement('signalement', e.restaurant_id, c, e.id);
end $$;

-- Vers TablePulse : un contenu signalé par un membre, ou un retrait contesté par son auteur. Une fois par personne et par contenu.
alter table public.moderations add column auteur uuid references public.clients on delete set null;
create unique index moderations_une_fois on public.moderations (cible_type, cible_id, auteur) where auteur is not null;
create index on public.moderations (auteur, cree_le desc);
create index on public.moderations (cible_type, cible_id);
create function public.signaler_a_tablepulse(p_type text, p_id uuid, p_motif text) returns void language plpgsql security definer set search_path = '' as $$
declare c uuid := prive.exiger_client(); r uuid; a uuid; m public.moderation; motif_net text := trim(coalesce(p_motif, ''));
begin
  if p_type = 'avis' then select restaurant_id, client_id, moderation into r, a, m from public.avis where id = p_id;
  elsif p_type = 'story' then select restaurant_id, client_id, moderation into r, a, m from public.stories where id = p_id; end if;
  -- L'auteur conteste un retrait ; les autres signalent ce qui est en ligne. Le reste n'existe pas pour eux.
  if r is null or not (case when a is not distinct from c then m = 'retire' else m = 'publie' end) then raise exception 'Contenu introuvable.'; end if;
  if length(motif_net) not between 3 and 500 then raise exception 'Expliquez en quelques mots pourquoi.'; end if;
  if (select count(*) from public.moderations x where x.auteur = c and x.cree_le > now() - interval '1 day') >= 20 then raise exception 'Vous avez envoyé beaucoup de signalements aujourd’hui. Réessayez demain.'; end if;
  insert into public.moderations (restaurant_id, cible_type, cible_id, origine, motif, auteur)
    values (r, p_type, p_id, case when a = c then 'auteur' else 'visiteur' end, motif_net, c) on conflict do nothing;
  if not found then raise exception 'Vous l’avez déjà signalé. TablePulse va relire.'; end if;
end $$;

-- Un restaurant signale un avis une fois ; tant que TablePulse n'a pas tranché, il n'encombre pas la file.
create or replace function public.signaler_avis(p_avis uuid, p_motif text) returns void language plpgsql security definer set search_path = '' as $$
declare r uuid := prive.exiger_gerant();
begin
  perform 1 from public.avis where id = p_avis and restaurant_id = r for update;
  if not found then raise exception 'Avis introuvable.'; end if;
  if exists (select 1 from public.moderations where cible_type = 'avis' and cible_id = p_avis and origine = 'restaurant' and statut = 'a_traiter') then
    raise exception 'Vous l’avez déjà signalé. TablePulse va relire.';
  end if;
  insert into public.moderations (restaurant_id, cible_type, cible_id, origine, motif) values (r, 'avis', p_avis, 'restaurant', trim(p_motif));
  perform prive.noter(r, 'Avis signalé à TablePulse', p_motif);
end $$;

-- Tout ce que montre la page « Mon compte », en une lecture. Chaque liste est bornée. Nul si la personne n'a pas encore de compte.
create function public.mon_compte() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nom', c.nom_public,
    'restaurants', (select coalesce(jsonb_agg(jsonb_build_object('id', m.restaurant_id, 'nom', m.nom, 'slug', m.slug, 'photo', m.photo, 'visites', m.visites, 'solde', m.solde,
        'valable_jusquau', m.valable_jusquau, 'recompenses', (select coalesce(jsonb_agg(jsonb_build_object('nom', g.nom, 'points', g.points) order by g.points, g.nom), '[]')
          from public.recompenses g where g.restaurant_id = m.restaurant_id and g.actif and g.points > 0 and (g.fin_le is null or g.fin_le >= (now() at time zone 'Africa/Ouagadougou')::date)))
        order by m.derniere_visite desc nulls last, m.nom), '[]') from public.mes_restaurants() m),
    'cadeaux', (select coalesce(jsonb_agg(x.o order by x.le desc), '[]') from (select a.attribuee_le le, jsonb_build_object('id', a.id, 'nom', g.nom, 'restaurant', r.nom, 'code', a.code,
        'expire_le', a.expire_le, 'utilisee_le', a.utilisee_le) o from public.attributions a join public.recompenses g on g.id = a.recompense_id join public.restaurants r on r.id = a.restaurant_id
        where a.client_id = c.id order by a.attribuee_le desc limit 30) x),
    'mouvements', (select coalesce(jsonb_agg(x.o order by x.le desc), '[]') from (select p.cree_le le, jsonb_build_object('id', p.id, 'points', p.points, 'motif', p.motif, 'detail', p.detail,
        'restaurant', r.nom, 'le', p.cree_le) o from public.points p join public.restaurants r on r.id = p.restaurant_id where p.client_id = c.id order by p.cree_le desc limit 50) x),
    'avis', (select coalesce(jsonb_agg(x.o order by x.le desc), '[]') from (select a.cree_le le, jsonb_build_object('id', a.id, 'restaurant', r.nom, 'slug', r.slug, 'le', a.cree_le,
        'commentaire', a.commentaire, 'moderation', a.moderation, 'motif', a.retrait_motif,
        'conteste', exists (select 1 from public.moderations m where m.cible_type = 'avis' and m.cible_id = a.id and m.auteur = c.id),
        'plats', (select coalesce(jsonb_agg(p.nom order by p.nom), '[]') from public.avis_plats n join public.plats p on p.id = n.plat_id where n.avis_id = a.id and n.note is not null)) o
        from public.avis a join public.restaurants r on r.id = a.restaurant_id where a.client_id = c.id order by a.cree_le desc limit 50) x))
  from public.clients c where c.id = (select prive.mon_client())
$$;

-- ── 8. Administration : prolonger un essai (D-51) ──────────────────────────
create function public.prolonger_essai(p_restaurant uuid, p_jours int default 30) returns timestamptz language plpgsql security definer set search_path = '' as $$
declare fin timestamptz;
begin
  if not prive.est_admin() then raise exception 'Réservé à TablePulse.'; end if;
  if p_jours is null or p_jours not between 1 and 90 then raise exception 'Une prolongation va de 1 à 90 jours.'; end if;
  update public.abonnements set essai_fin = greatest(essai_fin, now()) + make_interval(days => p_jours) where restaurant_id = p_restaurant and essai_debut is not null returning essai_fin into fin;
  if fin is null then raise exception 'Activez d’abord l’essai de ce restaurant.'; end if;
  perform prive.noter(p_restaurant, 'Essai prolongé', p_jours || ' jours, jusqu’au ' || to_char(fin, 'DD/MM/YYYY'));
  return fin;
end $$;

-- ── 9. Qui peut quoi ───────────────────────────────────────────────────────
alter table public.villes enable row level security;
alter table public.evenements enable row level security;
alter table prive.avis_a_relier enable row level security;
alter table prive.services enable row level security;
revoke all on public.villes, public.evenements, prive.avis_a_relier, prive.services from public, anon, authenticated;
grant select on public.villes to anon, authenticated;
create policy lecture on public.villes for select to anon, authenticated using (true);
grant select on public.evenements to authenticated;
create policy gerant_ou_admin on public.evenements for select to authenticated
  using (restaurant_id = (select prive.mon_restaurant()) or (select prive.est_admin()));

revoke all on function prive.ville_officielle(), prive.mot_visible(text), prive.suivre_mots(text[], text[]), prive.mots_du_menu(), prive.mots_du_restaurant(),
  prive.refaire_vocabulaire(), prive.ajout_seul(), prive.evenement(text, uuid, uuid, uuid), prive.exiger_client(), prive.numero_change(), prive.derniere_visite(uuid, uuid),
  prive.places_prises(uuid), prive.refuser_son_restaurant(uuid), prive.qui_sert(text), prive.effacer_coeurs(), prive.nom_affichable(text) from public, anon, authenticated;
revoke all on function public.ouvrir_mon_compte(text), public.changer_mon_nom(text), public.mon_compte(), public.lire_service(text), public.refaire_qr(uuid, text), public.supprimer_mon_compte(), public.confirmer_visite(text, text), public.lire_visite(text),
  public.envoyer_avis(text, jsonb, int, int, int, boolean, text, text), public.mes_restaurants(), public.autoriser_contact(uuid, boolean), public.ouvrir_service(),
  public.fermer_service(), public.creer_ticket(text, int, jsonb, int, text), public.annuler_ticket(uuid, text), public.utiliser_recompense(text, text),
  public.aimer(text, uuid, boolean), public.supprimer_ma_publication(text, uuid), public.ecrire_au_restaurant(text, text, text, text),
  public.signaler_a_tablepulse(text, uuid, text), public.prolonger_essai(uuid, int) from public, anon, authenticated;
-- Sans compte : le secret du QR, ou la clé de la salle, sert de preuve.
grant execute on function public.lire_visite(text), public.envoyer_avis(text, jsonb, int, int, int, boolean, text, text), public.ecrire_au_restaurant(text, text, text, text),
  public.creer_ticket(text, int, jsonb, int, text), public.annuler_ticket(uuid, text), public.utiliser_recompense(text, text), public.lire_service(text), public.refaire_qr(uuid, text) to anon, authenticated;
grant execute on function public.ouvrir_mon_compte(text), public.changer_mon_nom(text), public.mon_compte(), public.supprimer_mon_compte(), public.confirmer_visite(text, text), public.mes_restaurants(),
  public.autoriser_contact(uuid, boolean), public.ouvrir_service(), public.fermer_service(), public.aimer(text, uuid, boolean), public.supprimer_ma_publication(text, uuid),
  public.signaler_a_tablepulse(text, uuid, text), public.prolonger_essai(uuid, int) to authenticated;
