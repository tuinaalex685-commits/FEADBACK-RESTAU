import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { fuzzystrmatch } from "@electric-sql/pglite/contrib/fuzzystrmatch";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

/** Un vrai PostgreSQL embarqué, avec ce que Supabase fournit et nos vraies migrations (jusqu'à `avant`, exclue). */
export async function nouvelleBase(avant = "~") {
  const db = new PGlite({ extensions: { pg_trgm, fuzzystrmatch } });
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    grant usage on schema public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
    create schema auth; grant usage on schema auth to anon, authenticated;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    create schema storage; grant usage on schema storage to anon, authenticated;
    create table storage.buckets (id text primary key, name text not null, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets, name text);
    alter table storage.objects enable row level security; grant select, insert on storage.objects to anon, authenticated;
  `);
  await migrer(db, (f) => f < avant);
  return db;
}

const dossier = join(process.cwd(), "supabase/migrations");
export async function migrer(db: PGlite, garder: (fichier: string) => boolean) {
  for (const f of readdirSync(dossier).sort().filter(garder)) await db.exec(readFileSync(join(dossier, f), "utf8"));
}

/** Exécute en tant que cette personne (null = visiteur sans compte), comme le ferait l'API de Supabase. */
export const personnes = (db: () => PGlite) => {
  const comme = <T,>(uid: string | null, f: (tx: Transaction) => Promise<T>) =>
    db().transaction(async (tx) => {
      await tx.query("select set_config('request.uid', $1, true)", [uid ?? ""]);
      await tx.exec(`set local role ${uid ? "authenticated" : "anon"}`);
      return f(tx);
    }) as Promise<T>;
  return <T = Record<string, unknown>>(uid: string | null, sql: string, p: unknown[] = []) => comme(uid, async (tx) => (await tx.query<T>(sql, p)).rows);
};

export const u = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
