/**
 * Plats de démonstration. Photos réelles de plats burkinabè, sous licence libre
 * (Wikimedia Commons). Les crédits doivent rester visibles là où la photo est affichée
 * (exigence des licences CC BY et CC BY-SA). Noms et descriptions : fictifs, pour la démo.
 */
export type Credit = {
  auteur: string;
  licence: "CC0" | "CC BY 4.0" | "CC BY-SA 4.0";
  source: string;
};

export type PlatDemo = {
  slug: string;
  nom: string;
  categorie: "Grillades" | "Plats" | "Canari" | "Entrées & douceurs";
  description: string;
  photo: string;
  credit: Credit;
};

export const platsDemo: PlatDemo[] = [
  {
    slug: "poulet-braise",
    nom: "Poulet bicyclette braisé",
    categorie: "Grillades",
    description: "Poulet de ferme mariné au gingembre et à l'ail, braisé au charbon de bois.",
    photo: "/demo/plats/poulet-braise.jpg",
    credit: { auteur: "Lionoor20", licence: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Poulet_du_Burkina_faso.jpg" },
  },
  {
    slug: "pintade-dolo",
    nom: "Pintade au dolo",
    categorie: "Canari",
    description: "Pintade mijotée au dolo de petit mil, servie dans son canari.",
    photo: "/demo/plats/pintade-dolo.jpg",
    credit: { auteur: "Royaume Saraï", licence: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Pintades_au_dolo_de_petit_mil,_go%C3%BBt_du_Burkina.jpg" },
  },
  {
    slug: "riz-sauce-arachide",
    nom: "Riz, sauce arachide",
    categorie: "Plats",
    description: "Riz blanc et sauce à la pâte d'arachide, viande de bœuf fondante.",
    photo: "/demo/plats/riz-sauce-arachide.jpg",
    credit: { auteur: "Jacoma226", licence: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Un_classique_savoureux.jpg" },
  },
  {
    slug: "riz-sauce-feuille-poisson",
    nom: "Riz moulé, sauce feuille et poisson",
    categorie: "Plats",
    description: "Riz moulé, sauce aux feuilles et poisson frit.",
    photo: "/demo/plats/riz-sauce-feuille-poisson.jpg",
    credit: { auteur: "Ibrahim Somgalia Guitti", licence: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Plat_de_riz_%C3%A0_la_sauce_%C3%A9pinard.jpg" },
  },
  {
    slug: "to-de-mais",
    nom: "Tô de maïs",
    categorie: "Plats",
    description: "Le tô du quotidien, servi avec la sauce du jour.",
    photo: "/demo/plats/to-de-mais.jpg",
    credit: { auteur: "Jacoma226", licence: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Le_to_du_peuple.jpg" },
  },
  {
    slug: "gonre-viande",
    nom: "Gonré sauté à la viande",
    categorie: "Plats",
    description: "Gonré de haricot sauté, viande hachée, carottes et oignons.",
    photo: "/demo/plats/gonre-viande.jpg",
    credit: { auteur: "Yendifa", licence: "CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:GAONRE.jpg" },
  },
  {
    slug: "ragout-canari",
    nom: "Ragoût de viande en canari",
    categorie: "Canari",
    description: "Ragoût mijoté longuement, piment frais à part.",
    photo: "/demo/plats/ragout-canari.jpg",
    credit: { auteur: "Jacoma226", licence: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Assiette_d%27or.jpg" },
  },
  {
    slug: "gnon-haricot",
    nom: "Gnon de haricot",
    categorie: "Entrées & douceurs",
    description: "Beignets de haricot épicés, croustillants dehors, moelleux dedans.",
    photo: "/demo/plats/gnon-haricot.jpg",
    credit: { auteur: "Vineke", licence: "CC0", source: "https://commons.wikimedia.org/wiki/File:Gnon_de_haricot.jpg" },
  },
  {
    slug: "galettes-de-mil",
    nom: "Galettes de mil (massa)",
    categorie: "Entrées & douceurs",
    description: "Galettes de petit mil dorées à la poêle, sucrées ou salées.",
    photo: "/demo/plats/galettes-de-mil.jpg",
    credit: { auteur: "Marina Ingrid", licence: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Galettes_de_petit_mil.jpg" },
  },
];
