import { normaliser } from "./recherche";

/** « Bobo-Dioulasso » devient « bobo-dioulasso » : l'adresse de la page d'une ville, la même que `ville_slug` en base. */
export const slugVille = (ville: string) => normaliser(ville).replaceAll(" ", "-");
