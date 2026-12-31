import type { Horaire, Note } from "@/domain/types";

/** Ce que la base rend à l'espace du restaurant (migration `espace_restaurant`). */
export type Espace = { id: string; nom: string; slug: string; photo: string | null; visible: boolean; statut: "en_attente" | "essai" | "actif" | "suspendu" | "expire"; fin: string | null; plats: number; adresse: boolean; horaires: boolean; recompenses: number; a_repondre: number; messages: number };
type Part = { bons: number; nombre: number };
export type Tableau = { tickets: number; scannes: number; avis: number; clients: number; revenus: number; service: Part; accueil: Part; plats: { id: string; nom: string; nombre: number; bons: number; decus: number }[] };
export type PlatGere = { id: string; nom: string; description: string; prix: number; photo: string | null; disponible: boolean };
export type CategorieGeree = { id: string; nom: string; plats: PlatGere[] };
export type AvisRecu = { id: string; nom: string; le: string; commentaire: string | null; service: Note | null; accueil: Note | null; globale: Note | null; recommande: boolean | null; reponse: string | null; signale: boolean; plats: { nom: string; note: Note }[] };
export type Message = { id: string; sujet: string; message: string; contact: string | null; statut: "nouveau" | "en_cours" | "traite"; le: string; table: string; suivi: { texte: string; le: string }[] };
export type ClientFidele = { id: string; nom: string; visites: number; derniere: string | null; solde: number; regulier: boolean };
export type Cadeau = { id: string; nom: string; description: string; points: number; actif: boolean; fin_le: string | null; stock: number | null; donnes: number };
export type Cadeaux = { points_par_visite: number; proposes: Cadeau[]; donnes: { id: string; nom: string; client: string; code: string; le: string; utilisee_le: string | null; expire_le: string }[] };
export type FicheGeree = { nom: string; slug: string; photo: string | null; accroche: string; description: string; ville: string; quartier: string; adresse: string; lat: number | null; lng: number | null; telephone: string | null; whatsapp: string | null; horaires: Horaire[]; points_par_visite: number; salle_ouverte_le: string | null };
export type AValider = { id: string; nom: string; slug: string; ville: string; quartier: string; telephone: string | null; le: string; statut: Espace["statut"]; plats: number };
