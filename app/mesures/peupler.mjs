// Une base au volume visé (réduit pour tenir sur ce poste) : sert à prouver que les lectures restent rapides.
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { fuzzystrmatch } from "@electric-sql/pglite/contrib/fuzzystrmatch";

export async function peupler({ restaurants = 5000, plats = 12, clients = 50_000, avis = 100_000, jusqua = "zzz" } = {}) {
  const db = new PGlite({ extensions: { pg_trgm, fuzzystrmatch } });
  await db.exec(`create role anon nologin; create role authenticated nologin; grant usage on schema public to anon, authenticated;
    create schema auth; grant usage on schema auth to anon, authenticated; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;`);
  const migrations = readdirSync("supabase/migrations").sort();
  for (const f of migrations.filter((x) => x < jusqua)) await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  const noms = "array['Poulet braisé','Riz gras','Tô sauce gombo','Alloco','Attiéké poisson','Brochettes','Foufou arachide','Yassa','Haricots','Bissap','Dégué','Pintade au dolo','Kédjénou','Ragoût','Capitaine frit']";
  await db.exec(`set session_replication_role = replica;
    insert into restaurants (id, slug, nom, ville, quartier, valide_le) select ('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid, 'resto-'||i, 'Restaurant '||i, (array['Ouagadougou','Bobo-Dioulasso','Koudougou','Banfora','Kaya'])[1+i%5], 'Quartier '||i%60, now() from generate_series(1,${restaurants}) i;
    insert into categories (id, restaurant_id, nom) select ('10000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid, ('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid, 'Plats' from generate_series(1,${restaurants}) i;
    insert into plats (id, restaurant_id, categorie_id, slug, nom, prix, photo) select ('20000000-0000-4000-8000-'||lpad((i*100+j)::text,12,'0'))::uuid, ('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid, ('10000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid, 'plat-'||j, (${noms})[1+(i*7+j)%15]||' '||j, 500+((i*j)%80)*100, case when j%4>0 then '/p.jpg' end from generate_series(1,${restaurants}) i, generate_series(1,${plats}) j;
    insert into clients (id, nom_public) select ('30000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid, 'Client '||i from generate_series(1,${clients}) i;
    insert into experiences (id, restaurant_id, numero, table_no, couverts, servie_le) select ('40000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid, ('00000000-0000-4000-8000-'||lpad((1+i%${restaurants})::text,12,'0'))::uuid, i, '4', 2, now()-i*interval '3 minutes' from generate_series(1,${avis}) i;
    insert into experience_plats select ('40000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid, ('20000000-0000-4000-8000-'||lpad(((1+i%${restaurants})*100+1+i%${plats})::text,12,'0'))::uuid, ('00000000-0000-4000-8000-'||lpad((1+i%${restaurants})::text,12,'0'))::uuid, 1 from generate_series(1,${avis}) i;
    insert into avis (id, restaurant_id, experience_id, client_id, note_globale, recommande, commentaire, cree_le) select ('50000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid, ('00000000-0000-4000-8000-'||lpad((1+i%${restaurants})::text,12,'0'))::uuid, ('40000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid, ('30000000-0000-4000-8000-'||lpad((1+i%${clients})::text,12,'0'))::uuid, 1+i%5, i%5>1, 'Un commentaire', now()-i*interval '3 minutes' from generate_series(1,${avis}) i;
    insert into avis_plats (avis_id, experience_id, plat_id, note) select ('50000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid, ('40000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid, ('20000000-0000-4000-8000-'||lpad(((1+i%${restaurants})*100+1+i%${plats})::text,12,'0'))::uuid, 1+i%5 from generate_series(1,${avis}) i;
    insert into reponses (avis_id, restaurant_id, texte) select id, restaurant_id, 'Merci' from avis where note_globale = 5;
    set session_replication_role = origin;`);
  for (const f of migrations.filter((x) => x >= jusqua && jusqua !== "zzz")) await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  await db.exec("analyze");
  return db;
}
export async function chrono(db, nom, sql, params = []) {
  await db.exec("set role anon");
  const t = []; let n = 0, poids = 0;
  for (let i = 0; i < 3; i++) { const d = performance.now(); const r = await db.query(sql, params); t.push(performance.now() - d); n = r.rows.length; poids = JSON.stringify(r.rows).length; }
  await db.exec("reset role");
  return { nom, ms: Math.round(t.sort((a, b) => a - b)[1]), lignes: n, ko: Math.round(poids / 1024) };
}
