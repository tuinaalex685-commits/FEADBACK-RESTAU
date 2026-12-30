// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { fuzzystrmatch } from "@electric-sql/pglite/contrib/fuzzystrmatch";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { normaliser } from "@/domain/recherche";
import { slugVille } from "@/domain/villes";

/**
 * Les vraies migrations, sur un vrai PostgreSQL embarqué. On agit comme un attaquant qui parle
 * directement à la base : aucun écran, aucun filtre d'interface entre lui et les données.
 */
const u = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const [A, B, CACHE] = [u(1), u(2), u(3)];
const [GERANT_A, GERANT_B, AWA, MOUSSA, ADMIN] = [u(11), u(12), u(13), u(14), u(15)];
const [C_AWA, C_MOUSSA] = [u(21), u(22)];
const [CAT_A, CAT_B] = [u(31), u(32)];
const [POULET_A, POULET_B, RIZ_A] = [u(41), u(42), u(43)];
const [CADEAU_A, CADEAU_B] = [u(51), u(52)];

let db: PGlite;

beforeAll(async () => {
  db = new PGlite({ extensions: { pg_trgm, fuzzystrmatch } });
  // Ce que Supabase fournit : les rôles, auth.users et auth.uid().
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    grant usage on schema public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
    create schema auth; grant usage on schema auth to anon, authenticated;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
  `);
  const dossier = join(process.cwd(), "supabase/migrations");
  for (const f of readdirSync(dossier).sort()) await db.exec(readFileSync(join(dossier, f), "utf8"));
  await db.exec(`
    insert into auth.users values ('${GERANT_A}'), ('${GERANT_B}'), ('${AWA}'), ('${MOUSSA}'), ('${ADMIN}');
    insert into administrateurs values ('${ADMIN}');
    insert into restaurants (id, slug, nom, ville, valide_le) values
      ('${A}', 'chez-a', 'Chez A', 'Ouagadougou', now()), ('${B}', 'chez-b', 'Chez B', 'Ouagadougou', now()), ('${CACHE}', 'cache', 'Pas encore validé', 'Ouagadougou', null);
    insert into abonnements (restaurant_id, essai_debut, essai_fin) values ('${A}', now(), now() + interval '1 month'), ('${B}', now(), now() + interval '1 month');
    insert into gerants values ('${A}', '${GERANT_A}'), ('${B}', '${GERANT_B}');
    insert into categories (id, restaurant_id, nom) values ('${CAT_A}', '${A}', 'Grillades'), ('${CAT_B}', '${B}', 'Grillades');
    insert into plats (id, restaurant_id, categorie_id, slug, nom, prix) values
      ('${POULET_A}', '${A}', '${CAT_A}', 'poulet-braise', 'Poulet braisé', 6500), ('${POULET_B}', '${B}', '${CAT_B}', 'poulet-braise', 'Poulet braisé', 4000),
      ('${RIZ_A}', '${A}', '${CAT_A}', 'riz', 'Riz gras', 2000);
    insert into clients (id, nom_public) values ('${C_AWA}', 'Awa K.'), ('${C_MOUSSA}', 'Moussa T.');
    insert into clients_prives (client_id, user_id, telephone) values ('${C_AWA}', '${AWA}', '+22600000001'), ('${C_MOUSSA}', '${MOUSSA}', '+22600000002');
    insert into recompenses (id, restaurant_id, nom, points) values ('${CADEAU_A}', '${A}', 'Jus offert', 10), ('${CADEAU_B}', '${B}', 'Jus offert', 10);
  `);
}, 60_000);
afterAll(() => db.close());

/** Exécute en tant que cette personne (null = visiteur sans compte), comme le ferait l'API de Supabase. */
const comme = <T,>(uid: string | null, f: (tx: Transaction) => Promise<T>) =>
  db.transaction(async (tx) => {
    await tx.query("select set_config('request.uid', $1, true)", [uid ?? ""]);
    await tx.exec(`set local role ${uid ? "authenticated" : "anon"}`);
    return f(tx);
  }) as Promise<T>;
const lire = <T = Record<string, unknown>>(uid: string | null, sql: string, p: unknown[] = []) => comme(uid, async (tx) => (await tx.query<T>(sql, p)).rows);
const ticket = async (gerant: string, plats: string[], couverts = 2) =>
  (await lire<{ experience_id: string; numero: number; jeton: string }>(gerant, "select * from creer_ticket('4', $1, $2)", [couverts, JSON.stringify(plats.map((plat_id) => ({ plat_id, quantite: 1 })))]))[0];
const avis = async (uid: string | null, jeton: string, plat: string, texte = "Très bon") =>
  (await lire<{ avis_id: string; points_gagnes: number }>(uid, "select * from envoyer_avis($1, $2, p_commentaire => $3)", [jeton, JSON.stringify([{ plat_id: plat, note: 5 }]), texte]))[0];
const solde = async (r: string, c: string) => (await db.query<{ s: number }>("select prive.solde($1, $2) s", [r, c])).rows[0].s;

describe("menu et prix", () => {
  it("le gérant change son prix, le visiteur le voit, le journal le garde", async () => {
    await lire(GERANT_A, "update plats set prix = 7000 where id = $1", [POULET_A]);
    expect(await lire(null, "select prix from plats where id = $1", [POULET_A])).toEqual([{ prix: 7000 }]);
    expect(await lire(GERANT_A, "select detail from journal where action = 'Prix modifié'")).toEqual([{ detail: "Poulet braisé : 6500 → 7000 FCFA" }]);
  });
  it("le gérant ajoute un repas à son menu, pas à celui du voisin", async () => {
    const ajout = "insert into plats (restaurant_id, categorie_id, slug, nom, prix) values ($1, $2, 'to', 'Tô', 1500) returning nom";
    expect(await lire(GERANT_A, ajout, [A, CAT_A])).toHaveLength(1);
    await expect(lire(GERANT_A, ajout, [B, CAT_B])).rejects.toThrow(/row-level security/);
    await expect(lire(GERANT_A, ajout, [A, CAT_B])).rejects.toThrow(/foreign key|duplicate/);
  });
  it("le gérant de A ne change ni un prix ni le profil de B", async () => {
    expect(await lire(GERANT_A, "update plats set prix = 1 where restaurant_id = $1 returning id", [B])).toEqual([]);
    expect(await lire(GERANT_A, "update restaurants set accroche = 'piraté' where id = $1 returning id", [B])).toEqual([]);
  });
  it("le gérant ne peut ni se valider, ni changer son adresse web, ni prolonger son abonnement", async () => {
    await expect(lire(GERANT_A, "update restaurants set slug = 'autre' where id = $1", [A])).rejects.toThrow(/permission denied/);
    await expect(lire(GERANT_A, "update restaurants set valide_le = now() where id = $1", [A])).rejects.toThrow(/permission denied/);
    await expect(lire(GERANT_A, "update abonnements set paye_jusquau = '2099-01-01'")).rejects.toThrow(/permission denied/);
  });
  it("la base refuse des horaires ou une photo qui casseraient les pages communes", async () => {
    const horaires = "update restaurants set horaires = $1 where id = '" + A + "' returning id";
    for (const h of [{}, [null], [{ jour: 9, ferme: true }], [{ jour: 1 }], [{ jour: 1, ouverture: 5, fermeture: null }], [{ jour: 1, ferme: "oui" }]])
      await expect(lire(GERANT_A, horaires, [JSON.stringify(h)])).rejects.toThrow(/horaires_valides/);
    expect(await lire(GERANT_A, horaires, [JSON.stringify([{ jour: 1, ouverture: "11:00", fermeture: "23:00" }, { jour: 2, ferme: true }])])).toHaveLength(1);
    await expect(lire(GERANT_A, "update restaurants set photo = 'https://pirate.test/a.jpg'")).rejects.toThrow(/photo_interne/);
    await expect(lire(GERANT_A, "update plats set photo = '//pirate.test/a.jpg'")).rejects.toThrow(/photo_interne/);
  });
  it("un visiteur et un client ne modifient rien", async () => {
    await expect(lire(null, "update plats set prix = 1")).rejects.toThrow(/permission denied/);
    expect(await lire(AWA, "update plats set prix = 1 returning id")).toEqual([]);
  });
});

describe("coordonnées des clients", () => {
  it("aucun numéro pour un visiteur, un gérant ou un administrateur", async () => {
    await expect(lire(null, "select * from clients_prives")).rejects.toThrow(/permission denied/);
    expect(await lire(GERANT_A, "select * from clients_prives")).toEqual([]);
    expect(await lire(ADMIN, "select * from clients_prives")).toEqual([]);
    expect(await lire(AWA, "select telephone from clients_prives")).toEqual([{ telephone: "+22600000001" }]);
  });
  it("le numéro s'ouvre seulement avec une vraie visite ET l'accord du client, et laisse une trace", async () => {
    const demander = (g: string) => lire<{ t: string }>(g, "select consulter_telephone($1) t", [C_AWA]);
    await expect(demander(GERANT_A)).rejects.toThrow(/pas autorisé/);
    const t = await ticket(GERANT_A, [POULET_A]);
    await avis(AWA, t.jeton, POULET_A);
    await expect(demander(GERANT_A)).rejects.toThrow(/pas autorisé/);
    await db.query("update relations set contact_autorise_le = now() where restaurant_id = $1 and client_id = $2", [A, C_AWA]);
    expect(await demander(GERANT_A)).toEqual([{ t: "+22600000001" }]);
    await expect(demander(GERANT_B)).rejects.toThrow(/pas autorisé/);
    expect(await lire(GERANT_A, "select detail from journal where action = 'Numéro consulté'")).toEqual([{ detail: "Awa K." }]);
  });
});

describe("QR et avis", () => {
  it("le QR retrouve seul le restaurant et les plats ; la base ne garde pas le secret", async () => {
    const t = await ticket(GERANT_A, [POULET_A, RIZ_A]);
    const [{ v }] = await lire<{ v: { statut: string; restaurant: { slug: string }; plats: unknown[] } }>(null, "select lire_visite($1) v", [t.jeton]);
    expect(v.statut).toBe("ouverte");
    expect(v.restaurant.slug).toBe("chez-a");
    expect(v.plats).toHaveLength(2);
    expect(t.jeton).toHaveLength(64);
    const { rows } = await db.query<{ e: string }>("select encode(jeton_empreinte, 'hex') e from experiences where id = $1", [t.experience_id]);
    expect(rows[0].e).not.toBe(t.jeton);
  });
  it("un faux QR, un QR expiré ou un plat non servi sont refusés", async () => {
    await expect(avis(AWA, "0".repeat(64), POULET_A)).rejects.toThrow(/plus valable/);
    const t = await ticket(GERANT_A, [POULET_A]);
    await expect(avis(null, t.jeton, RIZ_A)).rejects.toThrow(/foreign key/);
    await expect(avis(null, t.jeton, POULET_B)).rejects.toThrow(/foreign key/);
    await db.query("update experiences set expire_le = now() - interval '1 minute' where id = $1", [t.experience_id]);
    await expect(avis(AWA, t.jeton, POULET_A)).rejects.toThrow(/expiré/);
  });
  it("un avis par personne, et jamais plus d'avis que de couverts", async () => {
    const t = await ticket(GERANT_A, [POULET_A], 2);
    await avis(MOUSSA, t.jeton, POULET_A);
    await expect(avis(MOUSSA, t.jeton, POULET_A)).rejects.toThrow(/déjà donné/);
    expect((await avis(null, t.jeton, POULET_A)).points_gagnes).toBe(0); // sans compte : pas de points
    await expect(avis(null, t.jeton, POULET_A)).rejects.toThrow(/Toutes les personnes/);
  });
  it("personne ne publie un avis sans QR, ni n'écrit un avis à la main", async () => {
    await expect(lire(AWA, "insert into avis (restaurant_id, experience_id) values ($1, $1)", [A])).rejects.toThrow(/permission denied/);
    await expect(lire(GERANT_A, "update avis set commentaire = 'Parfait'")).rejects.toThrow(/permission denied/);
    await expect(lire(GERANT_A, "delete from avis")).rejects.toThrow(/permission denied/);
  });
  it("le même avis apparaît dans le fil commun et dans le bon profil seulement", async () => {
    const t = await ticket(GERANT_B, [POULET_B]);
    const { avis_id } = await avis(AWA, t.jeton, POULET_B, "Avis chez B");
    const q = "select id from avis where id = $1 and restaurant_id = any($2)";
    expect(await lire(null, q, [avis_id, [A, B]])).toHaveLength(1);
    expect(await lire(null, q, [avis_id, [B]])).toHaveLength(1);
    expect(await lire(null, q, [avis_id, [A]])).toHaveLength(0);
    await expect(lire(GERANT_A, "select repondre($1, 'Merci')", [avis_id])).rejects.toThrow(/introuvable/);
  });
  it("le gérant ne vend pas un plat du voisin", async () => {
    await expect(ticket(GERANT_A, [POULET_B])).rejects.toThrow(/pas partie de votre menu/);
    await expect(ticket(AWA, [POULET_A])).rejects.toThrow(/compte du restaurant/);
  });
});

describe("fidélité", () => {
  it("un seul compte, un solde par restaurant ; les points de A ne paient rien chez B", async () => {
    const [avantA, avantB] = [await solde(A, C_MOUSSA), await solde(B, C_MOUSSA)];
    const t = await ticket(GERANT_A, [POULET_A]);
    expect((await avis(MOUSSA, t.jeton, POULET_A)).points_gagnes).toBe(10);
    expect(await solde(A, C_MOUSSA)).toBe(avantA + 10);
    expect(await solde(B, C_MOUSSA)).toBe(avantB);
    await expect(lire(GERANT_B, "select attribuer_recompense($1, $2)", [C_MOUSSA, CADEAU_B])).rejects.toThrow(/pas cliente/);
    await expect(lire(GERANT_A, "select attribuer_recompense($1, $2)", [C_MOUSSA, CADEAU_B])).rejects.toThrow(/plus proposée/);
  });
  it("les points ne se dépensent pas deux fois et personne ne s'en donne", async () => {
    for (let s = await solde(A, C_MOUSSA); s >= 10; s -= 10) await lire(GERANT_A, "select attribuer_recompense($1, $2)", [C_MOUSSA, CADEAU_A]);
    await expect(lire(GERANT_A, "select attribuer_recompense($1, $2)", [C_MOUSSA, CADEAU_A])).rejects.toThrow(/Il faut 10 points/);
    await expect(lire(MOUSSA, "insert into points (restaurant_id, client_id, points, motif) values ($1, $2, 500, 'ajustement')", [A, C_MOUSSA])).rejects.toThrow(/permission denied/);
  });
  it("chacun ne voit que ses points", async () => {
    const vus = await lire<{ client_id: string }>(AWA, "select distinct client_id from points");
    expect(vus).toEqual([{ client_id: C_AWA }]);
    const chezB = await lire<{ restaurant_id: string }>(GERANT_B, "select distinct restaurant_id from points");
    expect(chezB).toEqual([{ restaurant_id: B }]);
  });
});

describe("restaurants, abonnement et cloisonnement général", () => {
  it("un restaurant non validé est invisible du public", async () => {
    expect(await lire(null, "select slug from restaurants order by slug")).toEqual([{ slug: "chez-a" }, { slug: "chez-b" }]);
    expect(await lire(ADMIN, "select id from restaurants")).toHaveLength(3);
  });
  it("tickets, journal, clients et signalements de B restent fermés au gérant de A", async () => {
    for (const t of ["experiences", "experience_plats", "experience_clients", "relations", "journal", "points", "attributions", "signalements_prives", "abonnements"])
      expect(await lire(GERANT_A, `select 1 from ${t} where restaurant_id = $1`, [B]), t).toEqual([]);
  });
  it("un visiteur n'ouvre aucune table privée", async () => {
    for (const t of ["experiences", "relations", "journal", "points", "attributions", "signalements_prives", "abonnements", "gerants", "administrateurs", "moderations", "coeurs", "prive.compteurs"])
      await expect(lire(null, `select 1 from ${t}`), t).rejects.toThrow(/permission denied/);
  });
  it("toutes les tables ont leur verrou, y compris les prochaines", async () => {
    const { rows } = await db.query("select relname from pg_class where relnamespace in ('public'::regnamespace, 'prive'::regnamespace) and relkind = 'r' and not relrowsecurity");
    expect(rows).toEqual([]);
  });
  it("l'essai dure un mois, une seule fois, et seul TablePulse l'active", async () => {
    await expect(lire(GERANT_A, "select activer_essai($1)", [CACHE])).rejects.toThrow(/Réservé/);
    await lire(ADMIN, "select activer_essai($1)", [CACHE]);
    expect(await lire(ADMIN, "select statut_restaurant($1) s", [CACHE])).toEqual([{ s: "essai" }]);
    await expect(lire(ADMIN, "select activer_essai($1)", [CACHE])).rejects.toThrow(/déjà eu/);
  });
  it("abonnement expiré : plus de nouveau ticket, mais l'historique public reste", async () => {
    const avant = await lire(null, "select id from avis where restaurant_id = $1", [B]);
    await db.query("update abonnements set essai_debut = now() - interval '2 months', essai_fin = now() - interval '1 month' where restaurant_id = $1", [B]);
    await expect(ticket(GERANT_B, [POULET_B])).rejects.toThrow(/abonnement/);
    expect(avant.length).toBeGreaterThan(0);
    expect(await lire(null, "select id from avis where restaurant_id = $1", [B])).toHaveLength(avant.length);
  });
});

/** Ce que les totaux affichés doivent valoir, recompté depuis les avis eux-mêmes. */
const ecarts = async () => (await db.query(`
  select 'plat' quoi, p.nom, p.nb_notes a, p.nb_aimes b, t.n, t.bons from plats p cross join lateral (
    select count(x.note)::int n, (count(*) filter (where x.note >= 4))::int bons from avis_plats x join avis v on v.id = x.avis_id where x.plat_id = p.id and v.moderation = 'publie') t
    where (p.nb_notes, p.nb_aimes) is distinct from (t.n, t.bons)
  union all select 'resto', r.nom, r.nb_avis, r.nb_oui + 1000 * r.nb_recommandations, t.n, t.o + 1000 * t.q from restaurants r cross join lateral (
    select count(commentaire)::int n, (count(*) filter (where recommande))::int o, count(recommande)::int q from avis where restaurant_id = r.id and moderation = 'publie') t
    where (r.nb_avis, r.nb_oui, r.nb_recommandations) is distinct from (t.n, t.o, t.q)`)).rows;

describe("tenir la charge : totaux, recherche et limites", () => {
  const compteurs = async () => (await db.query<{ nb_notes: number; nb_aimes: number }>("select nb_notes, nb_aimes from plats where id = $1", [RIZ_A])).rows[0];
  beforeAll(() => db.query("update abonnements set essai_debut = now(), essai_fin = now() + interval '1 month'"));

  it("les totaux suivent un avis publié, retiré, remis puis effacé, sans jamais dériver", async () => {
    expect(await ecarts()).toEqual([]);
    const depart = await compteurs();
    const t = await ticket(GERANT_A, [RIZ_A, POULET_A], 5);
    const notes = JSON.stringify([{ plat_id: RIZ_A, note: 5 }, { plat_id: POULET_A, note: 2 }]);
    const [{ avis_id }] = await lire<{ avis_id: string }>(null, "select * from envoyer_avis($1, $2, p_recommande => true, p_commentaire => 'Bien')", [t.jeton, notes]);
    expect(await compteurs()).toEqual({ nb_notes: depart.nb_notes + 1, nb_aimes: depart.nb_aimes + 1 });
    for (const m of ["retire", "en_attente", "publie"]) { await db.query("update avis set moderation = $2 where id = $1", [avis_id, m]); expect(await ecarts(), m).toEqual([]); }
    await db.query("update avis_plats set note = 1 where avis_id = $1 and plat_id = $2", [avis_id, RIZ_A]);
    expect(await ecarts()).toEqual([]);
    await db.query("delete from avis_plats where avis_id = $1 and plat_id = $2", [avis_id, POULET_A]);
    expect(await ecarts()).toEqual([]);
    await db.query("delete from avis where id = $1", [avis_id]);
    expect(await compteurs()).toEqual(depart);
    expect(await ecarts()).toEqual([]);
  });
  it("un avis retiré ne compte plus dans « aimé par », et le gérant ne touche pas aux totaux", async () => {
    await expect(lire(GERANT_A, "update plats set nb_aimes = 999 where id = $1", [RIZ_A])).rejects.toThrow(/permission denied/);
    await expect(lire(GERANT_A, "update restaurants set nb_avis = 999 where id = $1", [A])).rejects.toThrow(/permission denied/);
    await expect(lire(null, "select prive.recompter()")).rejects.toThrow(/permission denied/);
  });
  it("le site et la base écrivent les mots, et l'adresse des villes, exactement de la même façon", async () => {
    for (const t of ["Tô à l'arachide", "Bœuf ŒUF", "Bobo-Dioulasso", " Pô ", "Zoom-kom / jus n°2", "Tẽn-kodogo ũ ĩ Ɛ", "Cafe\u0301", "ÀÉÎÕÜ çñ", "", "…"]) {
      const [{ mots }] = (await db.query<{ mots: string }>("select prive.normaliser($1) mots", [t])).rows;
      expect(mots, t).toBe(normaliser(t));
    }
    await db.query("update restaurants set ville = 'Fada N''Gourma' where id = $1", [B]);
    const [{ ville_slug }] = (await db.query<{ ville_slug: string }>("select ville_slug from restaurants where id = $1", [B])).rows;
    await db.query("update restaurants set ville = 'Ouagadougou' where id = $1", [B]);
    expect(ville_slug).toBe(slugVille("Fada N'Gourma"));
  });
  it("la recherche ignore accents et ordre, pardonne une faute, et trouve par ville", async () => {
    const noms = async (q: string, ville: string | null = null) => (await lire<{ nom: string }>(null, "select nom from rechercher_repas($1, $2)", [q, ville])).map((x) => x.nom);
    expect(await noms("braise POULET")).toEqual(["Poulet braisé", "Poulet braisé"]);
    expect(await noms("poluet")).toHaveLength(2);
    expect(await noms("poulte")).toHaveLength(2);
    expect(await noms("tô")).toEqual(["Tô"]);
    expect(await noms("xylophone")).toEqual([]);
    expect(await noms("riz", "ouagadougou")).toEqual(["Riz gras"]);
    expect(await noms("riz", "bobo-dioulasso")).toEqual([]);
    expect(await noms("%")).toHaveLength((await noms("")).length); // un caractère spécial n'est pas une commande
  });
  it("la recherche ne montre ni restaurant non validé, ni plat retiré du menu", async () => {
    await db.query("update restaurants set valide_le = null where id = $1", [B]);
    await db.query("update plats set retire_le = now() where id = $1", [RIZ_A]);
    const vus = await lire<{ restaurant_id: string; nom: string }>(null, "select restaurant_id, nom from rechercher_repas('', null, 'prix')");
    expect(new Set(vus.map((v) => v.restaurant_id))).toEqual(new Set([A]));
    expect(vus.map((v) => v.nom)).not.toContain("Riz gras");
    expect((await lire<{ id: string }>(null, "select id from rechercher_restaurants('chez')")).map((r) => r.id)).toEqual([A]);
    expect(await lire(null, "select slug, repas from resumer_villes()")).toEqual([{ slug: "ouagadougou", repas: 2 }]);
    await db.query("update restaurants set valide_le = now() where id = $1", [B]);
    await db.query("update plats set retire_le = null where id = $1", [RIZ_A]);
  });
  it("un restaurant renommé se retrouve sous son nouveau nom, ses plats aussi", async () => {
    await db.query("update restaurants set nom = 'Maquis Étoile', ville = 'Bobo-Dioulasso' where id = $1", [B]);
    expect(await lire(null, "select id from rechercher_restaurants('etoile')")).toEqual([{ id: B }]);
    expect(await lire(null, "select restaurant_id from rechercher_repas('etoile')")).toEqual([{ restaurant_id: B }]);
    expect(await lire(null, "select restaurant_id from rechercher_repas('', 'bobo-dioulasso')")).toEqual([{ restaurant_id: B }]);
  });
  it("chaque restaurant passe à l'accueil à son tour, sans doublon", async () => {
    const tour = async (t: number, n: number) => (await lire<{ id: string }>(null, "select id from restaurants_a_tour_de_role($1, $2)", [t, n])).map((r) => r.id);
    const n = (await tour(0, 24)).length;
    expect(new Set((await Promise.all(Array.from({ length: n }, (_, t) => tour(t, 1)))).flat()).size).toBe(n);
    for (const t of [0, 1, 2, 495_000]) expect(new Set(await tour(t, 24)).size).toBe(n);
    expect((await tour(0, 24))[0]).not.toBe((await tour(1, 24))[0]);
  });
  it("le guide ne propose que des plats servis, dans la ville et le budget, et chaque restaurant y passe", async () => {
    const guide = (t: number, n: number, ville: string | null, budget: number | null) =>
      lire<{ restaurant_id: string; prix: number; disponible: boolean; retire_le: string | null }>(null, "select restaurant_id, prix, disponible, retire_le from repas_a_tour_de_role($1, $2, $3, $4)", [t, n, ville, budget]);
    await db.query("update plats set disponible = false where id = $1", [RIZ_A]);
    const petit = await guide(0, 24, null, 4000);
    expect(petit.length).toBeGreaterThan(0);
    for (const p of petit) expect([p.prix <= 4000, p.disponible, p.retire_le]).toEqual([true, true, null]);
    const tous = await guide(0, 24, null, null), chez = new Set(tous.map((p) => p.restaurant_id));
    expect(tous.some((p) => p.prix > 4000)).toBe(true);
    expect(new Set((await Promise.all(Array.from({ length: chez.size }, (_, t) => guide(t, 1, null, null)))).flat().map((p) => p.restaurant_id)).size).toBe(chez.size);
    expect(await guide(0, 6, "nulle-part", null)).toEqual([]);
    await db.query("update plats set disponible = true where id = $1", [RIZ_A]);
  });
  it("les noms des clients ne s'aspirent pas : seuls ceux qui signent un contenu public sont lisibles", async () => {
    const discret = u(29);
    await db.query("insert into clients (id, nom_public) values ($1, 'Client discret')", [discret]);
    expect(await lire(null, "select id from clients where id = $1", [discret])).toEqual([]);
    expect(await lire(GERANT_A, "select id from clients where id = $1", [discret])).toEqual([]);
    expect(await lire(null, "select id from clients where id = $1", [C_AWA])).toHaveLength(1);
    await db.query("insert into relations (restaurant_id, client_id) values ($1, $2)", [A, discret]);
    expect(await lire(GERANT_A, "select id from clients where id = $1", [discret])).toHaveLength(1);
    expect(await lire(GERANT_B, "select id from clients where id = $1", [discret])).toEqual([]);
  });
  it("un menu ne dépasse pas 300 repas, et une réponse reste bornée", async () => {
    await db.query("insert into plats (restaurant_id, categorie_id, slug, nom, prix) select $1, $2, 'serie-' || i, 'Série ' || i, 500 from generate_series(1, 299) i", [B, CAT_B]);
    await expect(lire(GERANT_B, "insert into plats (restaurant_id, categorie_id, slug, nom, prix) values ($1, $2, 'trop', 'Trop', 500)", [B, CAT_B])).rejects.toThrow(/limite de 300/);
    expect(await lire(null, "select id from rechercher_repas(p_limite => 100000)")).toHaveLength(241);
  });
  it("les récompenses retirées ne comptent pas dans la limite", async () => {
    await db.query("insert into recompenses (restaurant_id, nom, points, actif) select $1, 'Ancienne ' || i, 5, false from generate_series(1, 60) i", [A]);
    await db.query("insert into recompenses (restaurant_id, nom, points) select $1, 'Cadeau ' || i, 5 from generate_series(1, 49) i", [A]);
    await expect(lire(GERANT_A, "insert into recompenses (restaurant_id, nom, points) values ($1, 'Trop', 5)", [A])).rejects.toThrow(/limite de 50/);
    await expect(lire(GERANT_A, "update recompenses set actif = true where nom = 'Ancienne 1'")).rejects.toThrow(/limite de 50/);
    await db.query("delete from recompenses where nom like 'Ancienne %' or nom like 'Cadeau %'");
  });
  describe("avec 40 restaurants de plus", () => {
    const ids = Array.from({ length: 40 }, (_, i) => u(500 + i));
    beforeAll(async () => {
      for (const [i, id] of ids.entries()) {
        await db.query("insert into restaurants (id, slug, nom, ville, valide_le) values ($1, $2, $3, 'Pô', now())", [id, `maison-${i}`, i < 2 ? "Chez Tanti" : `Maison ${String(i).padStart(2, "0")}`]);
        await db.query("insert into categories (id, restaurant_id, nom) values ($1, $2, 'Plats')", [u(600 + i), id]);
        await db.query("insert into plats (restaurant_id, categorie_id, slug, nom, prix, photo) values ($1, $2, 'plat', 'Ragoût', $3, $4)", [id, u(600 + i), 9000 - i * 100, i % 2 ? null : "/photo.jpg"]);
      }
    });
    afterAll(() => db.query("delete from restaurants where id = any($1)", [ids]));
    const colonne = async <T,>(sql: string, p: unknown[] = []) => (await lire<{ x: T }>(null, sql, p)).map((l) => l.x);

    it("chacun passe dans les places vraiment visibles : vitrine, accueil et guide", async () => {
      const vus = new Set<string>(), vitrine = new Set<string>(), guide = new Set<string>();
      for (let t = 0; t < 44; t++) {
        const groupe = await colonne<string>("select id x from restaurants_a_tour_de_role($1, 6, 4)", [t]);
        groupe.forEach((x) => vus.add(x)); groupe.slice(0, 4).forEach((x) => vitrine.add(x));
        (await colonne<string>("select restaurant_id x from repas_a_tour_de_role($1, 6, 'po')", [t])).forEach((x) => guide.add(x));
      }
      const tous = await colonne<string>("select id x from restaurants");
      expect([vus.size, vitrine.size]).toEqual([tous.length, tous.length]);
      expect(ids.filter((id, i) => i % 2 === 0 && !guide.has(id))).toEqual([]); // les plats en photo passent d'abord
    });
    it("« Voir d'autres » ajoute à la fin, sans mélanger ce qui est déjà lu", async () => {
      const page = (n: number) => colonne<string>("select id x from restaurants_a_tour_de_role(20817, $1, 24, 'po')", [n]);
      expect((await page(40)).slice(0, 24)).toEqual(await page(24));
      expect(new Set(await page(48)).size).toBe(40);
    });
    it("les moins chers d'abord, photo ou pas", async () => {
      for (const q of ["", "ragout"]) {
        const prix = await colonne<number>("select prix x from rechercher_repas($1, 'po', 'prix', 100)", [q]);
        expect(prix).toEqual([...prix].sort((a, b) => a - b));
        expect(prix).toHaveLength(40);
      }
    });
    it("« la table suivante » fait le tour de tous, même de deux restaurants au même nom", async () => {
      const total = (await colonne("select id x from restaurants")).length, vus = new Set<string>();
      let id = ids[0];
      for (let i = 0; i < total; i++) { [id] = await colonne<string>("select id x from restaurant_suivant($1)", [id]); vus.add(id); }
      expect(vus.size).toBe(total);
      expect(id).toBe(ids[0]);
    });
    it("le nom exact passe avant ceux qui le contiennent, puis avant la ville", async () => {
      await db.query("update restaurants set nom = 'Zone Pô' where id = $1", [ids[39]]);
      expect((await colonne<string>("select id x from rechercher_restaurants('po', null, 8)"))[0]).toBe(ids[39]);
      expect((await colonne<string>("select id x from rechercher_restaurants('maison 30', null, 8)"))[0]).toBe(ids[30]);
    });
    it("une petite ville se retrouve même hors des plus grandes", async () => {
      expect(await lire(null, "select slug, restaurants from resumer_villes(p_ville => 'po')")).toEqual([{ slug: "po", restaurants: 40 }]);
      expect(await lire(null, "select slug from resumer_villes(p_ville => 'nulle-part')")).toEqual([]);
    });
    it("une faute enregistrée puis corrigée par un gérant ne bloque pas la correction", async () => {
      await db.query("update plats set nom = 'Ragotu' where restaurant_id = $1", [ids[3]]);
      await db.query("update plats set nom = 'Ragoût' where restaurant_id = $1", [ids[3]]);
      expect(await colonne("select id x from rechercher_repas('ragotu', null, 'nom', 100)")).toHaveLength(40);
    });
  });
  it("effacer un restaurant entier ne casse rien", async () => {
    await db.query("delete from restaurants where id = $1", [B]);
    expect(await ecarts()).toEqual([]);
  });
});
