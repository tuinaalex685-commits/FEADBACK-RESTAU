import type { Note } from "./types";

/** Cinq mots à la place des étoiles (demande du fondateur). La valeur 1 à 5 reste interne. */
export const APPRECIATIONS: { note: Note; mot: string }[] = [
  { note: 1, mot: "Décevant" },
  { note: 2, mot: "Moyen" },
  { note: 3, mot: "Correct" },
  { note: 4, mot: "Bon" },
  { note: 5, mot: "Excellent" },
];
export const motDe = (n: Note) => APPRECIATIONS[n - 1].mot;

/** Seuls motifs acceptés pour retirer un contenu : un avis négatif n'en fait pas partie. */
export const MOTIFS_RETRAIT = [
  "Insulte ou menace",
  "Donnée personnelle visible",
  "Personne photographiée sans accord",
  "Contenu sans rapport avec le repas",
  "Publicité ou contenu répété",
] as const;
