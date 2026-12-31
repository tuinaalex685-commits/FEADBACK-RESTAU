import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { nouvelleBase, personnes, u } from "./postgres";

const sql = (f: string) => readFileSync(`supabase/${f}`, "utf8");

/** Rejoue ce qui est collé à la main dans la vraie base : la migration, puis les liens de la salle. */
it("le texte à coller passe sur une base déjà remplie, et un ticket va jusqu'à l'avis public", async () => {
  const db = await nouvelleBase("20261230150000");
  await db.exec(`begin; ${sql("exemples.sql")}; commit;`);
  const res = await db.exec(`begin;\n${sql("migrations/20261230150000_comptes_et_visites.sql")}\ncommit;\n${sql("acces-salle.sql")}`);
  const liens = res.at(-1)!.rows as { nom: string; lien_de_la_salle: string }[];
  expect(liens).toHaveLength(3);
  const cle = liens[0].lien_de_la_salle.split("#")[1], q = personnes(() => db);
  const [{ s }] = await q<{ s: { menu: { plats: { id: string }[] }[] } }>(null, "select lire_service($1) s", [cle]);
  const plat = s.menu[0].plats[0].id;
  const [t] = await q<{ jeton: string }>(null, "select * from creer_ticket('7', 2, $1, null, $2)", [JSON.stringify([{ plat_id: plat, quantite: 1 }]), cle]);
  await q(null, "select * from envoyer_avis($1, $2, p_commentaire => 'Bon repas', p_pseudo => 'Awa')", [t.jeton, JSON.stringify([{ plat_id: plat, note: 4 }])]);
  expect(await q(null, "select 1 from avis where commentaire = 'Bon repas'")).toHaveLength(1);
}, 60_000);

it("l'espace du restaurant s'ajoute sans rien changer à ce qui marche déjà", async () => {
  const db = await nouvelleBase("20261230220000");
  await db.exec(`begin; ${sql("exemples.sql")}; commit;`);
  const liens = (await db.exec(sql("acces-salle.sql"))).at(-1)!.rows as { lien_de_la_salle: string }[];
  const cle = liens[0].lien_de_la_salle.split("#")[1], q = personnes(() => db);
  const avant = await q(null, "select id, slug, nom, valide_le from restaurants order by id"), salle = await q(null, "select lire_service($1) s", [cle]);
  await db.exec(`begin;\n${sql("migrations/20261230220000_espace_restaurant.sql")}\ncommit;`);
  expect(await q(null, "select id, slug, nom, valide_le from restaurants order by id")).toEqual(avant);
  expect(await q(null, "select lire_service($1) s", [cle])).toEqual(salle);
  await db.query("insert into auth.users (id) values ($1)", [u(1)]);
  expect((await q<{ s: string }>(u(1), "select creer_restaurant('Le Bon Coin', 'Koudougou', 'Centre', '70000000') s"))[0].s).toBe("le-bon-coin");
  // Étape 5, sur cette même base déjà remplie : le site en ligne garde ses réponses, et le tableau de bord s'ouvre.
  const ensuite = await q(null, "select id, slug, nom, valide_le from restaurants order by id");
  await db.exec(`begin;\n${sql("migrations/20261231120000_administration.sql")}\ncommit;`);
  expect(await q(null, "select id, slug, nom, valide_le from restaurants order by id")).toEqual(ensuite);
  expect(await q(null, "select lire_service($1) s", [cle])).toEqual(salle);
  await db.query("insert into administrateurs values ($1)", [u(1)]);
  expect((await q<{ n: number }>(u(1), "select jsonb_array_length(restaurants_a_valider()) n"))[0].n).toBeGreaterThan(0);
  expect((await q<{ t: { parcours: { inscrits: number } } }>(u(1), "select admin_tableau() t"))[0].t.parcours.inscrits).toBe(1);
}, 60_000);
