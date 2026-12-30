/** Les fils communs à tous les restaurants. */
export const RUBRIQUES = [
  { href: "/commentaires", libelle: "Commentaires", court: "Avis", phrase: "Ce que disent ceux qui ont mangé", photo: "/demo/gens/17599352.jpg" },
  { href: "/story", libelle: "Story Time", court: "Story", phrase: "Les tablées, en photo", photo: "/demo/gens/6210508.jpg" },
  { href: "/repas", libelle: "Repas", court: "Repas", phrase: "Une envie ? Voyez qui la prépare, et à quel prix", photo: "/ambiance/assiette.jpg" },
  { href: "/restaurants", libelle: "Restaurants", court: "Restos", phrase: "Leur menu, leurs prix, leurs horaires", photo: "/ambiance/table.jpg" },
] as const;

/** Le parcours du QR, encore tenu par les données du navigateur : un seul restaurant (voir docs/CONTEXT.md). */
export const RUBRIQUES_SALLE = [
  { href: "/salle/commentaires", libelle: "Commentaires", court: "Avis", phrase: "Ce que disent ceux qui ont mangé ici", photo: "/demo/gens/17599352.jpg" },
  { href: "/salle/story", libelle: "Story Time", court: "Story", phrase: "Les tablées, en photo", photo: "/demo/gens/6210508.jpg" },
  { href: "/salle/repas", libelle: "Repas", court: "Repas", phrase: "Chercher un plat, lire ce qu’on en pense", photo: "/ambiance/assiette.jpg" },
  { href: "/salle/infos", libelle: "Infos", court: "Infos", phrase: "Horaires, adresse, WhatsApp", photo: "/ambiance/table.jpg" },
] as const;
export type Rubriques = typeof RUBRIQUES | typeof RUBRIQUES_SALLE;
