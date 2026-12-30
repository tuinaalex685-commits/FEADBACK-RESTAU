-- Qui voit quoi. Tout est fermé par défaut, puis ouvert ligne par ligne et colonne par colonne.

-- ── Qui est connecté ? ─────────────────────────────────────────────────────
create function prive.mon_restaurant() returns uuid language sql stable security definer set search_path = '' as
$$ select restaurant_id from public.gerants where user_id = (select auth.uid()) $$;

create function prive.mon_client() returns uuid language sql stable security definer set search_path = '' as
$$ select client_id from public.clients_prives where user_id = (select auth.uid()) $$;

create function prive.est_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.administrateurs where user_id = (select auth.uid())) $$;

create function prive.statut_abonnement(r uuid) returns text language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case
      when suspendu_le is not null then 'suspendu'
      when paye_jusquau > now() then 'actif'
      when essai_debut is null and paye_jusquau is null then 'en_attente'
      when essai_fin > now() then 'essai'
      else 'expire' end
    from public.abonnements where restaurant_id = r), 'en_attente')
$$;

create function prive.solde(r uuid, c uuid) returns int language sql stable security definer set search_path = '' as
$$ select coalesce(sum(points), 0)::int from public.points where restaurant_id = r and client_id = c $$;

create function prive.noter(r uuid, a text, d text) returns void language sql security definer set search_path = '' as
$$ insert into public.journal (restaurant_id, user_id, action, detail) values (r, (select auth.uid()), a, left(d, 200)) $$;

-- ── Tout fermer ────────────────────────────────────────────────────────────
revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all tables in schema prive from public, anon, authenticated;
revoke all on all functions in schema prive from public, anon, authenticated;
revoke all on schema prive from public;
grant usage on schema prive to anon, authenticated;
grant execute on function prive.mon_restaurant(), prive.mon_client(), prive.est_admin() to anon, authenticated;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname in ('public') loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
alter table prive.compteurs enable row level security;

-- ── Lecture publique ───────────────────────────────────────────────────────
grant select on public.restaurants, public.categories, public.plats, public.clients, public.avis, public.avis_plats,
  public.avis_photos, public.reponses, public.stories, public.story_medias, public.recompenses to anon, authenticated;

-- Un restaurant non validé n'existe que pour son gérant et pour TablePulse. Expiré, il reste visible.
create policy lecture on public.restaurants for select to anon, authenticated
  using (valide_le is not null or id = (select prive.mon_restaurant()) or (select prive.est_admin()));
-- Les tables ci-dessous suivent la visibilité du restaurant (la sous-requête applique la règle précédente).
create policy lecture on public.categories for select to anon, authenticated
  using (restaurant_id in (select id from public.restaurants));
create policy lecture on public.plats for select to anon, authenticated
  using (restaurant_id in (select id from public.restaurants));
create policy lecture on public.recompenses for select to anon, authenticated
  using (restaurant_id in (select id from public.restaurants));
create policy lecture on public.clients for select to anon, authenticated using (true);

create policy lecture on public.avis for select to anon, authenticated using (
  (moderation = 'publie' and restaurant_id in (select id from public.restaurants))
  or restaurant_id = (select prive.mon_restaurant()) or client_id = (select prive.mon_client()) or (select prive.est_admin()));
create policy lecture on public.avis_plats for select to anon, authenticated using (avis_id in (select id from public.avis));
create policy lecture on public.reponses for select to anon, authenticated using (avis_id in (select id from public.avis));
create policy lecture on public.avis_photos for select to anon, authenticated using (
  (moderation = 'publie' and avis_id in (select id from public.avis))
  or restaurant_id = (select prive.mon_restaurant()) or (select prive.est_admin())
  or avis_id in (select id from public.avis where client_id = (select prive.mon_client())));

create policy lecture on public.stories for select to anon, authenticated using (
  (moderation = 'publie' and restaurant_id in (select id from public.restaurants))
  or restaurant_id = (select prive.mon_restaurant()) or client_id = (select prive.mon_client()) or (select prive.est_admin()));
create policy lecture on public.story_medias for select to anon, authenticated using (story_id in (select id from public.stories));

-- ── Client connecté : ses propres données ; gérant : celles de SON restaurant ─
grant select on public.clients_prives, public.relations, public.experiences, public.experience_plats, public.experience_clients,
  public.points, public.attributions, public.signalements_prives, public.journal, public.abonnements, public.gerants,
  public.administrateurs, public.moderations to authenticated;

-- Personne d'autre que le client ne lit ses coordonnées ici : ni gérant, ni administrateur.
create policy moi on public.clients_prives for select to authenticated using (user_id = (select auth.uid()));
create policy moi_ou_gerant on public.relations for select to authenticated
  using (client_id = (select prive.mon_client()) or restaurant_id = (select prive.mon_restaurant()));
create policy moi_ou_gerant on public.experience_clients for select to authenticated
  using (client_id = (select prive.mon_client()) or restaurant_id = (select prive.mon_restaurant()));
create policy moi_ou_gerant on public.experiences for select to authenticated using (
  restaurant_id = (select prive.mon_restaurant())
  or id in (select experience_id from public.experience_clients where client_id = (select prive.mon_client())));
create policy moi_ou_gerant on public.experience_plats for select to authenticated using (
  restaurant_id = (select prive.mon_restaurant())
  or experience_id in (select experience_id from public.experience_clients where client_id = (select prive.mon_client())));
create policy moi_ou_gerant on public.points for select to authenticated
  using (client_id = (select prive.mon_client()) or restaurant_id = (select prive.mon_restaurant()));
create policy moi_ou_gerant on public.attributions for select to authenticated
  using (client_id = (select prive.mon_client()) or restaurant_id = (select prive.mon_restaurant()));
create policy gerant on public.signalements_prives for select to authenticated using (restaurant_id = (select prive.mon_restaurant()));
create policy gerant_ou_admin on public.journal for select to authenticated
  using (restaurant_id = (select prive.mon_restaurant()) or (select prive.est_admin()));
create policy moi on public.gerants for select to authenticated using (user_id = (select auth.uid()) or (select prive.est_admin()));
create policy moi on public.administrateurs for select to authenticated using (user_id = (select auth.uid()));
create policy admin on public.moderations for select to authenticated using ((select prive.est_admin()));
create policy gerant_ou_admin on public.abonnements for select to authenticated
  using (restaurant_id = (select prive.mon_restaurant()) or (select prive.est_admin()));

-- ── Écritures simples du gérant : son profil, son menu, ses récompenses ────
-- Colonnes choisies une à une : ni l'adresse web, ni la validation, ni « exemple ».
grant update (accroche, description, photo, quartier, ville, adresse, lat, lng, telephone, whatsapp, horaires,
  points_par_visite, visites_regulier, fenetre_jours) on public.restaurants to authenticated;
create policy gerant_modifie on public.restaurants for update to authenticated
  using (id = (select prive.mon_restaurant())) with check (id = (select prive.mon_restaurant()));

grant insert (restaurant_id, nom, ordre), update (nom, ordre), delete on public.categories to authenticated;
grant insert (restaurant_id, categorie_id, slug, nom, description, prix, photo, disponible),
  update (categorie_id, nom, description, prix, photo, disponible, retire_le) on public.plats to authenticated;
grant insert (restaurant_id, nom, description, points, actif), update (nom, description, points, actif) on public.recompenses to authenticated;

do $$ declare t text; begin
  foreach t in array array['categories', 'plats', 'recompenses'] loop
    execute format('create policy gerant_ajoute on public.%I for insert to authenticated with check (restaurant_id = (select prive.mon_restaurant()))', t);
    execute format('create policy gerant_modifie on public.%I for update to authenticated using (restaurant_id = (select prive.mon_restaurant())) with check (restaurant_id = (select prive.mon_restaurant()))', t);
  end loop;
end $$;
create policy gerant_supprime on public.categories for delete to authenticated using (restaurant_id = (select prive.mon_restaurant()));

-- Chaque changement de menu ou de prix laisse une trace, quel que soit le chemin emprunté.
create function prive.tracer_plat() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if (select auth.uid()) is not null then perform prive.noter(new.restaurant_id, 'Plat ajouté', new.nom || ' : ' || new.prix || ' FCFA'); end if;
  elsif new.prix <> old.prix then
    perform prive.noter(new.restaurant_id, 'Prix modifié', new.nom || ' : ' || old.prix || ' → ' || new.prix || ' FCFA');
  elsif new.retire_le is distinct from old.retire_le then
    perform prive.noter(new.restaurant_id, case when new.retire_le is null then 'Plat remis au menu' else 'Plat retiré du menu' end, new.nom);
  end if;
  return new;
end $$;
create trigger tracer after insert or update on public.plats for each row execute function prive.tracer_plat();
