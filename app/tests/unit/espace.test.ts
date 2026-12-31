import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { nouvelleBase, personnes, u } from "./postgres";

let db: PGlite;
const q = personnes(() => db);
const AWA = u(1), BOB = u(2), CLIENT = u(3), CHEF = u(9);
const un = async <T,>(uid: string | null, appel: string, p: unknown[] = []) => (await q<{ x: T }>(uid, `select ${appel} x`, p))[0].x;
type Menu = { id: string; nom: string; plats: { id: string; nom: string; prix: number; disponible: boolean; photo: string | null }[] }[];
type Espace = { id: string; slug: string; visible: boolean; statut: string; plats: number; a_repondre: number; messages: number };
const plat = (uid: string, cat: string, nom: string, prix = 1500, id: string | null = null, photo: string | null = null) => un<string>(uid, "enregistrer_plat($1, $2, $3, '', $4, $5)", [id, cat, nom, prix, photo]);

beforeAll(async () => {
  db = await nouvelleBase();
  await db.exec(`insert into auth.users (id) values ('${AWA}'), ('${BOB}'), ('${CLIENT}'), ('${CHEF}'); insert into administrateurs values ('${CHEF}');`);
  await un(AWA, "creer_restaurant('Chez Awa', 'Ouagadougou', 'Dassasgho', '70 11 22 33')");
  await un(BOB, "creer_restaurant('Chez Awa', 'Bobo-Dioulasso', '', '+22676000000')");
  await un(CLIENT, "ouvrir_mon_compte('Clarisse')");
}, 60_000);

describe("créer son restaurant", () => {
  it("naît invisible, avec sa propre adresse, un seul par compte", async () => {
    const a = await un<Espace>(AWA, "mon_espace()"), b = await un<Espace>(BOB, "mon_espace()");
    expect([a.slug, b.slug]).toEqual(["chez-awa", "chez-awa-2"]);
    expect(a).toMatchObject({ visible: false, statut: "en_attente" });
    expect(await q(null, "select 1 from restaurants")).toHaveLength(0);
    expect(await un(CLIENT, "mon_espace()")).toBeNull();
    await expect(un(AWA, "creer_restaurant('Autre', 'Ouagadougou', '', '70112233')")).rejects.toThrow(/déjà un restaurant/);
    await expect(un(CLIENT, "creer_restaurant('Autre', 'Atlantide', '', '70112233')")).rejects.toThrow(/pas encore ouverte/);
    await expect(un(CLIENT, "creer_restaurant('Autre', 'Ouagadougou', '', '123')")).rejects.toThrow(/numéro/);
    expect((await un<{ telephone: string }>(AWA, "ma_fiche()")).telephone).toBe("+22670112233");
  });
  it("TablePulse seul le valide ; il devient visible avec un mois d'essai", async () => {
    const { id } = await un<Espace>(AWA, "mon_espace()");
    await expect(un(AWA, "activer_essai($1)", [id])).rejects.toThrow(/Réservé/);
    await expect(un(AWA, "restaurants_a_valider()")).rejects.toThrow(/Réservé/);
    expect(await un<unknown[]>(CHEF, "restaurants_a_valider()")).toHaveLength(2);
    await un(CHEF, "activer_essai($1)", [id]);
    expect(await un<Espace>(AWA, "mon_espace()")).toMatchObject({ visible: true, statut: "essai" });
  });
});

describe("menu", () => {
  it("ajoute, corrige, met en pause et retire, sans toucher au menu d'un autre", async () => {
    const [plats, boissons] = await un<Menu>(AWA, "mon_menu()");
    const riz = await plat(AWA, plats.id, "Riz gras"), bis = await plat(AWA, plats.id, "Riz gras"), avis = await plat(AWA, plats.id, "Avis");
    expect((await q<{ slug: string }>(AWA, "select slug from plats where id = any($1) order by slug", [[riz, bis, avis]])).map((x) => x.slug)).toEqual(["avis-plat", "riz-gras", "riz-gras-2"]);
    await plat(AWA, boissons.id, "Riz au gras", 2000, riz);
    await un(AWA, "servir_plat($1, false)", [riz]);
    await un(AWA, "retirer_plat($1)", [bis]);
    const menu = await un<Menu>(AWA, "mon_menu()");
    expect(menu[1].plats).toMatchObject([{ nom: "Riz au gras", prix: 2000, disponible: false }]);
    expect(menu[0].plats.map((p) => p.nom)).toEqual(["Avis"]);
    await expect(plat(BOB, plats.id, "Vol")).rejects.toThrow(/votre menu/);
    const [siens] = await un<Menu>(BOB, "mon_menu()");
    await expect(plat(BOB, siens.id, "Vol", 1, riz)).rejects.toThrow(/plus au menu/);
    await expect(un(BOB, "retirer_plat($1)", [riz])).rejects.toThrow(/plus au menu/);
    await expect(plat(AWA, plats.id, "Cher", 2_000_000)).rejects.toThrow(/prix/);
    await expect(un(CLIENT, "mon_menu()")).rejects.toThrow(/compte du restaurant/);
    await expect(un(null, "mon_menu()")).rejects.toThrow(/permission/);
  });
  it("range les catégories et n'efface jamais un plat avec elles", async () => {
    const id = await un<string>(AWA, "enregistrer_categorie(null, 'Desserts')");
    await un(AWA, "monter_categorie($1)", [id]);
    expect((await un<Menu>(AWA, "mon_menu()")).map((c) => c.nom)).toEqual(["Plats", "Desserts", "Boissons"]);
    await expect(un(AWA, "enregistrer_categorie(null, 'desserts')")).rejects.toThrow(/déjà cette/);
    const [plats] = await un<Menu>(AWA, "mon_menu()");
    await expect(un(AWA, "supprimer_categorie($1)", [plats.id])).rejects.toThrow(/Déplacez/);
    await expect(un(BOB, "supprimer_categorie($1)", [id])).rejects.toThrow(/introuvable/);
    await un(AWA, "supprimer_categorie($1)", [id]);
    expect(await un<Menu>(AWA, "mon_menu()")).toHaveLength(2);
  });
  it("une photo vient du dossier du restaurant, et de nulle part ailleurs", async () => {
    const { id } = await un<Espace>(AWA, "mon_espace()"), autre = (await un<Espace>(BOB, "mon_espace()")).id;
    const [cat] = await un<Menu>(AWA, "mon_menu()");
    const depot = (uid: string | null, nom: string) => q(uid, "insert into storage.objects (bucket_id, name) values ('photos', $1)", [nom]);
    await depot(AWA, `${id}/${u(50)}.jpg`);
    for (const [uid, nom] of [[AWA, `${autre}/${u(51)}.jpg`], [AWA, `${id}/x.svg`], [AWA, `${id}/../${autre}/${u(51)}.jpg`], [CLIENT, `${id}/${u(51)}.jpg`], [null, `${id}/${u(51)}.jpg`]] as const) await expect(depot(uid, nom), nom).rejects.toThrow();
    await plat(AWA, cat.id, "Poulet", 3000, null, `/photos/${id}/${u(50)}.jpg`);
    await expect(plat(AWA, cat.id, "Poulet", 3000, null, `/photos/${autre}/${u(50)}.jpg`)).rejects.toThrow(/photo/);
    await expect(un(AWA, "changer_photo('https://ailleurs.example/a.jpg')")).rejects.toThrow(/photo/);
  });
});

describe("servir ses clients", () => {
  it("un repas servi donne un avis à lire, un message, puis un cadeau remis une seule fois", async () => {
    const [cat] = await un<Menu>(AWA, "mon_menu()"), p = cat.plats[0].id;
    const [t] = await q<{ jeton: string }>(AWA, "select * from creer_ticket('4', 2, $1)", [JSON.stringify([{ plat_id: p, quantite: 1 }])]);
    await q(CLIENT, "select * from envoyer_avis($1, $2, p_service => 5, p_commentaire => 'Très bon')", [t.jeton, JSON.stringify([{ plat_id: p, note: 5 }])]);
    await q(CLIENT, "select ecrire_au_restaurant($1, 'Attente', 'Trop long ce soir')", [t.jeton]);
    expect(await un<Espace>(AWA, "mon_espace()")).toMatchObject({ a_repondre: 1, messages: 1 });
    expect(await un<Espace>(BOB, "mon_espace()")).toMatchObject({ a_repondre: 0, messages: 0 });
    expect(await un(AWA, "mon_tableau()")).toMatchObject({ tickets: 1, scannes: 0, avis: 1, clients: 1, service: { bons: 1, nombre: 1 }, plats: [{ nombre: 1, bons: 1, decus: 0 }] });

    const [a] = await un<{ id: string; nom: string }[]>(AWA, "mes_avis(true)");
    expect(a.nom).toBe("Clarisse");
    await expect(un(BOB, "repondre($1, 'Merci')", [a.id])).rejects.toThrow(/introuvable/);
    await un(AWA, "repondre($1, 'Merci !')", [a.id]);
    expect(await un(AWA, "mes_avis(true)")).toEqual([]);

    const [m] = await un<{ id: string }[]>(AWA, "mes_messages()");
    await expect(un(BOB, "suivre_message($1, 'traite')", [m.id])).rejects.toThrow(/introuvable/);
    await un(AWA, "suivre_message($1, 'traite', 'Équipe prévenue')", [m.id]);
    expect(await un(AWA, "mes_messages()")).toMatchObject([{ statut: "traite", suivi: [{ texte: "Équipe prévenue" }] }]);

    const [c] = await un<{ id: string; solde: number; visites: number }[]>(AWA, "mes_clients('clar')");
    expect(c).toMatchObject({ solde: 10, visites: 1 });
    expect(await un(BOB, "mes_clients()")).toEqual([]);
    const jus = await un<string>(AWA, "enregistrer_recompense(null, 'Un jus offert', '', 10, null, null, true)");
    await expect(un(BOB, "enregistrer_recompense($1, 'Vol', '', 0, null, null, true)", [jus])).rejects.toThrow(/introuvable/);
    const code = await un<string>(AWA, "attribuer_recompense($1, $2)", [c.id, jus]);
    expect(await q(AWA, "select * from utiliser_recompense($1)", [code])).toEqual([{ recompense: "Un jus offert", client: "Clarisse" }]);
    await expect(q(AWA, "select * from utiliser_recompense($1)", [code])).rejects.toThrow(/déjà été donné/);
    expect(await un(AWA, "mes_cadeaux()")).toMatchObject({ proposes: [{ donnes: 1 }], donnes: [{ client: "Clarisse", code }] });
  });
  it("la fiche refuse des valeurs qui casseraient la page publique", async () => {
    const fiche = (h: unknown, points = 10) => un(AWA, "enregistrer_fiche('Bonne table', '', 'ouagadougou', 'Dassasgho', 'Rue 1', 12.3, -1.5, '70112233', '', $1, $2)", [JSON.stringify(h), points]);
    await fiche([{ jour: 1, ouverture: "10:00", fermeture: "23:00" }, { jour: 0, ferme: true }]);
    expect(await un(AWA, "ma_fiche()")).toMatchObject({ ville: "Ouagadougou", whatsapp: null, telephone: "+22670112233" });
    await expect(fiche([{ jour: 1, ouverture: "", fermeture: "23:00" }])).rejects.toThrow(/horaires/);
    await expect(fiche([], 0)).rejects.toThrow(/points/);
  });
});
