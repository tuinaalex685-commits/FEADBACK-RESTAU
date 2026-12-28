import type { Categorie, Plat, Restaurant } from "@/domain/types";
import { platsDemo } from "./plats";

/**
 * Deux restaurants FICTIFS de Ouagadougou (D-P4). Noms, adresses, numéros et prix sont inventés
 * pour la démonstration. Le numéro WhatsApp utilise une plage fictive.
 */

const semaine = (ouverture: string, fermeture: string, jourFerme: number | null) =>
  ([0, 1, 2, 3, 4, 5, 6] as const).map((jour) => (jour === jourFerme ? { jour, ferme: true as const } : { jour, ouverture, fermeture }));

export const restaurantsDemo: Restaurant[] = [
  {
    id: "r-verger",
    slug: "le-verger-de-koulouba",
    nom: "Le Verger de Koulouba",
    accroche: "Braises, canaris et dolo, sous les manguiers.",
    description:
      "Une cour ombragée à deux pas du rond-point de Koulouba. Grillades au charbon de bois le soir, plats mijotés en canari à midi, et le dolo de petit mil servi frais.",
    quartier: "Koulouba",
    ville: "Ouagadougou",
    adresse: "Rue fictive 12.45, Koulouba, Ouagadougou",
    coordonnees: { lat: 12.3768, lng: -1.5196 },
    whatsapp: "+22600000001",
    horaires: semaine("11:00", "23:00", 1),
    fidelite: { pointsParVisite: 10, visitesRegulier: 5, fenetreJours: 90 },
    theme: { accent: "#F5B301", accentTexte: "#7A4F00", surAccent: "#141414", surligne: "#F5B301", fond: "#EFEBE5", encre: "#141414" },
  },
  {
    id: "r-terrasse",
    slug: "la-terrasse-de-gounghin",
    nom: "La Terrasse de Gounghin",
    accroche: "Cuisine de maison, servie en terrasse.",
    description:
      "Une terrasse en hauteur sur l'avenue de Gounghin. Tô, riz gras et sauces du jour, comme à la maison, avec des jus de bissap et de gingembre pressés sur place.",
    quartier: "Gounghin",
    ville: "Ouagadougou",
    adresse: "Avenue fictive 9.08, Gounghin, Ouagadougou",
    coordonnees: { lat: 12.3601, lng: -1.5478 },
    whatsapp: "+22600000002",
    horaires: semaine("10:30", "22:00", 0),
    fidelite: { pointsParVisite: 10, visitesRegulier: 5, fenetreJours: 90 },
    theme: { accent: "#2F6B4F", accentTexte: "#2F6B4F", surAccent: "#F8F6F2", surligne: "#BFDCCB", fond: "#F3EFE6", encre: "#1B1A17" },
  },
];

export const categoriesDemo: Categorie[] = [
  { id: "c-v-grill", restaurantId: "r-verger", nom: "Grillades", ordre: 1 },
  { id: "c-v-canari", restaurantId: "r-verger", nom: "Canari", ordre: 2 },
  { id: "c-v-plats", restaurantId: "r-verger", nom: "Plats", ordre: 3 },
  { id: "c-v-douceurs", restaurantId: "r-verger", nom: "Entrées & douceurs", ordre: 4 },
  { id: "c-v-boissons", restaurantId: "r-verger", nom: "Boissons", ordre: 5 },
  { id: "c-t-maison", restaurantId: "r-terrasse", nom: "Plats de la maison", ordre: 1 },
  { id: "c-t-sauces", restaurantId: "r-terrasse", nom: "Sauces du jour", ordre: 2 },
  { id: "c-t-boissons", restaurantId: "r-terrasse", nom: "Jus pressés", ordre: 3 },
];

const photo = (slug: string) => {
  const p = platsDemo.find((x) => x.slug === slug);
  if (!p) throw new Error(`Photo de démo introuvable : ${slug}`);
  return { photo: p.photo, credit: p.credit };
};

const categorieVerger: Record<string, string> = {
  Grillades: "c-v-grill",
  Canari: "c-v-canari",
  Plats: "c-v-plats",
  "Entrées & douceurs": "c-v-douceurs",
};
const prixVerger: Record<string, number> = {
  "poulet-braise": 6500,
  "pintade-dolo": 7500,
  "riz-sauce-arachide": 2500,
  "riz-sauce-feuille-poisson": 3000,
  "to-de-mais": 2000,
  "gonre-viande": 3500,
  "ragout-canari": 4000,
  "gnon-haricot": 1500,
  "galettes-de-mil": 1000,
};

export const platsRestaurants: Plat[] = [
  // Le Verger : les 9 plats photographiés, plus 4 boissons et douceurs sans photo.
  ...platsDemo.map((p) => ({
    id: `p-v-${p.slug}`,
    restaurantId: "r-verger",
    categorieId: categorieVerger[p.categorie],
    slug: p.slug,
    nom: p.nom,
    description: p.description,
    prix: prixVerger[p.slug],
    ...photo(p.slug),
    disponible: true,
  })),
  { id: "p-v-dolo", restaurantId: "r-verger", categorieId: "c-v-boissons", slug: "dolo", nom: "Dolo de petit mil", description: "Bière de mil artisanale, servie fraîche à la calebasse.", prix: 500, photo: null, credit: null, disponible: true },
  { id: "p-v-bissap", restaurantId: "r-verger", categorieId: "c-v-boissons", slug: "bissap", nom: "Jus de bissap", description: "Fleurs d'hibiscus infusées, menthe et sucre de canne.", prix: 750, photo: null, credit: null, disponible: true },
  { id: "p-v-zoom-koom", restaurantId: "r-verger", categorieId: "c-v-boissons", slug: "zoom-koom", nom: "Zoom-koom", description: "Boisson de mil au gingembre et au tamarin.", prix: 750, photo: null, credit: null, disponible: true },
  { id: "p-v-degue", restaurantId: "r-verger", categorieId: "c-v-douceurs", slug: "degue", nom: "Dégué", description: "Couscous de mil au lait caillé sucré.", prix: 1000, photo: null, credit: null, disponible: false },

  // La Terrasse : 12 plats ; quelques photos libres de droits partagées avec la démo.
  { id: "p-t-riz-gras", restaurantId: "r-terrasse", categorieId: "c-t-maison", slug: "riz-gras", nom: "Riz gras au bœuf", description: "Riz cuit dans la sauce tomate, bœuf et légumes du marché.", prix: 2500, photo: null, credit: null, disponible: true },
  { id: "p-t-to-gombo", restaurantId: "r-terrasse", categorieId: "c-t-sauces", slug: "to-sauce-gombo", nom: "Tô, sauce gombo", description: "Tô de maïs, sauce gombo frais et soumbala.", prix: 1500, ...photo("to-de-mais"), disponible: true },
  { id: "p-t-riz-feuille", restaurantId: "r-terrasse", categorieId: "c-t-sauces", slug: "riz-sauce-feuille", nom: "Riz, sauce feuille", description: "Sauce de feuilles d'oseille et poisson fumé.", prix: 2000, ...photo("riz-sauce-feuille-poisson"), disponible: true },
  { id: "p-t-ragout", restaurantId: "r-terrasse", categorieId: "c-t-maison", slug: "ragout-igname", nom: "Ragoût d'igname", description: "Igname et viande mijotées longuement.", prix: 3000, ...photo("ragout-canari"), disponible: true },
  { id: "p-t-benga", restaurantId: "r-terrasse", categorieId: "c-t-maison", slug: "benga", nom: "Benga", description: "Haricots et riz à l'huile, piment à part.", prix: 1000, ...photo("gnon-haricot"), disponible: true },
  { id: "p-t-poisson", restaurantId: "r-terrasse", categorieId: "c-t-maison", slug: "poisson-braise", nom: "Carpe braisée", description: "Carpe du barrage, braisée, attiéké et oignons.", prix: 4500, photo: null, credit: null, disponible: true },
  { id: "p-t-soupe", restaurantId: "r-terrasse", categorieId: "c-t-maison", slug: "soupe-mouton", nom: "Soupe de mouton", description: "Bouillon pimenté, mouton et pain.", prix: 2500, photo: null, credit: null, disponible: true },
  { id: "p-t-sauce-arachide", restaurantId: "r-terrasse", categorieId: "c-t-sauces", slug: "riz-sauce-arachide", nom: "Riz, sauce arachide", description: "Pâte d'arachide, poulet et légumes.", prix: 2000, photo: null, credit: null, disponible: true },
  { id: "p-t-bissap", restaurantId: "r-terrasse", categorieId: "c-t-boissons", slug: "bissap", nom: "Bissap", description: "Hibiscus, menthe fraîche.", prix: 500, photo: null, credit: null, disponible: true },
  { id: "p-t-gingembre", restaurantId: "r-terrasse", categorieId: "c-t-boissons", slug: "gingembre", nom: "Jus de gingembre", description: "Gingembre pressé, citron vert.", prix: 500, photo: null, credit: null, disponible: true },
  { id: "p-t-baobab", restaurantId: "r-terrasse", categorieId: "c-t-boissons", slug: "jus-baobab", nom: "Jus de pain de singe", description: "Pulpe de baobab au lait.", prix: 750, photo: null, credit: null, disponible: true },
  { id: "p-t-tamarin", restaurantId: "r-terrasse", categorieId: "c-t-boissons", slug: "tamarin", nom: "Jus de tamarin", description: "Tamarin et sucre de canne.", prix: 500, photo: null, credit: null, disponible: true },
];
