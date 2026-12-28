/** Rubriques du site public d'un restaurant (D-27), avec leur illustration 3D (Blender). */
export type Rubrique = {
  segment: string | null;
  libelle: string;
  /** Une phrase, montrée dans l'aperçu au survol et dans le menu plein écran. */
  phrase: string;
  illustration: "assiette" | "canari" | "polaroids" | "medaille" | "epingle";
};

export const RUBRIQUES: Rubrique[] = [
  { segment: null, libelle: "Accueil", phrase: "Ce que disent les clients, à chaud, après leur repas.", illustration: "assiette" },
  { segment: "story", libelle: "Story Time", phrase: "Les photos des clients, prises sur place.", illustration: "polaroids" },
  { segment: "plats", libelle: "Plats aimés", phrase: "Les plats qui récoltent le plus de cœurs et de commentaires.", illustration: "medaille" },
  { segment: "infos", libelle: "Infos", phrase: "Horaires, adresse, et comment nous écrire.", illustration: "epingle" },
];

export const hrefRubrique = (slug: string, segment: string | null) => (segment ? `/r/${slug}/${segment}` : `/r/${slug}`);

/** Clé de l'illustration propre au restaurant (les rendus existent dans les deux couleurs). */
export const imageRubrique = (cleTheme: string, r: Rubrique) => `/demo/3d/${r.illustration}-${cleTheme}.webp`;
