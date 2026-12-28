import { describe, expect, it } from "vitest";
import {
  clientsForteValeur,
  clientsReguliers,
  nombreAvis,
  noteMoyenne,
  noteMoyennePlats,
  notesParPlat,
  platsMieuxNotes,
  platsPlusAimes,
  platsPlusCritiques,
  platsPlusPhotographies,
  popularitePlats,
  texteCommentaire,
  recompenses,
  SEUILS,
  tauxRecommandation,
  visitesVerifiees,
} from "@/domain/indicateurs";
import type { Attribution, Avis, Experience, Note, PublicationStory } from "@/domain/types";

const AUJ = "2026-12-28T12:00:00.000Z";
const REGLE = { pointsParVisite: 10, visitesRegulier: 3, fenetreJours: 90 };
const ilYa = (j: number) => new Date(Date.parse(AUJ) - j * 86_400_000).toISOString();

function avis(p: Partial<Avis> & { plats?: [string, Note | null][] }): Avis {
  return {
    id: Math.random().toString(36),
    pseudo: null,
    photos: [],
    retrait: null,
    reponse: null,
    experienceId: "e",
    clientId: "c",
    notesPlats: (p.plats ?? []).map(([platId, note]) => ({ platId, note, criteres: {}, commentaire: null })),
    noteService: null,
    noteAccueil: null,
    noteGlobale: null,
    recommande: null,
    commentaire: null,
    creeLe: ilYa(1),
    moderation: "publie",
    likes: [],
    ...p,
  };
}

function exp(clientId: string | null, joursAvant: number, depense: number | null = null): Experience {
  return { id: Math.random().toString(36), numero: 1, table: "1", couverts: 1, annulee: false, serveurId: "m", servieLe: ilYa(joursAvant), lignes: [], depense, clientIds: clientId ? [clientId] : [] };
}

describe("notes : jamais fusionnées (D-04)", () => {
  const liste = [
    avis({ plats: [["poulet", 5]], noteService: 2, noteGlobale: 3 }),
    avis({ plats: [["poulet", 5]], noteService: 4, noteGlobale: 3 }),
  ];
  it("le service garde sa propre moyenne, sans être tiré par la note des plats", () => {
    expect(noteMoyenne(liste, "service")).toMatchObject({ disponible: true, valeur: { moyenne: 3, nombre: 2 } });
    expect(noteMoyennePlats(liste)).toMatchObject({ valeur: { moyenne: 5 } });
    expect(noteMoyenne(liste, "globale")).toMatchObject({ valeur: { moyenne: 3 } });
  });
  it("une dimension jamais renseignée est indisponible, pas zéro", () => {
    const r = noteMoyenne(liste, "accueil");
    expect(r.disponible).toBe(false);
  });
});

describe("un commentaire sans note ne modifie jamais la note d'un plat (D-P7)", () => {
  it("ignore les notes nulles", () => {
    const r = notesParPlat([avis({ plats: [["riz", 4]] }), avis({ plats: [["riz", null]] })]);
    expect(r).toEqual([{ platId: "riz", moyenne: 4, nombre: 1 }]);
  });
});

describe("seuls les avis publiés comptent", () => {
  it("écarte les avis en attente et retirés", () => {
    const r = nombreAvis([avis({}), avis({ moderation: "en_attente" }), avis({ moderation: "retire" })]);
    expect(r).toMatchObject({ valeur: 1 });
  });
});

describe("taux de recommandation", () => {
  it("se calcule sur les seuls avis qui ont répondu", () => {
    const r = tauxRecommandation([avis({ recommande: true }), avis({ recommande: false }), avis({ recommande: true }), avis({ recommande: null })]);
    expect(r).toMatchObject({ valeur: { taux: 67, nombre: 3 } });
  });
});

describe("classement des plats", () => {
  const liste = [
    ...Array.from({ length: 3 }, () => avis({ plats: [["poulet", 5], ["riz", 2]] })),
    avis({ plats: [["dolo", 5]] }), // une seule note : pas classé
  ];
  it("ne classe que les plats ayant assez de notes", () => {
    const meilleurs = platsMieuxNotes(liste);
    expect(meilleurs.disponible && meilleurs.valeur.map((p) => p.platId)).toEqual(["poulet", "riz"]);
    const critiques = platsPlusCritiques(liste, 1);
    expect(critiques.disponible && critiques.valeur[0].platId).toBe("riz");
  });
  it("est indisponible sans assez de notes", () => {
    expect(platsMieuxNotes([avis({ plats: [["poulet", 5]] })]).disponible).toBe(false);
    expect(SEUILS.notesMinClassement).toBeGreaterThan(1);
  });
});

describe("photos et j'aime de Story Time", () => {
  const st = (platId: string | null, likes: number, moderation: PublicationStory["moderation"] = "publie"): PublicationStory => ({
    id: Math.random().toString(36), clientId: "c", experienceId: "e", platId, photos: ["/x.jpg"], retrait: null, legende: "", creeLe: ilYa(2), moderation,
    likes: Array.from({ length: likes }, (_, i) => `c${i}`),
  });
  it("compte les photos publiées par plat et ignore celles en modération", () => {
    const r = platsPlusPhotographies([st("poulet", 0), st("poulet", 0), st("riz", 0), st("riz", 0, "en_attente"), st(null, 0)]);
    expect(r).toMatchObject({ valeur: [{ platId: "poulet", photos: 2 }, { platId: "riz", photos: 1 }] });
  });
  it("les plus aimés sont indisponibles si aucune photo n'a de j'aime", () => {
    expect(platsPlusAimes([st("poulet", 0)]).disponible).toBe(false);
    expect(platsPlusAimes([st("poulet", 3), st("riz", 5)])).toMatchObject({ valeur: [{ platId: "riz", likes: 5 }, { platId: "poulet", likes: 3 }] });
  });
});

describe("plats les plus aimés du site public : engagement, pas notes", () => {
  const coeurs = (n: number) => Array.from({ length: n }, (_, i) => `c${i}`);
  const st = (platId: string, likes: number): PublicationStory => ({
    id: Math.random().toString(36), clientId: "c", experienceId: "e", platId, photos: ["/x.jpg"], retrait: null, legende: "", creeLe: ilYa(2), moderation: "publie", likes: coeurs(likes),
  });
  it("additionne cœurs des commentaires, cœurs des photos et nombre de commentaires", () => {
    const r = popularitePlats(
      [avis({ plats: [["poulet", 5]], commentaire: "Très bon", likes: coeurs(4) }), avis({ plats: [["riz", 1]], commentaire: "Bof", likes: coeurs(1) })],
      [st("riz", 2)],
    );
    expect(r).toMatchObject({ valeur: [{ platId: "poulet", coeurs: 4, commentaires: 1, score: 5 }, { platId: "riz", coeurs: 3, commentaires: 1, score: 4 }] });
  });
  it("une note seule, sans commentaire ni cœur, ne rend pas un plat « aimé »", () => {
    expect(popularitePlats([avis({ plats: [["poulet", 5]] })], []).disponible).toBe(false);
  });
  it("ignore les avis en modération", () => {
    expect(popularitePlats([avis({ plats: [["poulet", 5]], commentaire: "Top", likes: coeurs(9), moderation: "en_attente" })], []).disponible).toBe(false);
  });
  it("le texte affiché reprend le commentaire général, sinon celui laissé sur un plat", () => {
    const a = avis({ plats: [["poulet", 4]] });
    a.notesPlats[0].commentaire = "Bien grillé";
    expect(texteCommentaire(a)).toBe("Bien grillé");
    expect(texteCommentaire({ ...a, commentaire: "Super soirée" })).toBe("Super soirée");
  });
});

describe("fidélité et valeur sont deux notions distinctes (D-08)", () => {
  it("visite vérifiée = expérience rattachée à un client", () => {
    expect(visitesVerifiees([exp("a", 1), exp(null, 1)])).toMatchObject({ valeur: 1 });
  });
  it("client régulier : seuil et fenêtre pris dans la règle du restaurant", () => {
    const liste = [exp("a", 1), exp("a", 20), exp("a", 60), exp("b", 1), exp("b", 2), exp("b", 200)];
    expect(clientsReguliers(liste, AUJ, REGLE)).toMatchObject({ valeur: ["a"] });
  });
  it("une grosse dépense unique ne rend pas un client régulier", () => {
    expect(clientsReguliers([exp("riche", 1, 150_000)], AUJ, REGLE)).toMatchObject({ valeur: [] });
    expect(clientsForteValeur([exp("riche", 1, 150_000)], AUJ)).toMatchObject({ valeur: [{ clientId: "riche", depense: 150_000 }] });
  });
  it("la valeur est indisponible tant qu'aucune dépense n'a été saisie (D-10)", () => {
    const r = clientsForteValeur([exp("a", 1), exp("a", 2)], AUJ);
    expect(r.disponible).toBe(false);
    if (!r.disponible) expect(r.raison).toMatch(/saisie/);
  });
});

describe("la règle de fidélité vient du restaurant (D-20)", () => {
  it("un même historique donne un résultat différent selon la règle", () => {
    const liste = [exp("a", 1), exp("a", 20), exp("a", 60)];
    expect(clientsReguliers(liste, AUJ, { ...REGLE, visitesRegulier: 5 })).toMatchObject({ valeur: [] });
    expect(clientsReguliers(liste, AUJ, REGLE)).toMatchObject({ valeur: ["a"] });
  });
});

describe("récompenses", () => {
  it("compte les attributions et les utilisations", () => {
    const at = (statut: Attribution["statut"]): Attribution => ({ id: "x", clientId: "c", recompenseId: "rc", code: "A100", motif: "", attribueLe: ilYa(3), utiliseLe: null, statut });
    expect(recompenses([at("attribuee"), at("utilisee"), at("utilisee")])).toMatchObject({ valeur: { attribuees: 3, utilisees: 2 } });
  });
});
