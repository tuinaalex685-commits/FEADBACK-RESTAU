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

// Une requête par table lue par src/donnees/lire.ts ($1 : le restaurant demandé).
const sql = {
  restaurants: `select *, (select coalesce(jsonb_agg(jsonb_build_object('prix', prix)), '[]') from plats where restaurant_id = r.id and retire_le is null) plats from restaurants r where $1::text is null or slug = $1 order by nom`,
  categories: `select id, nom from categories where restaurant_id = $1 order by ordre`,
  plats: `select * from plats where restaurant_id = $1 order by cree_le, nom`,
  appreciations: `select * from appreciations where restaurant_id = $1`,
  recompenses: `select * from recompenses where restaurant_id = $1 and actif and points > 0 order by points`,
  avis: `select a.*, (select to_jsonb(c) from clients c where c.id = client_id) clients, (select to_jsonb(p) from reponses p where avis_id = a.id) reponses,
    (select jsonb_agg(to_jsonb(p)) from avis_plats p where avis_id = a.id) avis_plats from avis a where restaurant_id = $1 and moderation = 'publie' and commentaire is not null order by cree_le desc limit 8`,
  stories: `select s.*, (select to_jsonb(c) from clients c where c.id = client_id) clients, (select jsonb_agg(to_jsonb(m)) from story_medias m where story_id = s.id) story_medias
    from stories s where restaurant_id = $1 and moderation = 'publie' order by cree_le desc limit 8`,
};
createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const table = url.pathname.split("/").pop();
  if (!sql[table]) return res.writeHead(url.pathname === "/" ? 200 : 404).end();
  const cible = (url.searchParams.get("slug") ?? url.searchParams.get("restaurant_id"))?.slice(3) ?? null;
  const { rows } = await db.query(sql[table], [cible]);
  res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(rows));
}).listen(3199, "127.0.0.1", () => console.log("Base de test prête"));
