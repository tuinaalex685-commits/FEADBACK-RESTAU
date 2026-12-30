// Base de test : les vraies migrations et les vrais exemples dans un PostgreSQL embarqué, servis comme
// l'API de lecture en ligne. Les tests ne dépendent donc ni d'Internet ni du contenu de la vraie base.
// Les requêtes de src/donnees/lire.ts sont TRADUITES, pas imitées : un filtre inconnu fait échouer le test.
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { PGlite } from "@electric-sql/pglite";
import { fuzzystrmatch } from "@electric-sql/pglite/contrib/fuzzystrmatch";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

const db = new PGlite({ extensions: { pg_trgm, fuzzystrmatch } });
await db.exec(`create role anon nologin; create role authenticated nologin; grant usage on schema public to anon;
  create schema auth; create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;`);
for (const f of readdirSync("supabase/migrations").sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
await db.exec(`begin; ${readFileSync("supabase/exemples.sql", "utf8")}; commit;`);
// Un des trois restaurants passe pour réel : les tests vérifient les deux cas, montré ou caché aux moteurs.
await db.exec(`update restaurants set exemple = false where slug = 'la-braise-de-koko'; set role anon;`);

const nom = (x) => { if (!/^[a-z_]+$/.test(x)) throw new Error(`nom refusé : ${x}`); return x; };
const texte = (x) => `'${x.replaceAll("'", "''")}'`;
/** Table rendue par chaque fonction, pour savoir quelles relations elle ouvre. */
const FONCTIONS = { rechercher_restaurants: "restaurants", restaurants_a_tour_de_role: "restaurants", restaurant_suivant: "restaurants", rechercher_repas: "plats", repas_a_tour_de_role: "plats", resumer_villes: null };
const TABLES = ["restaurants", "categories", "plats", "recompenses", "avis", "stories"];
/** [condition, plusieurs lignes ?] ; `t` est la ligne principale, `e` la ligne liée. */
const LIENS = {
  "restaurants.plats": ["e.restaurant_id = t.id", true], "plats.restaurants": ["e.id = t.restaurant_id", false],
  "avis.clients": ["e.id = t.client_id", false], "avis.avis_plats": ["e.avis_id = t.id", true], "avis.reponses": ["e.avis_id = t.id", false],
  "stories.clients": ["e.id = t.client_id", false], "stories.story_medias": ["e.story_id = t.id", true],
};
function condition(alias, colonne, v) {
  const c = `${alias}.${nom(colonne)}`, [, op, reste] = v.match(/^(not\.is|eq|gt|is|in)\.(.*)$/s) ?? [];
  if (op === "eq") return `${c} = ${texte(reste)}`;
  if (op === "gt") return `${c} > ${texte(reste)}`;
  if (op === "in") return `${c}::text in (${reste.slice(1, -1).split(",").map(texte)})`;
  if (op && /^(null|true|false)$/.test(reste)) return `${c} is ${op === "is" ? "" : "not "}${reste}`;
  throw new Error(`filtre inconnu : ${colonne}=${v}`);
}
const tri = (alias, v) => (v ? ` order by ${v.split(",").map((x) => { const [c, sens] = x.split("."); return `${alias}.${nom(c)}${sens === "desc" ? " desc" : ""}`; })}` : "");
const bornes = (p, avant = "") => ["limit", "offset"].map((k) => (p[avant + k] ? ` ${k} ${Number(p[avant + k])}` : "")).join("");
const objet = (alias, champs) => `jsonb_build_object(${champs.map((c) => `'${nom(c)}', ${alias}.${c}`)})`;

function traduire(chemin, p) {
  const fonction = chemin.match(/\/rpc\/(\w+)$/)?.[1], table = fonction ? FONCTIONS[fonction] : chemin.split("/").pop();
  if (fonction ? table === undefined : !TABLES.includes(table)) return null;
  const args = Object.entries(p).filter(([k]) => fonction && k.startsWith("p_"));
  const source = fonction ? `${fonction}(${args.map(([k, v]) => `${nom(k)} => ${texte(v)}`)})` : table;
  if (p.select === "*") return `select to_jsonb(t) l from ${source} t`;
  const filtres = Object.entries(p).filter(([k]) => !["select", "order", "limit", "offset"].includes(k) && !args.some(([a]) => a === k));
  const ou = filtres.filter(([k]) => !k.includes(".")).map(([k, v]) => condition("t", k, v));
  const champs = p.select.match(/[a-z_]+(!inner)?(\([^)]*\))?/g);
  const liens = champs.filter((c) => c.includes("(")).map((c) => {
    const [, lie, inner, dedans] = c.match(/^([a-z_]+)(!inner)?\((.*)\)$/), [lien, plusieurs] = LIENS[`${table}.${lie}`] ?? [];
    if (!lien) throw new Error(`relation inconnue : ${table}.${lie}`);
    const siens = filtres.filter(([k]) => k.startsWith(`${lie}.`) && !/\.(order|limit)$/.test(k)).map(([k, v]) => condition("e", k.slice(lie.length + 1), v));
    // La vraie API refuse ce filtre quand les lignes viennent d'une fonction : le test doit échouer aussi.
    if (fonction && siens.length) throw new Error(`filtre sur ${lie} refusé avec une fonction`);
    const de = `from ${lie} e where ${[lien, ...siens].join(" and ")}`;
    if (inner) ou.push(`exists (select 1 ${de})`);
    const lignes = `select ${objet("e", dedans.split(","))} o ${de}${tri("e", p[`${lie}.order`])}${bornes(p, `${lie}.`)}`;
    return `'${lie}', ${plusieurs ? `(select coalesce(jsonb_agg(o), '[]') from (${lignes}) x)` : `(${lignes})`}`;
  });
  const simples = objet("t", champs.filter((c) => !c.includes("(")));
  return `select ${simples}${liens.length ? ` || jsonb_build_object(${liens})` : ""} l from ${source} t${ou.length ? ` where ${ou.join(" and ")}` : ""}${tri("t", p.order)}${bornes(p)}`;
}

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/") return res.writeHead(200).end();
  try {
    const sql = traduire(url.pathname, Object.fromEntries(url.searchParams));
    if (!sql) return res.writeHead(404).end();
    const { rows } = await db.query(sql);
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(rows.map((r) => r.l)));
  } catch (e) {
    console.error(req.url, e.message);
    res.writeHead(400).end(e.message);
  }
}).listen(3199, "127.0.0.1", () => console.log("Base de test prête"));
