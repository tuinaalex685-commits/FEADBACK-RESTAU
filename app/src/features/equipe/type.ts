/** L'écran de la salle (`lire_service`). `reponses` : les personnes de la table déjà comptées. */
export type TicketSalle = { id: string; numero: number; table: string; couverts: number; servie_le: string; expire_le: string; annule: boolean; reponses: number; plats: { nom: string; quantite: number }[] };
export type Salle = { nom: string; slug: string; actif: boolean; menu: { nom: string; plats: { id: string; nom: string }[] }[]; tickets: TicketSalle[] };
