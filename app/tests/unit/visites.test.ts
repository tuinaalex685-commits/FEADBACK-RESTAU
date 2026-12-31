// @vitest-environment node
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { nouvelleBase, personnes, u } from "./postgres";

/** Étape 3 : comptes, visites, points, cadeaux. Les deux règles de points du produit sont testées en premier, sans détour. */
const [A, B] = [u(1), u(2)];
const [GERANT_A, GERANT_B, AWA, MOUSSA, ADMIN, NOUVEAU] = [u(11), u(12), u(13), u(14), u(15), u(16)];
const [C_AWA, C_MOUSSA] = [u(21), u(22)];
const [POULET_A, POULET_B] = [u(41), u(42)];
const CADEAU = u(51);

let db: PGlite;
const lire = personnes(() => db);
const sql = async <T = Record<string, unknown>>(q: string, p: unknown[] = []) => (await db.query<T>(q, p)).rows;

beforeAll(async () => {
  db = await nouvelleBase();
  await db.exec(`
    insert into auth.users select ('00000000-0000-4000-8000-0000000000' || n)::uuid from generate_series(11, 16) n;
    insert into administrateurs values ('${ADMIN}');
    insert into restaurants (id, slug, nom, ville, valide_le) values ('${A}', 'chez-a', 'Chez A', 'Ouagadougou', now()), ('${B}', 'chez-b', 'Chez B', 'bobo dioulasso', now());
    insert into abonnements (restaurant_id, essai_debut, essai_fin) values ('${A}', now(), now() + interval '1 month'), ('${B}', now(), now() + interval '1 month');
    insert into gerants values ('${A}', '${GERANT_A}'), ('${B}', '${GERANT_B}');
    insert into categories (id, restaurant_id, nom) values ('${u(31)}', '${A}', 'Grillades'), ('${u(32)}', '${B}', 'Grillades');
    insert into plats (id, restaurant_id, categorie_id, slug, nom, prix) values ('${POULET_A}', '${A}', '${u(31)}', 'poulet', 'Poulet braisé', 6500), ('${POULET_B}', '${B}', '${u(32)}', 'poulet', 'Poulet braisé', 4000);
    insert into clients (id, nom_public) values ('${C_AWA}', 'Awa K.'), ('${C_MOUSSA}', 'Moussa T.');
    insert into clients_prives (client_id, user_id) values ('${C_AWA}', '${AWA}'), ('${C_MOUSSA}', '${MOUSSA}');
    insert into recompenses (id, restaurant_id, nom, points) values ('${CADEAU}', '${A}', 'Jus offert', 10);
  `);
}, 60_000);
afterAll(() => db.close());
/** Chaque test repart de zéro visite. */
beforeEach(() => db.exec("set session_replication_role = replica; delete from relations; delete from points; delete from attributions; set session_replication_role = origin; delete from experiences; delete from moderations; delete from prive.services; update recompenses set fin_le = null, stock = null"));

type Ticket = { experience_id: string; numero: number; jeton: string };
const ticket = async (couverts = 2, gerant: string | null = GERANT_A, plat = POULET_A, cle: string | null = null) =>
  (await lire<Ticket>(gerant, "select * from creer_ticket('4', $1, $2, p_cle => $3)", [couverts, JSON.stringify([{ plat_id: plat, quantite: 1 }]), cle]))[0];
const confirmer = async (qui: string, jeton: string, cle: string | null = null) =>
  (await lire<{ points_gagnes: number; solde: number; valable_jusquau: Date }>(qui, "select * from confirmer_visite($1, $2)", [jeton, cle]))[0];
const avis = async (qui: string | null, jeton: string, note = 5, texte: string | null = null, plat = POULET_A) =>
  (await lire<{ avis_id: string; points_gagnes: number; cle: string | null }>(qui, "select * from envoyer_avis($1, $2, p_commentaire => $3)", [jeton, JSON.stringify([{ plat_id: plat, note }]), texte]))[0];
const solde = async (c: string, r = A) => (await sql<{ s: number }>("select prive.solde($1, $2) s", [r, c]))[0].s;
const ilYA = (id: string, delai: string) => db.query(`update experiences set servie_le = servie_le - interval '${delai}' where id = $1`, [id]);
const visite = async (qui: string, delai = "0 days", gerant = GERANT_A, plat = POULET_A) => {
  const t = await ticket(2, gerant, plat);
  await ilYA(t.experience_id, delai);
  return { t, ...(await confirmer(qui, t.jeton)) };
};

describe("les deux règles de points", () => {
  it("RÈGLE 1 : une visite confirmée donne les points même si le client ne publie aucun avis", async () => {
    const t = await ticket();
    expect(await confirmer(AWA, t.jeton)).toMatchObject({ points_gagnes: 10, solde: 10 });
    expect(await sql("select 1 from avis where client_id = $1", [C_AWA])).toEqual([]);
    expect(await solde(C_AWA)).toBe(10);
  });
  it("RÈGLE 2 : un avis négatif n'empêche jamais les points, et n'en change pas le nombre", async () => {
    const gains = [];
    for (const [i, note] of [1, 2, 5].entries()) {
      const t = await ticket(1);
      await ilYA(t.experience_id, `${i} days`);
      gains.push((await avis(AWA, t.jeton, note, note === 1 ? "Très déçu, plat froid" : null)).points_gagnes);
    }
    expect(gains).toEqual([10, 10, 10]);
  });
  it("l'avis après la confirmation n'ajoute ni ne retire de points", async () => {
    const t = await ticket();
    await confirmer(AWA, t.jeton);
    expect((await avis(AWA, t.jeton, 1, "Décevant")).points_gagnes).toBe(0);
    expect(await solde(C_AWA)).toBe(10);
    const [{ id }] = await sql<{ id: string }>("select id from avis where client_id = $1", [C_AWA]);
    await lire(AWA, "select supprimer_ma_publication('avis', $1)", [id]);
    expect(await solde(C_AWA)).toBe(10); // l'avis effacé, les points restent
  });
  it("une seule fois par jour et par restaurant, même avec deux tickets ; un autre restaurant compte à part", async () => {
    const [midi, soir] = [await ticket(), await ticket()];
    expect((await confirmer(AWA, midi.jeton)).points_gagnes).toBe(10);
    expect((await confirmer(AWA, midi.jeton)).points_gagnes).toBe(0);
    expect(await confirmer(AWA, soir.jeton)).toMatchObject({ points_gagnes: 0, solde: 10 });
    expect((await visite(AWA, "1 day")).points_gagnes).toBe(10);
    expect((await visite(AWA, "0 days", GERANT_B, POULET_B)).points_gagnes).toBe(10);
    expect([await solde(C_AWA, A), await solde(C_AWA, B)]).toEqual([20, 10]);
    // La base elle-même refuse le doublon, sans compter sur la fonction.
    await expect(db.query("insert into points (restaurant_id, client_id, points, motif, experience_id, jour) select restaurant_id, client_id, 10, 'visite', $1, jour from points where client_id = $2 and restaurant_id = $3 limit 1", [soir.experience_id, C_AWA, A])).rejects.toThrow(/points_une_fois_par_jour/);
  });
});

describe("à table", () => {
  it("jamais plus de personnes que de couverts, avec ou sans compte", async () => {
    const t = await ticket(2);
    await confirmer(AWA, t.jeton);
    await avis(null, t.jeton);
    await expect(confirmer(MOUSSA, t.jeton)).rejects.toThrow(/Toutes les personnes/);
    await expect(avis(null, t.jeton)).rejects.toThrow(/Toutes les personnes/);
    expect((await avis(AWA, t.jeton)).points_gagnes).toBe(0); // Awa a déjà sa place : son avis passe
  });
  it("un avis laissé sans compte se relie ensuite au compte, sans prendre une deuxième place", async () => {
    const t = await ticket(1);
    const { avis_id, cle } = await avis(null, t.jeton, 4, "Bien");
    expect(cle).toHaveLength(64);
    await expect(confirmer(MOUSSA, t.jeton, "f".repeat(64))).rejects.toThrow(/Toutes les personnes/); // une fausse clé ne prend pas l'avis d'un autre
    await db.query("update experiences set expire_le = now() where id = $1", [t.experience_id]); // le temps de créer son compte
    await expect(confirmer(MOUSSA, t.jeton)).rejects.toThrow(/expiré/);
    expect((await confirmer(AWA, t.jeton, cle)).points_gagnes).toBe(10);
    expect(await sql("select client_id, pseudo from avis where id = $1", [avis_id])).toEqual([{ client_id: C_AWA, pseudo: null }]);
    await expect(confirmer(MOUSSA, t.jeton, cle)).rejects.toThrow(/expiré/); // la clé ne sert qu'une fois
  });
  it("QR inconnu, annulé ou expiré : ni points, ni message", async () => {
    await expect(confirmer(AWA, "0".repeat(64))).rejects.toThrow(/plus valable/);
    const t = await ticket();
    await lire(GERANT_A, "select annuler_ticket($1)", [t.experience_id]);
    await expect(confirmer(AWA, t.jeton)).rejects.toThrow(/plus valable/);
    const v = await ticket();
    await db.query("update experiences set expire_le = now() where id = $1", [v.experience_id]);
    await expect(confirmer(AWA, v.jeton)).rejects.toThrow(/expiré/);
    await expect(lire(null, "select ecrire_au_restaurant($1, 'Attente', 'Une heure pour être servi')", [v.jeton])).rejects.toThrow(/expiré/);
  });
  it("sans compte, pas de points ; un visiteur ne peut pas appeler l'action", async () => {
    const t = await ticket();
    await expect(lire(null, "select * from confirmer_visite($1)", [t.jeton])).rejects.toThrow(/permission denied/);
    await expect(lire(NOUVEAU, "select * from confirmer_visite($1)", [t.jeton])).rejects.toThrow(/Connectez-vous à votre compte/);
  });
  it("le restaurant ne gagne pas de points et ne note pas chez lui", async () => {
    await lire(GERANT_A, "select ouvrir_mon_compte('Patron A')");
    const t = await ticket();
    await expect(confirmer(GERANT_A, t.jeton)).rejects.toThrow(/chez lui/);
    await expect(avis(GERANT_A, t.jeton)).rejects.toThrow(/chez lui/);
    expect((await visite(GERANT_A, "0 days", GERANT_B, POULET_B)).points_gagnes).toBe(10); // ailleurs, c'est un client comme un autre
  });
  it("le QR dit à chacun où il en est, et l'ouverture n'est comptée qu'une fois", async () => {
    const t = await ticket(1);
    const etat = async (qui: string | null) => (await lire<{ v: { statut: string; moi: Record<string, boolean> } }>(qui, "select lire_visite($1) v", [t.jeton]))[0].v;
    expect(await etat(null)).toMatchObject({ statut: "ouverte", moi: { compte: false, confirmee: false } });
    await confirmer(AWA, t.jeton);
    expect(await etat(AWA)).toMatchObject({ statut: "ouverte", moi: { compte: true, confirmee: true, avis: false } });
    expect(await etat(MOUSSA)).toMatchObject({ statut: "complete" });
    expect(await etat(GERANT_A)).toMatchObject({ moi: { maison: true } });
    expect(await sql("select count(*)::int n from evenements where type = 'scan' and experience_id = $1", [t.experience_id])).toEqual([{ n: 1 }]);
    expect(JSON.stringify(await etat(null))).not.toMatch(/depense|telephone|empreinte/);
  });
});

describe("points valables 6 mois après la dernière visite", () => {
  const vieillir = (mois: number) => db.query("update experience_clients set confirmee_le = confirmee_le - make_interval(months => $1) where client_id = $2", [mois, C_AWA]);
  it("une nouvelle visite garde tout le solde ; au-delà de 6 mois il tombe à zéro et ne revient pas", async () => {
    await visite(AWA, "150 days");
    await vieillir(5);
    expect(await solde(C_AWA)).toBe(10);
    expect((await visite(AWA, "100 days")).solde).toBe(20);
    await vieillir(7);
    expect(await solde(C_AWA)).toBe(0);
    await expect(lire(GERANT_A, "select attribuer_recompense($1, $2)", [C_AWA, CADEAU])).rejects.toThrow(/Il faut 10 points/);
    expect((await visite(AWA)).solde).toBe(10); // les anciens points ne réapparaissent pas
    expect(await lire(AWA, "select points from points where motif = 'expiration'")).toEqual([{ points: -20 }]);
  });
  it("le carnet du client montre ses restaurants, ses points et leur date limite, jamais ceux d'un autre", async () => {
    await visite(AWA);
    await visite(MOUSSA, "0 days", GERANT_B, POULET_B);
    const [ligne, ...reste] = await lire<{ slug: string; solde: number; visites: number; valable_jusquau: Date; contact_autorise: boolean }>(AWA, "select * from mes_restaurants()");
    expect(reste).toEqual([]);
    expect(ligne).toMatchObject({ slug: "chez-a", solde: 10, visites: 1, contact_autorise: false });
    expect((ligne.valable_jusquau.getTime() - Date.now()) / 86_400_000).toBeGreaterThan(178);
    await expect(lire(null, "select * from mes_restaurants()")).rejects.toThrow(/permission denied/);
  });
});

describe("cadeaux", () => {
  const donner = async (c = C_AWA) => (await lire<{ c: string }>(GERANT_A, "select attribuer_recompense($1, $2) c", [c, CADEAU]))[0].c;
  const utiliser = (code: string, qui: string | null = GERANT_A, cle: string | null = null) => lire(qui, "select * from utiliser_recompense($1, $2)", [code, cle]);
  it("un code sert une seule fois, dans le bon restaurant, et le client voit le sien", async () => {
    await visite(AWA);
    const code = await donner();
    expect(await lire(AWA, "select code from attributions")).toEqual([{ code }]);
    expect(await lire(MOUSSA, "select code from attributions")).toEqual([]);
    await expect(utiliser(code, GERANT_B)).rejects.toThrow(/n’existe pas dans votre restaurant/);
    await expect(utiliser(code, AWA)).rejects.toThrow(/compte du restaurant/);
    expect(await utiliser(` ${code.toLowerCase()} `)).toEqual([{ recompense: "Jus offert", client: "Awa K." }]);
    await expect(utiliser(code)).rejects.toThrow(/déjà été donné/);
  });
  it("quantité limitée et date de fin sont respectées", async () => {
    await visite(AWA); await visite(MOUSSA);
    await lire(GERANT_A, "update recompenses set stock = 1 where id = $1", [CADEAU]);
    const code = await donner();
    await expect(donner(C_MOUSSA)).rejects.toThrow(/Il ne reste plus/);
    expect(await solde(C_MOUSSA)).toBe(10); // rien n'est débité quand c'est refusé
    await lire(GERANT_A, "update recompenses set stock = null, fin_le = current_date - 1 where id = $1", [CADEAU]);
    await expect(donner(C_MOUSSA)).rejects.toThrow(/plus proposée/);
    await db.query("update attributions set expire_le = now() where code = $1", [code]);
    await expect(utiliser(code)).rejects.toThrow(/plus valable/);
  });
});

describe("la salle", () => {
  it("sa clé crée des tickets et valide des cadeaux, rien d'autre ; une nouvelle clé coupe l'ancienne", async () => {
    const [{ cle }] = await lire<{ cle: string }>(GERANT_A, "select ouvrir_service() cle");
    const t = await ticket(2, null, POULET_A, cle);
    expect(t.jeton).toHaveLength(64);
    await expect(ticket(2, null, POULET_B, cle)).rejects.toThrow(/pas partie de votre menu/);
    await confirmer(AWA, t.jeton);
    await expect(lire(null, "select annuler_ticket($1, $2)", [t.experience_id, cle])).rejects.toThrow(/déjà confirmé/);
    for (const q of ["select attribuer_recompense('" + C_AWA + "', '" + CADEAU + "')", "select consulter_telephone('" + C_AWA + "')", "select * from experiences", "select * from relations", "select ouvrir_service()"])
      await expect(lire(null, q), q).rejects.toThrow(/permission denied/);
    await lire(GERANT_A, "select ouvrir_service()");
    await expect(ticket(2, null, POULET_A, cle)).rejects.toThrow(/compte du restaurant/);
    await expect(ticket(2, null, POULET_A, null)).rejects.toThrow(/compte du restaurant/);
    await expect(lire(AWA, "select ouvrir_service()")).rejects.toThrow(/compte du restaurant/);
  });
  it("un programme qui s'emballe est arrêté", async () => {
    await db.query("insert into experiences (restaurant_id, numero, table_no, couverts) select $1, 100000 + i, '1', 1 from generate_series(1, 2000) i", [A]);
    await expect(ticket()).rejects.toThrow(/Trop de tickets/);
  });
});

describe("le compte du client", () => {
  it("s'ouvre une seule fois, avec un nom lisible", async () => {
    await expect(lire(null, "select ouvrir_mon_compte('Pirate')")).rejects.toThrow(/permission denied/);
    for (const nom of ["", " ", "A", "12345", "x".repeat(41)]) await expect(lire(NOUVEAU, "select ouvrir_mon_compte($1)", [nom]), nom).rejects.toThrow(/nom à afficher/);
    const ouvrir = () => lire<{ id: string }>(NOUVEAU, "select ouvrir_mon_compte('  Issa   O. ') id");
    const [{ id }] = await ouvrir();
    expect(await ouvrir()).toEqual([{ id }]);
    expect(await lire(NOUVEAU, "select nom_public from clients where id = $1", [id])).toEqual([{ nom_public: "Issa O." }]);
  });
  it("chacun change son nom et son numéro, jamais ceux d'un autre ; un numéro non vérifié n'en bloque aucun", async () => {
    expect(await lire(AWA, "update clients set nom_public = 'Awa Kaboré' where id = $1 returning id", [C_AWA])).toHaveLength(1);
    expect(await lire(AWA, "update clients set nom_public = 'Volé' where id = $1 returning id", [C_MOUSSA])).toEqual([]);
    await expect(lire(AWA, "update clients set exemple = true where id = $1", [C_AWA])).rejects.toThrow(/permission denied/);
    await expect(lire(AWA, "update clients_prives set telephone_verifie_le = now()")).rejects.toThrow(/permission denied/);
    await lire(AWA, "update clients_prives set telephone = '+22670000000'");
    expect(await lire(MOUSSA, "update clients_prives set telephone = '+22670000000' returning client_id")).toEqual([{ client_id: C_MOUSSA }]);
    await db.query("update clients_prives set telephone_verifie_le = now() where client_id = $1", [C_AWA]);
    await expect(db.query("update clients_prives set telephone_verifie_le = now() where client_id = $1", [C_MOUSSA])).rejects.toThrow(/telephone_verifie_unique/);
    await lire(AWA, "update clients_prives set telephone = '+22671000000'");
    expect(await sql("select telephone_verifie_le from clients_prives where client_id = $1", [C_AWA])).toEqual([{ telephone_verifie_le: null }]);
    await db.query("update clients set nom_public = 'Awa K.' where id = $1", [C_AWA]);
  });
  it("l'accord pour être contacté se donne et se retire restaurant par restaurant", async () => {
    const accord = (r: string, oui: boolean) => lire(AWA, "select autoriser_contact($1, $2)", [r, oui]);
    const numero = () => lire<{ t: string }>(GERANT_A, "select consulter_telephone($1) t", [C_AWA]);
    await expect(accord(A, true)).rejects.toThrow(/pas encore mangé/);
    await visite(AWA);
    await expect(numero()).rejects.toThrow(/pas autorisé/);
    await accord(A, true);
    expect(await numero()).toHaveLength(1);
    await accord(A, false);
    await expect(numero()).rejects.toThrow(/pas autorisé/);
  });
  it("« tout supprimer » efface la personne ; ses avis restent sans nom, le registre aussi", async () => {
    const [{ id }] = await lire<{ id: string }>(NOUVEAU, "select ouvrir_mon_compte('Issa O.') id");
    const t = await ticket();
    await avis(NOUVEAU, t.jeton, 4, "Bon repas");
    const autre = await ticket();
    const { avis_id } = await avis(AWA, autre.jeton, 5, "Super");
    await lire(NOUVEAU, "select aimer('avis', $1, true)", [avis_id]);
    await lire(NOUVEAU, "select supprimer_mon_compte()");
    for (const q of ["clients where id", "clients_prives where client_id", "points where client_id", "relations where client_id", "experience_clients where client_id", "coeurs where auteur", "evenements where client_id"])
      expect(await sql(`select 1 from ${q} = $1`, [id]), q).toEqual([]);
    expect(await sql("select 1 from auth.users where id = $1", [NOUVEAU])).toEqual([]);
    expect(await sql("select client_id, pseudo from avis where commentaire = 'Bon repas'")).toEqual([{ client_id: null, pseudo: null }]);
    expect(await sql("select nb_coeurs from avis where id = $1", [avis_id])).toEqual([{ nb_coeurs: 0 }]);
    expect((await sql("select 1 from evenements where type = 'visite' and experience_id = $1", [t.experience_id]))).toHaveLength(1);
    await expect(lire(GERANT_A, "select supprimer_mon_compte()")).rejects.toThrow(/gère un restaurant/);
  });
});

describe("cœurs, messages privés et signalements", () => {
  const publie = async (texte = "Très bon") => (await avis(AWA, (await ticket()).jeton, 5, texte)).avis_id;
  const coeur = (qui: string | null, id: string, oui = true) => lire<{ n: number }>(qui, "select aimer('avis', $1, $2) n", [id, oui]);
  it("un cœur par personne, jamais sur soi-même, et le total suit", async () => {
    const id = await publie();
    expect([(await coeur(MOUSSA, id))[0].n, (await coeur(MOUSSA, id))[0].n]).toEqual([1, 1]);
    expect(await lire(MOUSSA, "select cible_id from coeurs")).toEqual([{ cible_id: id }]);
    expect(await lire(AWA, "select cible_id from coeurs")).toEqual([]);
    expect((await coeur(MOUSSA, id, false))[0].n).toBe(0);
    expect((await coeur(MOUSSA, id, false))[0].n).toBe(0);
    await expect(coeur(AWA, id)).rejects.toThrow(/propre publication/);
    await expect(coeur(null, id)).rejects.toThrow(/permission denied/);
    await coeur(MOUSSA, id);
    await lire(AWA, "select supprimer_ma_publication('avis', $1)", [id]);
    expect(await sql("select 1 from coeurs")).toEqual([]);
  });
  it("personne ne supprime l'avis d'un autre", async () => {
    const id = await publie();
    await expect(lire(MOUSSA, "select supprimer_ma_publication('avis', $1)", [id])).rejects.toThrow(/introuvable/);
    await expect(lire(GERANT_A, "select supprimer_ma_publication('avis', $1)", [id])).rejects.toThrow(/Connectez-vous|introuvable/);
  });
  it("un message privé arrive au bon restaurant et à lui seul, sans compte aussi", async () => {
    const t = await ticket(1);
    await lire(null, "select ecrire_au_restaurant($1, 'Attente', 'Une heure pour être servi', '70 00 00 00')", [t.jeton]);
    expect(await lire(GERANT_A, "select sujet, contact from signalements_prives")).toEqual([{ sujet: "Attente", contact: "70 00 00 00" }]);
    for (const qui of [GERANT_B, AWA, ADMIN]) expect(await lire(qui, "select 1 from signalements_prives"), qui).toEqual([]);
    await expect(lire(null, "select ecrire_au_restaurant($1, 'Encore', 'Un deuxième message')", [t.jeton])).rejects.toThrow(/déjà envoyé/);
  });
  it("un membre signale un contenu une fois ; l'auteur ne conteste qu'un retrait", async () => {
    const id = await publie(), signaler = (qui: string) => lire(qui, "select signaler_a_tablepulse('avis', $1, 'Propos déplacés')", [id]);
    await signaler(MOUSSA);
    await expect(signaler(MOUSSA)).rejects.toThrow(/déjà signalé/);
    await expect(signaler(AWA)).rejects.toThrow(/introuvable/); // rien à contester
    await db.query("update avis set moderation = 'retire', retrait_motif = 'Propos déplacés' where id = $1", [id]);
    await signaler(AWA);
    expect(await lire(ADMIN, "select origine from moderations order by origine")).toEqual([{ origine: "auteur" }, { origine: "visiteur" }]);
    for (const qui of [MOUSSA, GERANT_A]) expect(await lire(qui, "select 1 from moderations")).toEqual([]);
  });
  it("le restaurant signale un avis une fois, il ne le retire jamais", async () => {
    const id = await publie();
    await lire(GERANT_A, "select signaler_avis($1, 'Faux avis')", [id]);
    await expect(lire(GERANT_A, "select signaler_avis($1, 'Faux avis')", [id])).rejects.toThrow(/déjà signalé/);
    expect(await lire(null, "select id from avis where id = $1", [id])).toHaveLength(1);
  });
});

describe("avant d'ouvrir l'écriture aux restaurants", () => {
  const mots = async () => (await sql<{ mot: string }>("select mot from prive.mots order by mot")).map((m) => m.mot);
  it("la ville vient de la liste officielle, quelle que soit la saisie", async () => {
    expect(await sql("select ville, ville_slug from restaurants where id = $1", [B])).toEqual([{ ville: "Bobo-Dioulasso", ville_slug: "bobo-dioulasso" }]);
    await lire(GERANT_B, "update restaurants set ville = 'BOBO DIOULASSO' where id = $1", [B]);
    expect(await sql("select ville from restaurants where id = $1", [B])).toEqual([{ ville: "Bobo-Dioulasso" }]);
    await expect(lire(GERANT_B, "update restaurants set ville = 'Meilleure ville du pays'")).rejects.toThrow(/pas encore ouverte/);
    await expect(lire(GERANT_B, "insert into villes (nom) values ('Pirate')")).rejects.toThrow(/permission denied/);
  });
  it("un texte démesuré est refusé partout où un restaurant écrit", async () => {
    const long = "x".repeat(300), h = [{ jour: 1, ferme: true, note: "x".repeat(2000) }];
    await expect(lire(GERANT_A, "update restaurants set quartier = $1", [long])).rejects.toThrow(/textes_courts/);
    await expect(lire(GERANT_A, "update restaurants set adresse = $1", [long])).rejects.toThrow(/textes_courts/);
    await expect(lire(GERANT_A, "update restaurants set horaires = $1", [JSON.stringify(h)])).rejects.toThrow(/horaires_courts/);
    await expect(lire(GERANT_A, "update restaurants set whatsapp = 'javascript:alert(1)'")).rejects.toThrow(/numeros/);
    await expect(lire(GERANT_A, "insert into plats (restaurant_id, categorie_id, slug, nom, prix) values ($1, $2, $3, 'Long', 1)", [A, u(31), "a".repeat(200)])).rejects.toThrow(/textes_courts/);
    const t = await ticket();
    await expect(lire(null, "select envoyer_avis($1, $2)", [t.jeton, JSON.stringify([{ plat_id: POULET_A, note: 5, criteres: { x: "y".repeat(900) } }])])).rejects.toThrow(/criteres_courts/);
  });
  it("le vocabulaire suit les menus visibles : un mot retiré disparaît, un mot encore servi reste", async () => {
    expect(await mots()).toEqual(["bobo", "braise", "chez", "dioulasso", "ouagadougou", "poulet"]);
    await lire(GERANT_A, "update plats set nom = 'Poulet zzorglub' where id = $1", [POULET_A]);
    expect(await mots()).toContain("zzorglub");
    await lire(GERANT_A, "update plats set nom = 'Poulet braisé' where id = $1", [POULET_A]);
    expect(await mots()).not.toContain("zzorglub");
    await lire(GERANT_B, "update plats set retire_le = now() where id = $1", [POULET_B]);
    expect(await mots()).toContain("braise"); // toujours au menu de A
    await db.query("update restaurants set valide_le = null where id = $1", [A]);
    expect(await mots()).toEqual(["bobo", "chez", "dioulasso"]);
    await db.query("update restaurants set valide_le = now() where id = $1", [A]);
    await lire(GERANT_B, "update plats set retire_le = null where id = $1", [POULET_B]);
    expect(await mots()).toEqual(["bobo", "braise", "chez", "dioulasso", "ouagadougou", "poulet"]);
    const avant = await mots();
    await db.query("select prive.refaire_vocabulaire()");
    expect(await mots()).toEqual(avant);
  });
  it("ce qui est en pause compte aussi : pas de remplissage sans fin", async () => {
    const ajout = (n: number) => `insert into recompenses (restaurant_id, nom, points, actif) select '${A}', 'Pause ' || i, 5, false from generate_series(1, ${n}) i`;
    await db.query(ajout(499));
    await expect(lire(GERANT_A, ajout(1))).rejects.toThrow(/Trop d’éléments/);
    await db.query("delete from recompenses where nom like 'Pause %'");
  });
});

describe("registres, administration et droits", () => {
  it("les étapes, le journal et les points ne se réécrivent pas, même depuis l'éditeur de la base", async () => {
    await visite(AWA);
    for (const t of ["evenements", "journal", "points"]) {
      await expect(db.query(`delete from ${t}`), t).rejects.toThrow(/ne se modifie pas/);
      await expect(db.query(`update ${t} set cree_le = now()`), t).rejects.toThrow(/ne se modifie pas/);
      await expect(lire(GERANT_A, `delete from ${t}`), t).rejects.toThrow(/permission denied/);
    }
  });
  it("un restaurant ne voit que ses étapes, TablePulse les voit toutes, un client aucune", async () => {
    await visite(AWA); await visite(AWA, "0 days", GERANT_B, POULET_B);
    const vus = async (qui: string) => (await lire<{ r: string }>(qui, "select distinct restaurant_id r from evenements where type = 'visite' order by 1")).map((x) => x.r);
    expect(await vus(GERANT_A)).toEqual([A]);
    expect(await vus(ADMIN)).toEqual([A, B]);
    expect(await vus(AWA)).toEqual([]);
    await expect(lire(null, "select 1 from evenements")).rejects.toThrow(/permission denied/);
  });
  it("seul TablePulse prolonge un essai, de 1 à 90 jours, à partir de la fin prévue", async () => {
    const fin = async () => (await sql<{ f: Date }>("select essai_fin f from abonnements where restaurant_id = $1", [A]))[0].f.getTime();
    await expect(lire(GERANT_A, "select prolonger_essai($1)", [A])).rejects.toThrow(/Réservé/);
    await expect(lire(ADMIN, "select prolonger_essai($1, 400)", [A])).rejects.toThrow(/1 à 90/);
    const avant = await fin();
    await lire(ADMIN, "select prolonger_essai($1, 30)", [A]);
    expect(Math.round((await fin() - avant) / 86_400_000)).toBe(30);
  });
  it("liste fermée : ce qu'un visiteur sans compte peut appeler, et rien d'autre", async () => {
    const appelables = async (role: string, schema: string) => (await sql<{ n: string }>(
      "select p.proname n from pg_proc p where p.pronamespace = $2::regnamespace and has_function_privilege($1, p.oid, 'execute') order by 1", [role, schema])).map((x) => x.n);
    expect(await appelables("anon", "public")).toEqual(["annuler_ticket", "creer_ticket", "ecrire_au_restaurant", "envoyer_avis", "lire_service", "lire_visite", "rechercher_repas", "rechercher_restaurants", "refaire_qr",
      "repas_a_tour_de_role", "restaurant_suivant", "restaurants_a_tour_de_role", "resumer_villes", "utiliser_recompense"]);
    const internes = ["est_admin", "horaires_valides", "mon_client", "mon_restaurant", "normaliser", "tracer_plat"];
    expect(await appelables("anon", "prive")).toEqual(internes);
    expect(await appelables("authenticated", "prive")).toEqual([...internes, "peut_deposer"].sort());
    expect(await sql("select relname from pg_class where relnamespace in ('public'::regnamespace, 'prive'::regnamespace) and relkind = 'r' and not relrowsecurity")).toEqual([]);
  });
});

describe("ce que lisent les écrans", () => {
  it("la salle voit son menu et ses tickets, jamais ceux d'un autre, et rien sans clé", async () => {
    const [{ cle }] = await lire<{ cle: string }>(GERANT_A, "select ouvrir_service() cle");
    const t = await ticket(2, null, POULET_A, cle);
    await ticket(2, GERANT_B, POULET_B);
    await confirmer(AWA, t.jeton);
    const [{ s }] = await lire<{ s: { nom: string; actif: boolean; menu: unknown; tickets: unknown[] } }>(null, "select lire_service($1) s", [cle]);
    expect(s).toMatchObject({ nom: "Chez A", actif: true, menu: [{ nom: "Grillades", plats: [{ id: POULET_A, nom: "Poulet braisé" }] }] });
    expect(s.tickets).toEqual([expect.objectContaining({ id: t.experience_id, table: "4", couverts: 2, reponses: 1, annule: false, plats: [{ nom: "Poulet braisé", quantite: 1 }] })]);
    expect(JSON.stringify(s)).not.toContain("Awa");
    await expect(lire(null, "select lire_service('fausse')")).rejects.toThrow(/Connectez-vous/);
    await expect(lire(AWA, "select lire_service()")).rejects.toThrow(/Connectez-vous/);
  });
  it("refaire un QR coupe l'ancien ; un autre restaurant ne le peut pas", async () => {
    const t = await ticket();
    await expect(lire(GERANT_B, "select refaire_qr($1)", [t.experience_id])).rejects.toThrow(/plus valable/);
    const [{ j }] = await lire<{ j: string }>(GERANT_A, "select refaire_qr($1) j", [t.experience_id]);
    await expect(confirmer(AWA, t.jeton)).rejects.toThrow(/plus valable/);
    expect((await confirmer(AWA, j)).points_gagnes).toBe(10);
  });
  it("le compte ne montre que ses propres points et avis", async () => {
    const t = await ticket(3);
    await avis(AWA, t.jeton, 4, "Très bon");
    await avis(MOUSSA, t.jeton, 1, "Trop salé");
    const [{ c }] = await lire<{ c: Record<string, unknown[]> }>(AWA, "select mon_compte() c");
    expect(c).toMatchObject({ nom: "Awa K.", restaurants: [{ nom: "Chez A", solde: 10, visites: 1, recompenses: [{ nom: "Jus offert", points: 10 }] }], mouvements: [{ points: 10, motif: "visite" }], avis: [{ commentaire: "Très bon", plats: ["Poulet braisé"], conteste: false }] });
    expect(JSON.stringify(c)).not.toMatch(/salé|Moussa/);
    expect((await lire<{ c: null }>(NOUVEAU, "select mon_compte() c"))[0].c).toBeNull();
    await expect(lire(null, "select mon_compte()")).rejects.toThrow(/permission denied/);
  });
  it("le nombre de places restantes suit les réponses ; le nom se change, pas n'importe comment", async () => {
    const t = await ticket(2);
    await avis(null, t.jeton);
    expect((await lire<{ v: unknown }>(null, "select lire_visite($1) v", [t.jeton]))[0].v).toMatchObject({ statut: "ouverte", places: 1 });
    await lire(AWA, "select changer_mon_nom('  Awa   Kaboré ')");
    expect(await sql("select nom_public from clients where id = $1", [C_AWA])).toEqual([{ nom_public: "Awa Kaboré" }]);
    await expect(lire(AWA, "select changer_mon_nom('7')")).rejects.toThrow(/nom à afficher/);
    await expect(lire(null, "select changer_mon_nom('Pirate')")).rejects.toThrow(/permission denied/);
    await sql("update clients set nom_public = 'Awa K.' where id = $1", [C_AWA]);
  });
  it("le fichier des accès de la salle rend un lien qui marche", async () => {
    const { readFileSync } = await import("node:fs");
    await sql("update restaurants set exemple = true where id = $1", [A]);
    const liens = await sql<{ nom: string; lien_de_la_salle: string }>(readFileSync("supabase/acces-salle.sql", "utf8"));
    expect(liens.map((l) => l.nom)).toEqual(["Chez A"]);
    expect((await lire<{ s: { nom: string } }>(null, "select lire_service($1) s", [liens[0].lien_de_la_salle.split("#")[1]]))[0].s.nom).toBe("Chez A");
    await sql("update restaurants set exemple = false where id = $1", [A]);
  });
});
