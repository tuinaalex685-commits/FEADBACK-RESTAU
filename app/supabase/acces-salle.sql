-- À coller dans l'éditeur SQL : ouvre l'écran de la salle des restaurants d'exemple et rend un lien secret pour chacun.
-- Relancer ce fichier remplace les liens : les anciens ne marchent plus.
with cles as materialized (
  select id, nom, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') secret from public.restaurants where exemple
), pose as (
  insert into prive.services (restaurant_id, empreinte) select id, prive.empreinte(secret) from cles
  on conflict (restaurant_id) do update set empreinte = excluded.empreinte, cree_le = now()
)
select nom, 'https://tablepulse-three.vercel.app/equipe#' || secret as lien_de_la_salle from cles order by nom;
