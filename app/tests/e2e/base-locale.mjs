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
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  create schema storage; grant usage on schema storage to anon, authenticated;
  create table storage.buckets (id text primary key, name text not null, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets, name text);
  alter table storage.objects enable row level security; grant select, insert on storage.objects to anon, authenticated;`);
for (const f of readdirSync("supabase/migrations").sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
await db.exec(`begin; ${readFileSync("supabase/exemples.sql", "utf8")}; commit;`);
// Un des trois restaurants passe pour réel : les tests vérifient les deux cas, montré ou caché aux moteurs.
await db.exec(`update restaurants set exemple = false where slug = 'la-braise-de-koko';`);
// Une administratrice TablePulse, pour valider les restaurants créés pendant les tests.
const ADMIN = "00000000-0000-4000-8000-0000000000ad";
await db.exec(`insert into auth.users values ('${ADMIN}'); insert into administrateurs values ('${ADMIN}');`);
// Un avis signalé par appareil de test, pour le trancher depuis l'administration.
for (const appareil of ["desktop-chrome", "mobile-android"]) await db.query(`insert into moderations (restaurant_id, cible_type, cible_id, origine, motif)
  select restaurant_id, 'avis', id, 'restaurant', $1 from avis a where not exists (select 1 from moderations m where m.cible_id = a.id) order by id limit 1`, [`Signalé ${appareil}`]);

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

/** Ce que le site écrit : connexion, opérations et photos. Mêmes rôles et mêmes règles d'accès qu'en ligne. */
const comptes = new Map([["admin@tablepulse.test", { id: ADMIN, motDePasse: "motdepasse" }]]), fichiers = new Map();
const comme = (uid, f) => db.transaction(async (tx) => {
  await tx.query("select set_config('request.uid', $1, true)", [uid ?? ""]);
  await tx.exec(`set local role ${uid ? "authenticated" : "anon"}`);
  return f(tx);
});
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
const session = (id) => ({ access_token: `${b64({})}.${b64({ sub: id, exp: Math.floor(Date.now() / 1000) + 3600 })}.x`, refresh_token: id, user: {} });
const lireCorps = async (req) => { const m = []; for await (const c of req) m.push(c); return Buffer.concat(m); };
async function ecrire(req, res, chemin) {
  const dire = (statut, corps) => res.writeHead(statut, { "content-type": "application/json" }).end(corps === undefined ? "" : JSON.stringify(corps));
  const corps = await lireCorps(req), porteur = req.headers.authorization?.split(".")[1], uid = porteur ? JSON.parse(Buffer.from(porteur, "base64url")).sub : null;
  if (chemin.startsWith("/auth/v1/")) {
    if (chemin.endsWith("/logout")) return dire(200, {});
    const { email, password, refresh_token } = JSON.parse(corps);
    if (refresh_token) return dire(200, session(refresh_token));
    const connu = comptes.get(email);
    if (chemin.endsWith("/token")) return connu?.motDePasse === password ? dire(200, session(connu.id)) : dire(400, { error_code: "invalid_credentials" });
    if (connu) return dire(422, { error_code: "user_already_exists" });
    const id = crypto.randomUUID();
    await db.query("insert into auth.users values ($1)", [id]);
    comptes.set(email, { id, motDePasse: password });
    return dire(200, session(id));
  }
  try {
    const photo = chemin.match(/^\/storage\/v1\/object\/photos\/(.+)$/)?.[1];
    if (photo) {
      await comme(uid, (tx) => tx.query("insert into storage.objects (bucket_id, name) values ('photos', $1)", [photo]));
      fichiers.set(photo, corps);
      return dire(200, {});
    }
    const f = nom(chemin.split("/").pop()), args = Object.entries(JSON.parse(corps));
    const appel = `public.${f}(${args.map(([k, v]) => `${nom(k)} => ${v === null ? "null" : texte(typeof v === "object" ? JSON.stringify(v) : String(v))}`)})`;
    const { rows: [{ table, vide }] } = await db.query("select proretset as table, prorettype = 'void'::regtype as vide from pg_proc where proname = $1 and pronamespace = 'public'::regnamespace", [f]);
    const { rows } = await comme(uid, (tx) => tx.query(table ? `select to_jsonb(t) l from ${appel} t` : vide ? `select ${appel}` : `select to_jsonb(${appel}) l`));
    return vide ? res.writeHead(204).end() : dire(200, table ? rows.map((r) => r.l) : rows[0].l);
  } catch (e) {
    if (e.code !== "P0001") console.error(chemin, e.message);
    return dire(400, { code: e.code, message: e.message });
  }
}

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/") return res.writeHead(200).end();
  if (req.method === "POST") return ecrire(req, res, url.pathname);
  const image = url.pathname.match(/\/object\/public\/photos\/(.+)$/)?.[1];
  if (image) return fichiers.has(image) ? res.writeHead(200).end(fichiers.get(image)) : res.writeHead(404).end();
  try {
    const sql = traduire(url.pathname, Object.fromEntries(url.searchParams));
    if (!sql) return res.writeHead(404).end();
    const { rows } = await comme(null, (tx) => tx.query(sql));
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(rows.map((r) => r.l)));
  } catch (e) {
    console.error(req.url, e.message);
    res.writeHead(400).end(e.message);
  }
}).listen(Number(process.env.PORT_BASE ?? 3199), "127.0.0.1", () => console.log("Base de test prête"));
