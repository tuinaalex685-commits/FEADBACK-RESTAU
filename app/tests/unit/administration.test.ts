import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { nouvelleBase, personnes, u } from "./postgres";

let db: PGlite;
const q = personnes(() => db);
const AWA = u(1), BOB = u(2), CLIENT = u(3), CHEF = u(9);
const un = async <T,>(uid: string | null, appel: string, p: unknown[] = []) => (await q<{ x: T }>(uid, `select ${appel} x`, p))[0].x;
type Resto = { id: string; nom: string; statut: string; visible: boolean; note: string; paye: number; fin: string | null; journal: { action: string }[] };
const fiche = (id: string) => un<Resto>(CHEF, "admin_restaurant($1)", [id]);
const jours = (iso: string | null) => Math.round((Date.parse(iso!) - Date.now()) / 86_400_000);
const HIER = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
let awa = "", bob = "", riz = "";

beforeAll(async () => {
  db = await nouvelleBase();
  await db.exec(`insert into auth.users (id) values ('${AWA}'), ('${BOB}'), ('${CLIENT}'), ('${CHEF}'); insert into administrateurs values ('${CHEF}');
    insert into restaurants (slug, nom, ville, exemple, valide_le) values ('modele', 'Modèle', 'Ouagadougou', true, now());`);
  await un(AWA, "creer_restaurant('Chez Awa', 'Ouagadougou', 'Dassasgho', '70 11 22 33')");
  await un(BOB, "creer_restaurant('Bob Grill', 'Bobo-Dioulasso', '', '76000000')");
  awa = (await un<{ id: string }>(AWA, "mon_espace()")).id;
  bob = (await un<{ id: string }>(BOB, "mon_espace()")).id;
  const [cat] = await un<{ id: string }[]>(AWA, "mon_menu()");
  riz = await un<string>(AWA, "enregistrer_plat(null, $1, 'Riz gras', '', 1500, null)", [cat.id]);
}, 60_000);

const APPELS = ["admin_tableau()", "admin_restaurants()", `admin_restaurant('${u(5)}')`, "admin_signalements()", "admin_argent()", `noter_restaurant('${u(5)}', 'x')`, `suspendre_restaurant('${u(5)}', true, 'motif')`,
  `enregistrer_paiement('${u(5)}', '${u(5)}', 1000, 1, 'especes', current_date)`, `annuler_paiement('${u(5)}')`, `enregistrer_depense('${u(5)}', 'Essence', 'autre', 1000, current_date)`, `annuler_depense('${u(5)}')`, `trancher_signalement('avis', '${u(5)}', true)`];

describe("réservé à TablePulse", () => {
  it.each(APPELS)("%s est refusé à un gérant, un client et un visiteur", async (appel) => {
    await expect(un(AWA, appel)).rejects.toThrow(/Réservé à TablePulse/);
    await expect(un(CLIENT, appel)).rejects.toThrow(/Réservé à TablePulse/);
    await expect(un(null, appel)).rejects.toThrow(/permission/);
  });
  it("l'argent et les notes ne se lisent pas directement, même par un gérant", async () => {
    for (const t of ["paiements", "depenses", "prive.notes_commerciales"]) for (const qui of [AWA, CHEF]) await expect(q(qui, `select * from ${t}`)).rejects.toThrow(/permission/);
    expect(await un(AWA, "mon_administration()")).toBeNull();
    expect(await un(CHEF, "mon_administration()")).toEqual({ a_activer: 2, signalements: 0 });
  });
});

describe("restaurants", () => {
  it("liste les vrais restaurants, par état, par ville et par nom", async () => {
    type L = { total: number; par_statut: Record<string, number>; liste: { nom: string; plats: number }[] };
    expect(await un<L>(CHEF, "admin_restaurants()")).toMatchObject({ total: 2, par_statut: { en_attente: 2 } });
    expect((await un<L>(CHEF, "admin_restaurants('dassas')")).liste).toMatchObject([{ nom: "Chez Awa", plats: 1 }]);
    expect((await un<L>(CHEF, "admin_restaurants('', null, 'bobo-dioulasso')")).liste.map((x) => x.nom)).toEqual(["Bob Grill"]);
    expect((await un<L>(CHEF, "admin_restaurants('%')")).total).toBe(await un(CHEF, "(admin_restaurants('')->>'total')::int"));
    expect((await un<L>(CHEF, "admin_restaurants('', 'actif')")).liste).toEqual([]);
  });
  it("suspendre retire la page et bloque les tickets ; rétablir rend tout", async () => {
    await un(CHEF, "activer_essai($1)", [awa]);
    await expect(un(CHEF, "suspendre_restaurant($1, true, '')", [awa])).rejects.toThrow(/pourquoi/);
    await un(CHEF, "suspendre_restaurant($1, true, 'Faux restaurant')", [awa]);
    expect(await q(null, "select 1 from restaurants where id = $1", [awa])).toEqual([]);
    const f = await fiche(awa);
    expect(f).toMatchObject({ statut: "suspendu", visible: false });
    expect(f.journal.slice(0, 2).map((j) => j.action)).toEqual(["Restaurant suspendu", "Essai activé"]);
    await expect(un(CHEF, "enregistrer_paiement($1, $2, 1000, 1, 'especes', $3)", [u(50), awa, HIER])).rejects.toThrow(/Rétablissez/);
    await un(CHEF, "suspendre_restaurant($1, false)", [awa]);
    expect(await fiche(awa)).toMatchObject({ statut: "essai", visible: true });
    // Jamais activé : le rétablir ne l'ouvre pas pour autant.
    await un(CHEF, "suspendre_restaurant($1, true, 'Doublon')", [bob]);
    await un(CHEF, "suspendre_restaurant($1, false)", [bob]);
    expect(await fiche(bob)).toMatchObject({ statut: "en_attente", visible: false });
  });
  it("garde une note que le restaurant ne voit pas", async () => {
    await un(CHEF, "noter_restaurant($1, 'Rappeler lundi')", [awa]);
    expect((await fiche(awa)).note).toBe("Rappeler lundi");
    expect(JSON.stringify([await un(AWA, "mon_espace()"), await q(AWA, "select * from abonnements"), await q(AWA, "select * from journal")])).not.toContain("Rappeler");
  });
});

describe("argent", () => {
  const payer = (id: string, resto: string, montant = 15000, mois = 1, date = HIER) => un<string>(CHEF, "enregistrer_paiement($1, $2, $3, $4, 'orange_money', $5)", [id, resto, montant, mois, date]);
  type A = { mois: { recu: number; depense: number }[]; recu_total: number; depense_total: number; abonnes: number; paiements: { annule: boolean }[] };
  it("un paiement s'ajoute après l'essai en cours, une seule fois même envoyé deux fois", async () => {
    await payer(u(60), awa); await payer(u(60), awa);
    const f = await fiche(awa);
    expect(f).toMatchObject({ statut: "actif", paye: 15000 });
    expect(jours(f.fin)).toBeGreaterThanOrEqual(58);
    expect(jours(f.fin)).toBeLessThanOrEqual(62);
  });
  it("annuler rend la date d'avant, en commençant par le plus récent", async () => {
    const avant = (await fiche(awa)).fin;
    await payer(u(61), awa, 40000, 3);
    await expect(un(CHEF, "annuler_paiement($1)", [u(60)])).rejects.toThrow(/plus récent/);
    await un(CHEF, "annuler_paiement($1)", [u(61)]);
    await expect(un(CHEF, "annuler_paiement($1)", [u(61)])).rejects.toThrow(/déjà annulé/);
    expect(await fiche(awa)).toMatchObject({ fin: avant, paye: 15000 });
  });
  it("payer ouvre un restaurant jamais activé ; annuler le remet en attente", async () => {
    await payer(u(62), bob);
    expect(await fiche(bob)).toMatchObject({ statut: "actif", visible: true });
    await un(CHEF, "annuler_paiement($1)", [u(62)]);
    expect(await fiche(bob)).toMatchObject({ statut: "en_attente", visible: false, paye: 0 });
  });
  it("refuse les saisies impossibles", async () => {
    await expect(payer(u(63), awa, 0)).rejects.toThrow(/montant/);
    await expect(payer(u(63), awa, 1000, 0)).rejects.toThrow(/mois/);
    await expect(payer(u(63), awa, 1000, 1, "2999-01-01")).rejects.toThrow(/date/);
    await expect(un(CHEF, "enregistrer_depense($1, ' ', 'autre', 1000, $2)", [u(70), HIER])).rejects.toThrow(/dépense/);
  });
  it("les totaux ne comptent pas ce qui est annulé", async () => {
    for (const id of [u(71), u(71), u(72)]) await un(CHEF, "enregistrer_depense($1, 'Affiches', 'communication', 4000, $2)", [id, HIER]);
    await un(CHEF, "annuler_depense($1)", [u(72)]);
    const a = await un<A>(CHEF, "admin_argent()");
    expect(a).toMatchObject({ recu_total: 15000, depense_total: 4000, abonnes: 1 });
    expect(a.mois).toHaveLength(12);
    expect([a.mois.reduce((t, m) => t + m.recu, 0), a.mois.reduce((t, m) => t + m.depense, 0)]).toEqual([15000, 4000]);
    expect(a.paiements.filter((p) => p.annule)).toHaveLength(2);
  });
});

describe("activité et signalements", () => {
  type T = { mesures: Record<string, { n: number; avant: number }>; courbe: { ticket: number; avis: number; client: number }[]; parcours: Record<string, number>; villes: { nom: string; tickets: number }[]; statuts: Record<string, number>; choix_villes: unknown[] };
  let avis = "";
  it("compte ce qui s'est passé, par période et par ville", async () => {
    await un(CLIENT, "ouvrir_mon_compte('Clarisse')");
    const [t] = await q<{ jeton: string }>(AWA, "select * from creer_ticket('4', 2, $1)", [JSON.stringify([{ plat_id: riz, quantite: 1 }])]);
    await q(null, "select lire_visite($1)", [t.jeton]);
    await q(CLIENT, "select * from envoyer_avis($1, $2, p_commentaire => 'Trop salé')", [t.jeton, JSON.stringify([{ plat_id: riz, note: 2 }])]);
    avis = (await q<{ id: string }>(null, "select id from avis where commentaire = 'Trop salé'"))[0].id;
    for (const j of [7, 30, 90]) {
      const x = await un<T>(CHEF, "admin_tableau($1)", [j]);
      expect(x.mesures).toMatchObject({ ticket: { n: 1, avant: 0 }, avis: { n: 1 }, client: { n: 1 }, restaurant: { n: 2 } });
      expect(x.courbe).toHaveLength(j === 90 ? 13 : j);
      expect(x.courbe.at(-1)).toMatchObject({ ticket: 1, avis: 1, client: 1 });
    }
    const tout = await un<T>(CHEF, "admin_tableau()");
    expect(tout.parcours).toEqual({ inscrits: 2, menu: 1, ouverts: 1, ticket: 1, abonnes: 1 });
    expect(tout.villes).toMatchObject([{ nom: "Bobo-Dioulasso", tickets: 0 }, { nom: "Ouagadougou", tickets: 1 }]);
    const bobo = await un<T>(CHEF, "admin_tableau(30, 'bobo-dioulasso')");
    expect(bobo.mesures).toMatchObject({ client: { n: 0 }, restaurant: { n: 1 } });
    expect(bobo.mesures.ticket).toBeUndefined();
    expect(bobo.choix_villes).toHaveLength(2);
  });
  it("un avis signalé se retire avec un motif, son auteur conteste, TablePulse le remet", async () => {
    type S = { id: string; motifs: { origine: string }[]; contenu: { moderation: string } }[];
    await un(AWA, "signaler_avis($1, 'Mensonge')", [avis]);
    expect(await un<S>(CHEF, "admin_signalements()")).toMatchObject([{ id: avis, motifs: [{ origine: "restaurant" }], contenu: { texte: "Trop salé", nom: "Clarisse", moderation: "publie" } }]);
    await expect(un(CHEF, "trancher_signalement('avis', $1, false, '')", [avis])).rejects.toThrow(/raison/);
    await un(CHEF, "trancher_signalement('avis', $1, false, 'Insulte')", [avis]);
    expect(await q(null, "select 1 from avis where id = $1", [avis])).toEqual([]);
    await expect(un(CHEF, "trancher_signalement('avis', $1, true)", [avis])).rejects.toThrow(/déjà réglé/);
    await un(CLIENT, "signaler_a_tablepulse('avis', $1, 'Je dis la vérité')", [avis]);
    expect(await un(CHEF, "mon_administration()")).toMatchObject({ signalements: 1 });
    await un(CHEF, "trancher_signalement('avis', $1, true)", [avis]);
    expect(await q(null, "select retrait_motif from avis where id = $1", [avis])).toEqual([{ retrait_motif: null }]);
    expect(await un<S>(CHEF, "admin_signalements()")).toEqual([]);
  });
});
