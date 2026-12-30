// Base de test : les vraies migrations et les vrais exemples dans un PostgreSQL embarqué, servis comme
// l'API de lecture en ligne. Les tests ne dépendent donc ni d'Internet ni du contenu de la vraie base.
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
await db.exec(`create role anon nologin; create role authenticated nologin; grant usage on schema public to anon;
  create schema auth; create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;`);
for (const f of readdirSync("supabase/migrations").sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
await db.exec(`begin; ${readFileSync("supabase/exemples.sql", "utf8")}; commit; set role anon;`);

// Un des trois restaurants passe pour réel : les tests vérifient les deux cas, montré ou caché aux moteurs.
await db.exec(`reset role; update restaurants set exemple = false where slug = 'la-braise-de-koko'; set role anon;`);

// Une requête par table lue par src/donnees/lire.ts. $1 : le restaurant (ou les plats) demandé, sinon tout. $2 : le nombre de lignes. $3 : combien en sauter.
const du = "($1::text is null or restaurant_id::text = $1)";
const sql = {
  restaurants: `select *, (select coalesce(jsonb_agg(jsonb_build_object('prix', prix, 'photo', photo) order by cree_le, id), '[]') from plats where restaurant_id = r.id and retire_le is null) plats from restaurants r where $1::text is null or slug = $1 order by nom limit $2`,
  categories: `select id, nom from categories where ${du} order by ordre limit $2`,
  plats: `select p.*, (select to_jsonb(r) from restaurants r where r.id = restaurant_id) restaurants from plats p where (${du} or id::text = any(string_to_array(trim(both '()' from $1), ','))) order by case when $1 is null then nom end, cree_le, nom limit $2`,
  appreciations: `select * from appreciations where ${du} limit $2`,
  recompenses: `select * from recompenses where ${du} and actif and points > 0 order by points limit $2`,
  avis: `select a.*, (select to_jsonb(c) from clients c where c.id = client_id) clients, (select to_jsonb(p) from reponses p where avis_id = a.id) reponses,
    (select jsonb_agg(to_jsonb(p)) from avis_plats p where avis_id = a.id and ($4::text is null or plat_id::text = $4)) avis_plats from avis a where ${du} and moderation = 'publie' and commentaire is not null and ($4::text is null or exists (select 1 from avis_plats where avis_id = a.id and plat_id::text = $4)) order by cree_le desc limit $2`,
  stories: `select s.*, (select to_jsonb(c) from clients c where c.id = client_id) clients, (select jsonb_agg(to_jsonb(m)) from story_medias m where story_id = s.id) story_medias
    from stories s where ${du} and moderation = 'publie' order by cree_le desc limit $2`,
};
createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const table = url.pathname.split("/").pop();
  if (!sql[table]) return res.writeHead(url.pathname === "/" ? 200 : 404).end();
  const p = url.searchParams;
  const cible = (p.get("slug") ?? p.get("restaurant_id") ?? p.get("id"))?.slice(3) ?? null;
  if (req.headers.prefer === "count=exact") {
    const { rows: [{ n }] } = await db.query(`select count(*)::int n from avis where ${du} and moderation = 'publie' and ($2 or commentaire is not null) and ($3::text is null or (recommande is not null and ($3 <> 'is.true' or recommande)))`, [cible, p.has("recommande"), p.get("recommande")]);
    return res.writeHead(200, { "content-type": "application/json", "content-range": `0-0/${n}` }).end("[]");
  }
  const plat = p.get("avis_plats.plat_id")?.slice(3) ?? null;
  const { rows } = await db.query(`${sql[table]} offset $3`, [cible, Number(p.get("limit") ?? 1000), Number(p.get("offset") ?? 0), ...(table === "avis" ? [plat] : [])]);
  res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(rows));
}).listen(3199, "127.0.0.1", () => console.log("Base de test prête"));
