-- Tenir la charge : 5 000 restaurants, des centaines de milliers d'avis, sans reconstruire.
-- Trois principes : aucune lecture publique ne parcourt une table entière ; la recherche se fait dans la base ;
-- les totaux affichés partout sont tenus à jour à l'écriture, jamais recomptés à chaque visite.
-- Mesures avant et après : app/mesures. Rien n'est supprimé, le site déjà en ligne continue de fonctionner.

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;       -- trouver « lloc » dans « alloco » par index
create extension if not exists fuzzystrmatch with schema extensions; -- pardonner une faute de frappe

-- ── 1. Écrire une recherche comme on parle ─────────────────────────────────
-- Même résultat que `normaliser` dans src/domain/recherche.ts : sans accent, sans majuscule, des mots séparés.
create function prive.normaliser(t text) returns text language sql immutable strict parallel safe set search_path = '' as $$
  select trim(regexp_replace(lower(regexp_replace(normalize(replace(replace(t, 'œ', 'oe'), 'Œ', 'oe'), NFD),
    '[\u0300-\u036f]', '', 'g')), '[^a-z0-9]+', ' ', 'g'))
$$;
grant execute on function prive.normaliser(text) to anon, authenticated;

alter table public.restaurants
  add column pays text not null default 'BF' check (pays ~ '^[A-Z]{2}$'),
  add column ville_slug text not null generated always as (replace(prive.normaliser(ville), ' ', '-')) stored,
  add column recherche text not null default '',
  add column nb_avis int not null default 0,         -- avis écrits et publiés
  add column nb_oui int not null default 0,          -- « Vous le recommandez ? » : oui
  add column nb_recommandations int not null default 0; -- réponses à cette question, oui ou non
alter table public.plats
  add column recherche text not null default '',
  add column nb_notes int not null default 0,
  add column nb_aimes int not null default 0;        -- notes 4 et 5, « Bon » et « Excellent »

-- Le vocabulaire des menus : quelques milliers de mots, pour corriger une faute sans relire tous les plats.
create table prive.mots (mot text primary key);
alter table prive.mots enable row level security;
revoke all on prive.mots from public, anon, authenticated;

create function prive.retenir_mots(t text) returns void language sql security definer set search_path = '' as $$
  -- Toujours dans le même ordre : deux gérants qui enregistrent en même temps ne se bloquent pas.
  insert into prive.mots select distinct m from unnest(string_to_array(t, ' ')) m where length(m) between 4 and 30 order by m on conflict do nothing
$$;

create function prive.indexer_restaurant() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- L'espace du début permet de chercher « un mot qui commence par ».
  new.recherche := ' ' || prive.normaliser(concat_ws(' ', new.nom, new.quartier, new.ville, new.accroche));
  perform prive.retenir_mots(new.recherche);
  return new;
end $$;
create function prive.indexer_plat() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select ' ' || prive.normaliser(concat_ws(' ', new.nom, new.description, r.nom, r.quartier, r.ville)) into new.recherche
    from public.restaurants r where r.id = new.restaurant_id;
  new.recherche := coalesce(new.recherche, '');
  perform prive.retenir_mots(new.recherche);
  return new;
end $$;
-- Un restaurant qui change de nom ou de ville : ses plats se retrouvent sous le nouveau nom.
create function prive.reindexer_menu() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.plats set nom = nom where restaurant_id = new.id;
  return null;
end $$;
create trigger indexer before insert or update of nom, quartier, ville, accroche on public.restaurants
  for each row execute function prive.indexer_restaurant();
create trigger indexer before insert or update of nom, description, restaurant_id on public.plats
  for each row execute function prive.indexer_plat();
create trigger reindexer after update of nom, quartier, ville on public.restaurants
  for each row when (old.recherche is distinct from new.recherche) execute function prive.reindexer_menu();

-- ── 2. Les totaux, tenus à l'écriture ──────────────────────────────────────
create function prive.ajuster_plat(p uuid, n smallint, sens int) returns void language sql security definer set search_path = '' as $$
  update public.plats set nb_notes = nb_notes + sens, nb_aimes = nb_aimes + case when n >= 4 then sens else 0 end where id = p and n is not null
$$;
-- Met toujours à jour la ligne du restaurant, même sans rien à ajouter : ce verrou fait passer les avis d'un même
-- restaurant l'un après l'autre, donc deux tables qui notent les mêmes plats ne se bloquent jamais mutuellement.
create function prive.ajuster_restaurant(a public.avis, sens int) returns void language sql security definer set search_path = '' as $$
  update public.restaurants set nb_avis = nb_avis + case when a.commentaire is not null then sens else 0 end,
    nb_oui = nb_oui + case when a.recommande then sens else 0 end,
    nb_recommandations = nb_recommandations + case when a.recommande is not null then sens else 0 end
    where id = a.restaurant_id
$$;

create function prive.compter_note() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- Quand l'avis entier disparaît, `compter_avis` a déjà retiré ses notes et l'avis n'existe plus ici.
  if tg_op <> 'INSERT' and exists (select 1 from public.avis where id = old.avis_id and moderation = 'publie') then
    perform prive.ajuster_plat(old.plat_id, old.note, -1);
  end if;
  if tg_op <> 'DELETE' and exists (select 1 from public.avis where id = new.avis_id and moderation = 'publie') then
    perform prive.ajuster_plat(new.plat_id, new.note, 1);
  end if;
  return null;
end $$;
create trigger compter after insert or delete or update of note, plat_id on public.avis_plats for each row execute function prive.compter_note();

create function prive.compter_avis() returns trigger language plpgsql security definer set search_path = '' as $$
declare avant boolean := tg_op <> 'INSERT' and old.moderation = 'publie'; apres boolean := tg_op <> 'DELETE' and new.moderation = 'publie';
begin
  if avant then perform prive.ajuster_restaurant(old, -1); end if;
  if apres then perform prive.ajuster_restaurant(new, 1); end if;
  -- Retiré ou remis par TablePulse : ses notes suivent.
  if avant is distinct from apres and tg_op <> 'INSERT' then
    perform prive.ajuster_plat(x.plat_id, x.note, case when apres then 1 else -1 end)
      from (select plat_id, note from public.avis_plats where avis_id = old.id order by plat_id) x;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger compter after insert or update of moderation, commentaire, recommande on public.avis for each row execute function prive.compter_avis();
create trigger compter_suppression before delete on public.avis for each row execute function prive.compter_avis();

-- Recompte tout depuis les avis. Sert ici au premier remplissage, puis de réparation si un doute apparaît.
create function prive.recompter() returns void language sql security definer set search_path = '' as $$
  update public.plats p set nb_notes = coalesce(t.n, 0), nb_aimes = coalesce(t.b, 0)
    from public.plats q left join (
      select x.plat_id, count(x.note)::int n, (count(*) filter (where x.note >= 4))::int b
      from public.avis_plats x join public.avis a on a.id = x.avis_id where a.moderation = 'publie' group by x.plat_id) t on t.plat_id = q.id
    where p.id = q.id and (p.nb_notes, p.nb_aimes) is distinct from (coalesce(t.n, 0), coalesce(t.b, 0));
  update public.restaurants r set nb_avis = coalesce(t.n, 0), nb_oui = coalesce(t.o, 0), nb_recommandations = coalesce(t.q, 0)
    from public.restaurants s left join (
      select restaurant_id, count(commentaire)::int n, (count(*) filter (where recommande))::int o, count(recommande)::int q
      from public.avis where moderation = 'publie' group by restaurant_id) t on t.restaurant_id = s.id
    where r.id = s.id and (r.nb_avis, r.nb_oui, r.nb_recommandations) is distinct from (coalesce(t.n, 0), coalesce(t.o, 0), coalesce(t.q, 0));
$$;

-- Même vue, mêmes colonnes : elle lit maintenant les totaux au lieu de relire tous les avis.
create or replace view public.appreciations with (security_invoker = true) as
  select id as plat_id, restaurant_id, nb_notes as nombre, nb_aimes as bons from public.plats where nb_notes > 0;

-- ── 3. Remplir ce qui existe déjà ──────────────────────────────────────────
update public.restaurants set nom = nom;
update public.plats set nom = nom;
select prive.recompter();

-- ── 4. Index des lectures réelles ──────────────────────────────────────────
create index plats_par_nom on public.plats ((photo is null), nom, id) where retire_le is null;
create index plats_par_prix on public.plats (prix, (photo is null), nom, id) where retire_le is null;
create index plats_recherche on public.plats using gin (recherche extensions.gin_trgm_ops);
create index restaurants_par_nom on public.restaurants (nom, id) where valide_le is not null;
create index restaurants_par_ville on public.restaurants (ville_slug, nom, id) where valide_le is not null;
create index restaurants_recherche on public.restaurants using gin (recherche extensions.gin_trgm_ops);
create index avis_fil on public.avis (cree_le desc, id) where moderation = 'publie' and commentaire is not null;
create index avis_fil_restaurant on public.avis (restaurant_id, cree_le desc, id) where moderation = 'publie' and commentaire is not null;

-- ── 5. Règles d'accès : même sens, sans parcourir toute la table ────────────
-- « x in (select id from avis) » relit tous les avis ; « exists (… where id = x) » va droit à la bonne ligne.
alter policy lecture on public.categories using (exists (select 1 from public.restaurants r where r.id = restaurant_id));
alter policy lecture on public.plats using (exists (select 1 from public.restaurants r where r.id = restaurant_id));
alter policy lecture on public.recompenses using (exists (select 1 from public.restaurants r where r.id = restaurant_id));
alter policy lecture on public.avis using (
  (moderation = 'publie' and exists (select 1 from public.restaurants r where r.id = restaurant_id))
  or restaurant_id = (select prive.mon_restaurant()) or client_id = (select prive.mon_client()) or (select prive.est_admin()));
alter policy lecture on public.avis_plats using (exists (select 1 from public.avis a where a.id = avis_id));
alter policy lecture on public.reponses using (exists (select 1 from public.avis a where a.id = avis_id));
alter policy lecture on public.avis_photos using (
  (moderation = 'publie' and exists (select 1 from public.avis a where a.id = avis_id))
  or restaurant_id = (select prive.mon_restaurant()) or (select prive.est_admin())
  or exists (select 1 from public.avis a where a.id = avis_id and a.client_id = (select prive.mon_client())));
alter policy lecture on public.stories using (
  (moderation = 'publie' and exists (select 1 from public.restaurants r where r.id = restaurant_id))
  or restaurant_id = (select prive.mon_restaurant()) or client_id = (select prive.mon_client()) or (select prive.est_admin()));
alter policy lecture on public.story_medias using (exists (select 1 from public.stories s where s.id = story_id));

-- La liste des clients ne s'aspire plus : un nom n'est public que s'il signe un avis ou une photo que l'on peut lire.
alter policy lecture on public.clients using (
  id = (select prive.mon_client()) or (select prive.est_admin())
  or exists (select 1 from public.avis a where a.client_id = clients.id)
  or exists (select 1 from public.stories s where s.client_id = clients.id));
create policy gerant on public.clients for select to authenticated
  using (exists (select 1 from public.relations l where l.client_id = clients.id and l.restaurant_id = (select prive.mon_restaurant())));

-- ── 6. Chercher ────────────────────────────────────────────────────────────
-- Les mots demandés, du plus long (le plus rare, celui qui guide l'index) au plus court. Un mot absent de tous les menus
-- est remplacé par le plus proche (« poluet » → « poulet »). On regarde les menus d'aujourd'hui, pas le vocabulaire : une faute
-- enregistrée un jour par un gérant, puis corrigée, ne doit pas bloquer la correction pour toujours. Un mot court se cherche en début de mot : « tô », pas « resto ».
-- `materialized` : la base passe par l'index au lieu de relire tous les plats quand le mot n'existe nulle part.
create function prive.au_menu(m text) returns boolean language sql stable security definer set search_path = '' as $$
  with r as materialized (select 1 from public.restaurants r where r.valide_le is not null and r.recherche like '%' || m || '%'),
    p as materialized (select p.restaurant_id from public.plats p where p.retire_le is null and p.recherche like '%' || m || '%')
  select exists (select 1 from r) or exists (select 1 from p where exists (select 1 from public.restaurants r where r.id = p.restaurant_id and r.valide_le is not null))
$$;
create function prive.motifs(p_texte text) returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(case when length(m) < 3 then '% ' else '%' end || m || '%' order by length(m) desc, m), '{}') from (
  select coalesce(
    case when length(m) >= 4 and not prive.au_menu(m) then (
      select c.mot from (select v.mot, row_number() over (order by least(d.entier, d.debut), d.entier, v.mot) rang from prive.mots v
        cross join lateral (select extensions.levenshtein_less_equal(m, v.mot, 2) entier, extensions.levenshtein_less_equal(m, left(v.mot, length(m)), 2) debut) d
        where length(v.mot) >= length(m) - 2
          and (least(d.entier, d.debut) <= case when length(m) <= 6 then 1 else 2 end
            -- Deux lettres inversées comptent pour deux fautes : on vérifie que ce sont bien les mêmes lettres.
            or (d.entier = 2 and length(v.mot) = length(m)
              and (select string_agg(c, '' order by c) from unnest(string_to_array(v.mot, null)) c) = (select string_agg(c, '' order by c) from unnest(string_to_array(m, null)) c)))
        order by rang limit 12) c where prive.au_menu(c.mot) order by c.rang limit 1) end, m) m
  from unnest((string_to_array(prive.normaliser(left(p_texte, 80)), ' '))[1:6]) t(m) where m <> '') x
$$;

-- `security definer` : sinon les règles d'accès interdisent à la recherche d'utiliser son index. Le filtre
-- « restaurant validé, plat au menu » est donc écrit ici, et ces tables ne contiennent rien de privé.
create function public.rechercher_repas(p_texte text default '', p_ville text default null,
  p_tri text default 'nom', p_limite int default 25)
returns setof public.plats language plpgsql stable security definer set search_path = '' as $$
declare
  n int := least(greatest(coalesce(p_limite, 25), 1), 241);
  motifs text[] := prive.motifs(p_texte);
  guide text := motifs[1];
begin
  if guide is null and p_tri = 'prix' then
    return query select p.* from public.plats p where p.retire_le is null
      and exists (select 1 from public.restaurants r where r.id = p.restaurant_id and r.valide_le is not null and (p_ville is null or r.ville_slug = p_ville))
      order by p.prix, (p.photo is null), p.nom, p.id limit n;
  elsif guide is null then
    return query select p.* from public.plats p where p.retire_le is null
      and exists (select 1 from public.restaurants r where r.id = p.restaurant_id and r.valide_le is not null and (p_ville is null or r.ville_slug = p_ville))
      order by (p.photo is null), p.nom, p.id limit n;
  else
    return query select p.* from public.plats p where p.retire_le is null and p.recherche like guide and p.recherche like all (motifs)
      and exists (select 1 from public.restaurants r where r.id = p.restaurant_id and r.valide_le is not null and (p_ville is null or r.ville_slug = p_ville))
      -- D'abord les plats qui portent ce nom, puis ceux dont la description ou le restaurant en parle.
      order by case when p_tri = 'prix' then p.prix end, case when ' ' || prive.normaliser(p.nom) like all (motifs) then 0 else 1 end,
        (p.photo is null), p.nom, p.id limit n;
  end if;
end $$;

create function public.rechercher_restaurants(p_texte text default '', p_ville text default null, p_limite int default 25)
returns setof public.restaurants language plpgsql stable security definer set search_path = '' as $$
declare
  n int := least(greatest(coalesce(p_limite, 25), 1), 241);
  motifs text[] := prive.motifs(p_texte);
  guide text := motifs[1];
begin
  -- Par nom, jamais par note ni par activité : TablePulse ne classe pas les restaurants entre eux (D-01).
  if guide is null then
    return query select r.* from public.restaurants r where r.valide_le is not null and (p_ville is null or r.ville_slug = p_ville) order by r.nom, r.id limit n;
  else
    return query select r.* from public.restaurants r where r.valide_le is not null and (p_ville is null or r.ville_slug = p_ville)
      and r.recherche like guide and r.recherche like all (motifs)
      -- D'abord celui qui porte exactement ce nom, puis ceux dont le nom contient ces mots, puis ceux du quartier ou de la ville.
      order by case when prive.normaliser(r.nom) = prive.normaliser(p_texte) then 0 when ' ' || prive.normaliser(r.nom) like all (motifs) then 1 else 2 end, r.nom, r.id limit n;
  end if;
end $$;

-- L'accueil n'a que quelques places : chacun y passe à tour de rôle. `p_tour` avance d'un à chaque période.
-- `p_pas` : de combien on avance, au plus le nombre de places vraiment visibles, sinon certains ne passeraient jamais.
-- `p_budget` : seulement les restaurants qui servent aujourd'hui un plat à ce prix ou moins.
create function public.restaurants_a_tour_de_role(p_tour bigint, p_nombre int default 6, p_pas int default null, p_ville text default null, p_budget int default null)
returns setof public.restaurants language plpgsql stable security definer set search_path = '' as $$
declare n int := least(greatest(coalesce(p_nombre, 6), 1), 241); pas int := least(greatest(coalesce(p_pas, n), 1), n); tous uuid[]; total int; debut int;
begin
  select array_agg(r.id order by r.nom, r.id) into tous from public.restaurants r
    where r.valide_le is not null and (p_ville is null or r.ville_slug = p_ville)
      and (p_budget is null or exists (select 1 from public.plats p where p.restaurant_id = r.id and p.retire_le is null and p.disponible and p.prix <= p_budget));
  total := coalesce(cardinality(tous), 0);
  if total = 0 then return; end if;
  -- S'il y a de la place pour tous, seul l'ordre tourne ; sinon, le groupe suivant prend la place.
  debut := ((coalesce(p_tour, 0) % total) * (case when total > pas then pas else 1 end) % total + total) % total;
  return query select r.* from unnest((tous[debut + 1:] || tous[:debut])[:n]) with ordinality x(id, rang)
    join public.restaurants r on r.id = x.id order by x.rang;
end $$;

-- « Je mange où ? » : des plats servis aujourd'hui, dans ce budget, chez les restaurants dont c'est le tour. Les plats
-- en photo d'abord, puis un plat par restaurant avant d'en montrer un deuxième.
create function public.repas_a_tour_de_role(p_tour bigint, p_nombre int default 6, p_ville text default null, p_budget int default null)
returns setof public.plats language sql stable security definer set search_path = '' as $$
  select p.* from public.restaurants_a_tour_de_role(p_tour, 24, p_nombre, p_ville, coalesce(p_budget, 2147483647)) with ordinality r
    cross join lateral (select x.id, row_number() over (order by (x.photo is null), x.prix desc, x.id) place from public.plats x
      where x.restaurant_id = r.id and x.retire_le is null and x.disponible and (p_budget is null or x.prix <= p_budget)) c
    join public.plats p on p.id = c.id
  order by (p.photo is null), c.place, r.ordinality limit least(greatest(coalesce(p_nombre, 6), 1), 24)
$$;

-- « La table suivante » : par nom, en boucle, jamais le restaurant lui-même.
create function public.restaurant_suivant(p_id uuid) returns setof public.restaurants language sql stable security definer set search_path = '' as $$
  select r.* from public.restaurants r where r.id <> p_id and r.id = coalesce(
    (select s.id from public.restaurants s where s.valide_le is not null
      and (s.nom, s.id) > (select m.nom, m.id from public.restaurants m where m.id = p_id) order by s.nom, s.id limit 1),
    (select s.id from public.restaurants s where s.valide_le is not null order by s.nom, s.id limit 1))
$$;

-- Les villes, avec ce que l'accueil et la page de la ville en disent. Deux budgets, comptés sur les plats servis.
create function public.resumer_villes(p_petit int default 1500, p_moyen int default 3000, p_ville text default null)
returns table (slug text, nom text, restaurants int, repas int, prix_min int, prix_max int, servis int, servis_petit int, servis_moyen int)
language sql stable security definer set search_path = '' as $$
  select r.ville_slug, min(r.ville), count(distinct r.id)::int, count(p.id)::int, min(p.prix), max(p.prix),
    (count(*) filter (where p.disponible))::int, (count(*) filter (where p.disponible and p.prix <= p_petit))::int, (count(*) filter (where p.disponible and p.prix <= p_moyen))::int
  from public.restaurants r left join public.plats p on p.restaurant_id = r.id and p.retire_le is null
  where r.valide_le is not null and r.ville_slug <> '' and (p_ville is null or r.ville_slug = p_ville) group by r.ville_slug order by 3 desc, 1 limit 200
$$;

-- ── 7. Garde-fous : une page de restaurant reste légère, même mal remplie ───
create function prive.limiter() returns trigger language plpgsql security definer set search_path = '' as $$
declare n int; maxi int := tg_argv[0]::int;
begin
  if tg_table_name = 'plats' then select count(*) into n from public.plats where restaurant_id = new.restaurant_id and retire_le is null and id <> new.id;
  elsif tg_table_name = 'categories' then select count(*) into n from public.categories where restaurant_id = new.restaurant_id and id <> new.id;
  else select count(*) into n from public.recompenses where restaurant_id = new.restaurant_id and actif and id <> new.id; end if;
  if n >= maxi then raise exception 'Vous avez atteint la limite de % %.', maxi, tg_argv[1]; end if;
  return new;
end $$;
create trigger limiter_ajout before insert on public.plats for each row execute function prive.limiter('300', 'repas au menu');
create trigger limiter_retour before update of retire_le on public.plats for each row when (old.retire_le is not null and new.retire_le is null) execute function prive.limiter('300', 'repas au menu');
create trigger limiter_ajout before insert on public.categories for each row execute function prive.limiter('40', 'catégories');
create trigger limiter_ajout before insert on public.recompenses for each row when (new.actif) execute function prive.limiter('50', 'récompenses proposées');
create trigger limiter_retour before update of actif on public.recompenses for each row when (not old.actif and new.actif) execute function prive.limiter('50', 'récompenses proposées');

-- ── 8. Droits ──────────────────────────────────────────────────────────────
revoke all on function prive.retenir_mots(text), prive.indexer_restaurant(), prive.indexer_plat(), prive.reindexer_menu(),
  prive.ajuster_plat(uuid, smallint, int), prive.ajuster_restaurant(public.avis, int), prive.compter_note(), prive.compter_avis(),
  prive.recompter(), prive.motifs(text), prive.au_menu(text), prive.limiter() from public, anon, authenticated;
revoke all on function public.rechercher_repas(text, text, text, int), public.rechercher_restaurants(text, text, int),
  public.restaurants_a_tour_de_role(bigint, int, int, text, int), public.repas_a_tour_de_role(bigint, int, text, int), public.resumer_villes(int, int, text), public.restaurant_suivant(uuid) from public;
grant execute on function public.rechercher_repas(text, text, text, int), public.rechercher_restaurants(text, text, int),
  public.restaurants_a_tour_de_role(bigint, int, int, text, int), public.repas_a_tour_de_role(bigint, int, text, int), public.resumer_villes(int, int, text), public.restaurant_suivant(uuid) to anon, authenticated;
