import type { Categorie, Plat, Recompense, Restaurant, RoleMembre } from "@/domain/types";

/**
 * Tout ce qui change d'un restaurant à l'autre. Un nouveau client = un nouveau fichier de ce type,
 * choisi par la variable NEXT_PUBLIC_INSTALLATION. Le reste du code est commun.
 */
export type Installation = {
  id: string;
  /** true : contenus d’exemple. Le site reste alors invisible des moteurs de recherche. */
  demo: boolean;
  restaurant: Restaurant;
  categories: Categorie[];
  plats: Plat[];
  equipe: { nom: string; role: RoleMembre }[];
  recompenses: Recompense[];
  /** Le serveur saisit-il le montant ? Sinon la valeur des clients reste « indisponible » (D-10). */
  saisitDepense: boolean;
};
