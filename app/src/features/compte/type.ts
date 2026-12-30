/** Ce que la base rend pour « Mon compte » (`mon_compte`) : seulement ce qui appartient à la personne connectée. */
export type MonCompte = {
  nom: string;
  restaurants: { id: string; nom: string; slug: string; photo: string | null; visites: number; solde: number; valable_jusquau: string | null; recompenses: { nom: string; points: number }[] }[];
  cadeaux: { id: string; nom: string; restaurant: string; code: string; expire_le: string; utilisee_le: string | null }[];
  mouvements: { id: string; points: number; motif: string; detail: string; restaurant: string; le: string }[];
  avis: { id: string; restaurant: string; slug: string; le: string; commentaire: string | null; moderation: "publie" | "en_attente" | "retire"; motif: string | null; conteste: boolean; plats: string[] }[];
};
