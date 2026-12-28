import { describe, expect, it } from "vitest";
import { donnees } from "@/data";
import { AUJOURDHUI_DEMO, avisDemo, clientsDemo, experiencesDemo, storyDemo } from "@/data/demo/generateur";
import { platsRestaurants, restaurantsDemo } from "@/data/demo/restaurants";

const SLUGS = restaurantsDemo.map((r) => r.slug);

describe("isolation multi-tenant de l'adaptateur de démo (D-13)", () => {
  const methodes = ["categories", "plats", "membres", "experiences", "avis", "signalements", "story", "transactions", "recompenses", "attributions"] as const;

  for (const slug of SLUGS) {
    it(`« ${slug} » ne reçoit jamais les données d'un autre restaurant`, async () => {
      const id = (await donnees.restaurant(slug))!.id;
      for (const m of methodes) {
        const liste = await donnees[m](slug);
        expect(liste.length, `${m} ne doit pas être vide`).toBeGreaterThan(0);
        expect(liste.every((x) => x.restaurantId === id), `${m} contient une ligne étrangère`).toBe(true);
      }
    });
  }

  it("un slug inconnu ne renvoie rien", async () => {
    expect(await donnees.restaurant("inconnu")).toBeNull();
    for (const m of methodes) expect(await donnees[m]("inconnu")).toEqual([]);
    expect(await donnees.clients("inconnu")).toEqual([]);
  });

  it("on ne peut pas lire un plat d'un autre restaurant par son slug", async () => {
    expect(await donnees.plat("la-terrasse-de-gounghin", "poulet-braise")).toBeNull();
    expect(await donnees.plat("le-verger-de-koulouba", "poulet-braise")).not.toBeNull();
  });

  it("les clients d'un restaurant sont seulement ceux qui y ont une visite vérifiée", async () => {
    for (const slug of SLUGS) {
      const exps = await donnees.experiences(slug);
      const ids = new Set(exps.map((e) => e.clientId));
      const clients = await donnees.clients(slug);
      expect(clients.every((c) => ids.has(c.id))).toBe(true);
    }
  });

  it("les données renvoyées sont des copies", async () => {
    const plats = await donnees.plats(SLUGS[0]);
    plats[0].nom = "modifié";
    expect((await donnees.plats(SLUGS[0]))[0].nom).not.toBe("modifié");
  });

  it("le site public ne reçoit que les avis publiés", async () => {
    const publics = await donnees.avis(SLUGS[0], { publicSeulement: true });
    expect(publics.every((a) => a.moderation === "publie")).toBe(true);
  });
});

describe("cohérence des données de démonstration", () => {
  it("respecte les volumes du plan : 2 restaurants, environ 25 plats, 40 clients", () => {
    expect(restaurantsDemo).toHaveLength(2);
    expect(platsRestaurants.length).toBeGreaterThanOrEqual(24);
    expect(clientsDemo).toHaveLength(40);
  });

  it("couvre 6 mois et rien n'est daté après « aujourd'hui »", () => {
    const t = experiencesDemo.map((e) => Date.parse(e.servieLe));
    expect((Math.max(...t) - Math.min(...t)) / 86_400_000).toBeGreaterThan(170);
    expect(Math.max(...t)).toBeLessThanOrEqual(Date.parse(AUJOURDHUI_DEMO));
  });

  it("un avis ne note que des plats réellement servis lors de son expérience (D-03)", () => {
    const parId = new Map(experiencesDemo.map((e) => [e.id, e]));
    for (const a of avisDemo) {
      const e = parId.get(a.experienceId)!;
      expect(e.restaurantId).toBe(a.restaurantId);
      const servis = new Set(e.lignes.map((l) => l.platId));
      for (const n of a.notesPlats) expect(servis.has(n.platId)).toBe(true);
    }
  });

  it("un avis public a toujours un compte et une expérience rattachée à ce compte (D-05)", () => {
    const parId = new Map(experiencesDemo.map((e) => [e.id, e]));
    for (const a of avisDemo) expect(parId.get(a.experienceId)!.clientId).toBe(a.clientId);
  });

  it("une expérience donne au plus un avis", () => {
    const ids = avisDemo.map((a) => a.experienceId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("chaque photo Story est liée à une visite vérifiée du même client (D-28)", () => {
    const parId = new Map(experiencesDemo.map((e) => [e.id, e]));
    for (const s of storyDemo) {
      const e = parId.get(s.experienceId)!;
      expect(e.clientId).toBe(s.clientId);
      if (s.platId) expect(e.lignes.some((l) => l.platId === s.platId)).toBe(true);
    }
    expect(storyDemo.some((s) => s.avisId === null)).toBe(true);
    expect(storyDemo.some((s) => s.avisId !== null)).toBe(true);
  });

  it("les dépenses ne sont saisies que par le restaurant qui les renseigne (D-08)", () => {
    const terrasse = experiencesDemo.filter((e) => e.restaurantId === "r-terrasse");
    expect(terrasse.every((e) => e.depense === null)).toBe(true);
    const verger = experiencesDemo.filter((e) => e.restaurantId === "r-verger");
    expect(verger.every((e) => Number.isInteger(e.depense))).toBe(true);
  });

  it("les points ne viennent que des visites, selon la règle du restaurant (D-20)", async () => {
    for (const r of restaurantsDemo) {
      const tx = await donnees.transactions(r.slug);
      expect(tx.every((t) => t.motif === "visite" && t.points === r.fidelite.pointsParVisite)).toBe(true);
    }
  });

  it("est déterministe : mêmes volumes à chaque chargement", () => {
    expect({ exp: experiencesDemo.length, avis: avisDemo.length }).toMatchSnapshot();
  });
});
