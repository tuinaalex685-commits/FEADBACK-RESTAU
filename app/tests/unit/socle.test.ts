import { CODE_EQUIPE } from "@/demo/code";
import { beforeEach, describe, expect, it } from "vitest";
import { etatInitial } from "@/demo/generer";
import { GENS } from "@/demo/gens";
import { peut, peutGererRole } from "@/domain/droits";
import { chercher } from "@/domain/recherche";
import { commentaires, moments } from "@/features/site/lecture";
import { ilYa } from "@/features/site/format";
import { installation } from "@/installation";
import * as actions from "@/magasin/actions";
import { decoderJeton, encoderJeton, estExpire } from "@/magasin/jeton";
import { lireEtat, reinitialiser } from "@/magasin/magasin";

beforeEach(() => reinitialiser());
const noms = (q: string) => chercher(installation.plats, q).map((p) => p.id);

describe("recherche de repas", () => {
  it("ignore accents, majuscules et petites fautes", () => {
    expect(noms("POLUET")[0]).toBe("poulet-braise");
    expect(noms("to")).toContain("to-de-mais");
    expect(noms("arachid")).toContain("riz-sauce-arachide");
    expect(noms("pizza")).toEqual([]);
  });
});

describe("contenu", () => {
  it("est identique d'un chargement à l'autre", () => {
    const d = "2026-12-28T18:00:00.000Z";
    expect(etatInitial(installation, d)).toEqual(etatInitial(installation, d));
  });
  it("Story Time ne montre que des photos de personnes, une fois chacune", () => {
    const m = moments(lireEtat());
    expect(m).toHaveLength(GENS.filter((g) => !g.enAttente).length);
    expect(new Set(m.map((x) => x.story.photos[0])).size).toBe(m.length);
    expect(m.every((x) => x.story.photos[0].startsWith("/demo/gens/"))).toBe(true);
  });
  it("chaque commentaire porte un plat servi à sa table", () => {
    const e = lireEtat();
    for (const c of commentaires(e)) {
      const servis = e.experiences.find((x) => x.id === c.avis.experienceId)!.lignes.map((l) => l.platId);
      expect(c.plats.every((p) => servis.includes(p.plat.id))).toBe(true);
    }
  });
  it("écrit les dates correctement", () => {
    expect(ilYa("2026-12-20T18:00:00Z", "2026-12-28T18:00:00Z")).toBe("il y a 1\u00a0semaine");
    expect(ilYa("2026-12-13T18:00:00Z", "2026-12-28T18:00:00Z")).toBe("il y a 2\u00a0semaines");
  });
});

/** Un serveur crée un ticket pour deux personnes ; renvoie le jeton du QR. */
async function ticket(couverts = 2) {
  await actions.connecterMembre(lireEtat().membres.find((m) => m.role === "serveur")!.id, CODE_EQUIPE);
  const r = await actions.creerVisite({ table: "7", couverts, lignes: [{ platId: "poulet-braise", quantite: 1 }, { platId: "bissap", quantite: 2 }], depense: null });
  if (!r.ok) throw new Error(r.erreur);
  const e = lireEtat();
  return encoderJeton(e.experiences.find((x) => x.id === r.valeur)!, e.plats, e.membres.map((m) => m.id));
}
const avis = (x: object = {}) => ({ notesPlats: [{ platId: "poulet-braise", note: 5 as const, criteres: {}, commentaire: null }], service: null, accueil: null, globale: null, recommande: null, commentaire: "Très bon", pseudo: "Awa", photos: [], ...x });

describe("ticket et avis", () => {
  it("le QR transporte la visite et expire après cinq heures", async () => {
    const j = await ticket();
    const e = lireEtat();
    const x = decoderJeton(j, e.plats, e.membres.map((m) => m.id))!;
    expect(x).toMatchObject({ table: "7", couverts: 2 });
    expect(estExpire(x, new Date(Date.parse(x.servieLe) + 4.9 * 3_600_000).toISOString())).toBe(false);
    expect(estExpire(x, new Date(Date.parse(x.servieLe) + 5.1 * 3_600_000).toISOString())).toBe(true);
    expect(decoderJeton("<script>", e.plats, [])).toBeNull();
  });
  it("un avis par convive, sans compte, et seulement sur les plats servis", async () => {
    const j = await ticket(1);
    expect((await actions.envoyerAvis(j, avis({ notesPlats: [{ platId: "to-de-mais", note: 5, criteres: {}, commentaire: null }], commentaire: "" }))).ok).toBe(false);
    expect((await actions.envoyerAvis(j, avis())).ok).toBe(true);
    expect((await actions.envoyerAvis(j, avis())).ok).toBe(false);
  });
  it("le compte créé après l'avis reçoit les points une seule fois", async () => {
    await actions.envoyerAvis(await ticket(), avis());
    const r = await actions.creerCompte("Awa", "70 11 22 33");
    expect(r).toMatchObject({ ok: true, valeur: { points: 10 } });
    await actions.seDeconnecter();
    await actions.seConnecter("70112233");
    const e = lireEtat();
    expect(actions.soldePoints(e, e.session.clientId!)).toBe(10);
  });
  it("les points ne dépendent pas de la note", async () => {
    await actions.envoyerAvis(await ticket(), avis({ notesPlats: [{ platId: "poulet-braise", note: 1, criteres: {}, commentaire: null }] }));
    expect(await actions.creerCompte("Issouf", "70 11 22 34")).toMatchObject({ valeur: { points: 10 } });
  });
  it("un signalement privé n'apparaît jamais dans les commentaires", async () => {
    const avant = commentaires(lireEtat()).length;
    expect((await actions.envoyerSignalement(await ticket(), { sujet: "Attente", message: "Une heure d'attente", contact: "" })).ok).toBe(true);
    expect(commentaires(lireEtat())).toHaveLength(avant);
  });
});

describe("droits de l'équipe", () => {
  it("un serveur ne modère pas, et personne ne touche au propriétaire", () => {
    expect(peut("serveur", "moderer")).toBe(false);
    expect(peutGererRole("administrateur", "proprietaire")).toBe(false);
    expect(peutGererRole("administrateur", "administrateur")).toBe(false);
  });
});
