/** Les fils communs à tous les restaurants. */
export const RUBRIQUES = [
  { href: "/commentaires", libelle: "Commentaires", court: "Avis", phrase: "Ce que disent ceux qui ont mangé" },
  { href: "/story", libelle: "Story Time", court: "Story", phrase: "Les tablées, en photo" },
  { href: "/repas", libelle: "Repas", court: "Repas", phrase: "Une envie ? Voyez qui la prépare, et à quel prix" },
  { href: "/restaurants", libelle: "Restaurants", court: "Restos", phrase: "Leur menu, leurs prix, leurs horaires" },
] as const;

/** Le parcours du QR, encore tenu par les données du navigateur : un seul restaurant (voir docs/CONTEXT.md). */
export const RUBRIQUES_SALLE = [
  { href: "/salle/commentaires", libelle: "Commentaires", court: "Avis", phrase: "Ce que disent ceux qui ont mangé ici" },
  { href: "/salle/story", libelle: "Story Time", court: "Story", phrase: "Les tablées, en photo" },
  { href: "/salle/repas", libelle: "Repas", court: "Repas", phrase: "Chercher un plat, lire ce qu’on en pense" },
  { href: "/salle/infos", libelle: "Infos", court: "Infos", phrase: "Horaires, adresse, WhatsApp" },
] as const;
export type Rubriques = typeof RUBRIQUES | typeof RUBRIQUES_SALLE;
