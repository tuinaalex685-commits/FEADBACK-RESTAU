// `node mesures/lectures.mjs` : la base à 5 000 restaurants, avec les migrations actuelles. Chaque lecture doit rester courte.
import { chrono, peupler } from "./peupler.mjs";
const db = await peupler({ avis: 60000, clients: 30000, jusqua: "20261230130000" });
const R = "00000000-0000-4000-8000-000000000042";
const cas = [
  ["fil des avis (13)", `select a.*, (select to_jsonb(c) from clients c where c.id=a.client_id) c, (select to_jsonb(r) from reponses r where r.avis_id=a.id) rep, (select jsonb_agg(p) from avis_plats p where p.avis_id=a.id) pl from avis a where moderation='publie' and commentaire is not null order by cree_le desc, id limit 13`],
  ["avis d'un restaurant (8)", `select a.*, (select to_jsonb(c) from clients c where c.id=a.client_id) c, (select jsonb_agg(p) from avis_plats p where p.avis_id=a.id) pl from avis a where restaurant_id='${R}' and moderation='publie' and commentaire is not null order by cree_le desc, id limit 8`],
  ["appréciations d'un restaurant", `select * from appreciations where restaurant_id='${R}'`],
  ["repas par nom (25)", "select * from rechercher_repas()"],
  ["repas par prix (25)", "select * from rechercher_repas(p_tri=>'prix')"],
  ["repas : poulet", "select * from rechercher_repas('poulet')"],
  ["repas : poluet (faute)", "select * from rechercher_repas('poluet')"],
  ["repas : mot de deux lettres", "select * from rechercher_repas('to')"],
  ["repas : rien ne correspond", "select * from rechercher_repas('xylophone')"],
  ["repas d'une ville, petit budget", "select * from repas_a_tour_de_role(700, 6, 'kaya', 1500)"],
  ["repas partout, tout budget", "select * from repas_a_tour_de_role(700)"],
  ["restaurants (25)", "select * from rechercher_restaurants()"],
  ["restaurants : quartier 12 kaya", "select * from rechercher_restaurants('quartier 12 kaya')"],
  ["restaurants à tour de rôle", "select * from restaurants_a_tour_de_role(700)"],
  ["villes", "select * from resumer_villes()"],
  ["une ville", "select * from resumer_villes(p_ville=>'kaya')"],
  ["table suivante", `select * from restaurant_suivant('${R}')`],
  ["restaurants : mot très courant", "select * from rechercher_restaurants('ouagadougou')"],
];
const t = []; for (const [nom, sql] of cas) t.push(await chrono(db, nom, sql));
console.table(t);
