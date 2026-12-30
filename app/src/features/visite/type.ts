/** Ce que la base dit d'un QR (`lire_visite`). `moi` : la personne qui tient ce téléphone. */
export type Visite = {
  statut: "ouverte" | "expiree" | "annulee" | "complete";
  restaurant: { id: string; nom: string; slug: string; points_par_visite: number };
  table: string; servie_le: string; expire_le: string; places: number;
  moi: { compte: boolean; confirmee: boolean; avis: boolean; maison: boolean };
  plats: { id: string; nom: string; photo: string | null; quantite: number }[];
};
/** Les points d'une visite confirmée. `note` : pourquoi il n'y en a pas de nouveaux, s'il faut le dire. */
export type Gain = { points: number; solde: number; note?: string };
