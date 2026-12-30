import { describe, expect, it } from "vitest";
import { avis, enTexte, platRacontable, restaurant } from "@/domain/structure";
import { parVille, slugVille } from "@/domain/villes";
import type { AvisPublic, Profil } from "@/donnees/lire";
import { toutReel } from "@/site";

const url = (c: string) => `https://exemple.bf${c}`;
const unAvis: AvisPublic = { id: "a", restaurant: { slug: "chez-a", nom: "Chez A", exemple: false, photo: null }, nom: "Awa", anonyme: false, globale: 2, avatar: null, commentaire: "Trop salé.", cree_le: "2026-12-01T12:00:00Z", plats: [], reponse: null };
const profil: Profil = {
  id: "r", exemple: false, slug: "chez-a", nom: "Chez A", accroche: "Grillades", description: "", photo: null, quartier: "Gounghin", ville: "Ouagadougou", adresse: "", lat: null, lng: null, telephone: null, whatsapp: null,
  horaires: [{ jour: 1, ouverture: "11:00", fermeture: "22:00" }, { jour: 0, ferme: true }], points_par_visite: 10, nbAvis: 1, recommandation: { oui: 3, nombre: 4 }, recompenses: [], avis: [unAvis], stories: [],
  menu: [{ id: "c", nom: "Plats", plats: [{ id: "p", slug: "to", categorie_id: "c", nom: "Tô", description: "", prix: 500, photo: null, credit: null, disponible: false, aime: null }] }],
};

describe("données structurées", () => {
  it("ne déclare aucune note tant qu'il y a trop peu de réponses", () => {
    const r = restaurant(url, profil, { avis: [unAvis] });
    expect(r).not.toHaveProperty("aggregateRating");
    expect(r).not.toHaveProperty("review");
    // Rien d'inventé : ce que le restaurant n'a pas dit n'apparaît pas.
    for (const absent of ["telephone", "geo", "image"]) expect(r).not.toHaveProperty(absent);
  });
  it("déclare la vraie proportion, et garde les avis négatifs", () => {
    const r = restaurant(url, { ...profil, recommandation: { oui: 6, nombre: 8 } }, { avis: [unAvis] });
    expect(r.aggregateRating).toMatchObject({ ratingValue: 75, bestRating: 100, worstRating: 0, ratingCount: 8 });
    expect(r.review).toMatchObject([{ reviewBody: "Trop salé.", reviewRating: { ratingValue: 2 } }]);
  });
  it("donne le prix en francs CFA et la disponibilité du jour", () => {
    const menu = JSON.stringify(restaurant(url, profil, { menu: true }).hasMenu);
    expect(menu).toContain('"price":500,"priceCurrency":"XOF","availability":"https://schema.org/OutOfStock"');
  });
  it("laisse de côté un avis sans nom ou sans appréciation d'ensemble", () => {
    expect(avis([{ ...unAvis, anonyme: true }, { ...unAvis, globale: null }])).toEqual([]);
  });
  it("un client ne peut pas injecter de code par son commentaire", () => {
    const texte = enTexte(avis([{ ...unAvis, commentaire: "</script><script>alert(1)</script>" }]));
    expect(texte).not.toContain("<");
    expect(JSON.parse(texte)["@graph"][0].reviewBody).toBe("</script><script>alert(1)</script>");
  });
});

describe("ce qui va dans les moteurs", () => {
  it("un seul exemple suffit à fermer une page commune ; une page vide aussi", () => {
    expect(toutReel([{ exemple: false }, { exemple: false }])).toBe(true);
    expect(toutReel([{ exemple: false }, { exemple: true }])).toBe(false);
    expect(toutReel([])).toBe(false);
  });
  it("un plat réduit à son nom et son prix n'a pas de page dans les moteurs", () => {
    expect(platRacontable({ description: "", photo: null, aime: null })).toBe(false);
    expect(platRacontable({ description: "Pâte de mil", photo: null, aime: null })).toBe(true);
  });
  it("réunit une ville écrite de plusieurs façons", () => {
    expect(slugVille("Bobo-Dioulasso")).toBe("bobo-dioulasso");
    expect(slugVille(" Pô ")).toBe("po");
    expect(parVille([{ ville: "ouagadougou" }, { ville: "Ouagadougou " }, { ville: "Banfora" }]).map((v) => [v.slug, v.restaurants.length])).toEqual([["banfora", 1], ["ouagadougou", 2]]);
  });
});
