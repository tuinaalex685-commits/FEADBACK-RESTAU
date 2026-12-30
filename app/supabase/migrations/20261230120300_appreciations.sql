-- « Aimé par 18 clients sur 20 » : compté par la base, sur les seuls avis publiés.
-- security_invoker : la vue respecte les règles de lecture de la personne qui la consulte.
create or replace view public.appreciations with (security_invoker = true) as
  select p.plat_id, a.restaurant_id, count(p.note)::int as nombre, (count(*) filter (where p.note >= 4))::int as bons
  from public.avis_plats p join public.avis a on a.id = p.avis_id
  where a.moderation = 'publie'
  group by p.plat_id, a.restaurant_id;
revoke all on public.appreciations from public, anon, authenticated;
grant select on public.appreciations to anon, authenticated;
