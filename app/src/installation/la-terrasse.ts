import { photoDemo } from "@/demo/photos";
import type { Horaire } from "@/domain/types";
import type { Installation } from "./type";

/** Deuxième restaurant FICTIF : prouve que le même socle s'installe ailleurs, avec une autre identité. */
const horaires = ([0, 1, 2, 3, 4, 5, 6] as const).map<Horaire>((jour) => ({ jour, ouverture: "10:30", fermeture: "22:00" }));

export const laTerrasse: Installation = {
  id: "la-terrasse",
  demo: true,
  saisitDepense: false,
  restaurant: {
    nom: "La Terrasse de Gounghin",
    accroche: "Cuisine de maison, servie en terrasse.",
    description: "Une terrasse en hauteur sur l’avenue de Gounghin. Tô, riz et sauces du jour, comme à la maison, avec des jus pressés sur place.",
    quartier: "Gounghin",
    ville: "Ouagadougou",
    adresse: "Avenue fictive 9.08, Gounghin, Ouagadougou",
    coordonnees: { lat: 12.3601, lng: -1.5478 },
    telephone: "+22600000002",
    whatsapp: "+22600000002",
    horaires,
    fidelite: { pointsParVisite: 10, visitesRegulier: 4, fenetreJours: 90 },
    theme: { accent: "#2F6B4F", accentTexte: "#2F6B4F", surAccent: "#F8F6F2", surligne: "#BFDCCB" },
  },
  categories: [
    { id: "maison", nom: "Plats de la maison", ordre: 1 },
    { id: "sauces", nom: "Sauces du jour", ordre: 2 },
    { id: "boissons", nom: "Jus pressés", ordre: 3 },
  ],
  plats: [
    { id: "to-sauce-gombo", slug: "to-sauce-gombo", categorieId: "sauces", nom: "Tô, sauce gombo", description: "Tô de maïs, sauce gombo frais et soumbala.", prix: 1500, ...photoDemo("to-de-mais"), disponible: true },
    { id: "riz-sauce-feuille", slug: "riz-sauce-feuille", categorieId: "sauces", nom: "Riz, sauce feuille", description: "Sauce de feuilles d’oseille et poisson.", prix: 2000, ...photoDemo("riz-sauce-feuille-poisson"), disponible: true },
    { id: "riz-arachide", slug: "riz-arachide", categorieId: "sauces", nom: "Riz, sauce arachide", description: "Pâte d’arachide, bœuf et légumes.", prix: 2000, ...photoDemo("riz-sauce-arachide"), disponible: true },
    { id: "ragout", slug: "ragout", categorieId: "maison", nom: "Ragoût de la maison", description: "Viande mijotée longuement au canari.", prix: 3000, ...photoDemo("ragout-canari"), disponible: true },
    { id: "gonre", slug: "gonre", categorieId: "maison", nom: "Gonré", description: "Haricot sauté, viande hachée et oignons.", prix: 2500, ...photoDemo("gonre-viande"), disponible: true },
    { id: "poulet", slug: "poulet", categorieId: "maison", nom: "Poulet grillé", description: "Demi-poulet grillé, oignons et moutarde.", prix: 3500, ...photoDemo("poulet-braise"), disponible: true },
    { id: "bissap", slug: "bissap", categorieId: "boissons", nom: "Bissap", description: "Hibiscus et menthe fraîche.", prix: 500, photo: null, credit: null, disponible: true },
    { id: "gingembre", slug: "gingembre", categorieId: "boissons", nom: "Jus de gingembre", description: "Gingembre pressé, citron vert.", prix: 500, photo: null, credit: null, disponible: true },
  ],
  equipe: [
    { nom: "Bintou Sanou", role: "proprietaire" },
    { nom: "Yacouba Koné", role: "responsable" },
    { nom: "Mamadou Diallo", role: "serveur" },
    { nom: "Odile Nikiéma", role: "serveur" },
    { nom: "Ali Zerbo", role: "moderateur" },
  ],
  recompenses: [
    { id: "jus-offert", nom: "Jus offert", description: "Un jus pressé au choix.", points: 30, actif: true },
    { id: "plat-offert", nom: "Plat offert", description: "Un plat de la maison au choix.", points: 80, actif: true },
  ],
};
