import { photoDemo } from "@/demo/photos";
import type { Horaire } from "@/domain/types";
import type { Installation } from "./type";

/** Restaurant FICTIF : nom, adresse, numéros et prix inventés pour la démonstration. */
const horaires = ([0, 1, 2, 3, 4, 5, 6] as const).map<Horaire>((jour) => ({ jour, ouverture: "11:00", fermeture: "23:00" }));

export const leVerger: Installation = {
  id: "le-verger",
  demo: true,
  saisitDepense: true,
  restaurant: {
    nom: "Le Verger de Koulouba",
    accroche: "Braises, canaris et dolo, sous les manguiers.",
    description:
      "Une cour ombragée à deux pas du rond-point de Koulouba. Grillades au charbon de bois le soir, plats mijotés en canari à midi, et le dolo de petit mil servi frais.",
    quartier: "Koulouba",
    ville: "Ouagadougou",
    adresse: "Rue fictive 12.45, Koulouba, Ouagadougou",
    coordonnees: { lat: 12.3768, lng: -1.5196 },
    telephone: "+22600000001",
    whatsapp: "+22600000001",
    horaires,
    fidelite: { pointsParVisite: 10, visitesRegulier: 5, fenetreJours: 90 },
    theme: { accent: "#F5B301", accentTexte: "#7A4F00", surAccent: "#141414", surligne: "#F5B301" },
  },
  categories: [
    { id: "grillades", nom: "Grillades", ordre: 1 },
    { id: "canari", nom: "Canari", ordre: 2 },
    { id: "plats", nom: "Plats", ordre: 3 },
    { id: "douceurs", nom: "Entrées et douceurs", ordre: 4 },
    { id: "boissons", nom: "Boissons", ordre: 5 },
  ],
  plats: [
    { id: "poulet-braise", slug: "poulet-braise", categorieId: "grillades", nom: "Poulet bicyclette braisé", description: "Poulet de ferme mariné au gingembre et à l’ail, braisé au charbon de bois.", prix: 6500, ...photoDemo("poulet-braise"), disponible: true },
    { id: "pintade-dolo", slug: "pintade-dolo", categorieId: "canari", nom: "Pintade au dolo", description: "Pintade mijotée au dolo de petit mil, servie dans son canari.", prix: 7500, ...photoDemo("pintade-dolo"), disponible: true },
    { id: "ragout-canari", slug: "ragout-canari", categorieId: "canari", nom: "Ragoût de viande en canari", description: "Ragoût mijoté longuement, piment frais à part.", prix: 4000, ...photoDemo("ragout-canari"), disponible: true },
    { id: "riz-sauce-arachide", slug: "riz-sauce-arachide", categorieId: "plats", nom: "Riz, sauce arachide", description: "Riz blanc et sauce à la pâte d’arachide, viande de bœuf fondante.", prix: 2500, ...photoDemo("riz-sauce-arachide"), disponible: true },
    { id: "riz-sauce-feuille", slug: "riz-sauce-feuille", categorieId: "plats", nom: "Riz, sauce feuille et poisson", description: "Riz moulé, sauce aux feuilles et poisson frit.", prix: 3000, ...photoDemo("riz-sauce-feuille-poisson"), disponible: true },
    { id: "to-de-mais", slug: "to-de-mais", categorieId: "plats", nom: "Tô de maïs", description: "Le tô du quotidien, servi avec la sauce du jour.", prix: 2000, ...photoDemo("to-de-mais"), disponible: true },
    { id: "gonre-viande", slug: "gonre-viande", categorieId: "plats", nom: "Gonré sauté à la viande", description: "Gonré de haricot sauté, viande hachée, carottes et oignons.", prix: 3500, ...photoDemo("gonre-viande"), disponible: true },
    { id: "gnon-haricot", slug: "gnon-haricot", categorieId: "douceurs", nom: "Gnon de haricot", description: "Beignets de haricot épicés, croustillants dehors, moelleux dedans.", prix: 1500, ...photoDemo("gnon-haricot"), disponible: true },
    { id: "galettes-de-mil", slug: "galettes-de-mil", categorieId: "douceurs", nom: "Galettes de mil (massa)", description: "Galettes de petit mil dorées à la poêle, sucrées ou salées.", prix: 1000, ...photoDemo("galettes-de-mil"), disponible: true },
    { id: "degue", slug: "degue", categorieId: "douceurs", nom: "Dégué", description: "Couscous de mil au lait caillé sucré.", prix: 1000, photo: null, credit: null, disponible: false },
    { id: "dolo", slug: "dolo", categorieId: "boissons", nom: "Dolo de petit mil", description: "Bière de mil artisanale, servie fraîche à la calebasse.", prix: 500, photo: null, credit: null, disponible: true },
    { id: "bissap", slug: "bissap", categorieId: "boissons", nom: "Jus de bissap", description: "Fleurs d’hibiscus infusées, menthe et sucre de canne.", prix: 750, photo: null, credit: null, disponible: true },
    { id: "zoom-koom", slug: "zoom-koom", categorieId: "boissons", nom: "Zoom-koom", description: "Boisson de mil au gingembre et au tamarin.", prix: 750, photo: null, credit: null, disponible: true },
  ],
  equipe: [
    { nom: "Lassané Ouédraogo", role: "proprietaire" },
    { nom: "Clarisse Sawadogo", role: "administrateur" },
    { nom: "Pauline Zongo", role: "responsable" },
    { nom: "Issa Traoré", role: "serveur" },
    { nom: "Kadi Barry", role: "serveur" },
    { nom: "Gérard Kaboré", role: "serveur" },
    { nom: "Noélie Compaoré", role: "moderateur" },
  ],
  recompenses: [
    { id: "dolo-offert", nom: "Dolo offert", description: "Une calebasse de dolo offerte au prochain repas.", points: 30, actif: true },
    { id: "galettes-offertes", nom: "Galettes offertes", description: "Une assiette de galettes de mil pour la table.", points: 50, actif: true },
    { id: "poulet-offert", nom: "Poulet braisé offert", description: "Un poulet bicyclette braisé, table réservée.", points: 120, actif: true },
    { id: "geste-maison", nom: "Geste de la maison", description: "Un plat offert après un repas qui s’est mal passé.", points: 0, actif: true },
  ],
};
