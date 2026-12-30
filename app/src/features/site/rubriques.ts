/** Les fils communs à tous les restaurants. */
export const RUBRIQUES = [
  { href: "/commentaires", libelle: "Commentaires", court: "Avis", phrase: "Ce que disent ceux qui ont mangé" },
  { href: "/story", libelle: "Story Time", court: "Story", phrase: "Les tablées, en photo" },
  { href: "/repas", libelle: "Repas", court: "Repas", phrase: "Une envie ? Voyez qui la prépare, et à quel prix" },
  { href: "/restaurants", libelle: "Restaurants", court: "Restos", phrase: "Leur menu, leurs prix, leurs horaires" },
] as const;
