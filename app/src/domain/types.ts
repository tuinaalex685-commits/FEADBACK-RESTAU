/**
 * Types métier de TablePulse (TRD §3). Ils servent la maquette et préfigurent le futur schéma :
 * chaque entité rattachée à un restaurant porte `restaurantId` (isolation multi-tenant, D-13).
 * Montants en FCFA : entiers, jamais de décimales. Dates : chaînes ISO 8601 en UTC.
 */

export type Id = string;
export type DateIso = string;
/** Montant en francs CFA, entier. */
export type Fcfa = number;
/** Note de 1 à 5. */
export type Note = 1 | 2 | 3 | 4 | 5;

export type Horaire = { jour: 0 | 1 | 2 | 3 | 4 | 5 | 6; ouverture: string; fermeture: string } | { jour: 0 | 1 | 2 | 3 | 4 | 5 | 6; ferme: true };

export type Restaurant = {
  id: Id;
  slug: string;
  nom: string;
  accroche: string;
  description: string;
  quartier: string;
  ville: string;
  adresse: string;
  coordonnees: { lat: number; lng: number };
  whatsapp: string;
  horaires: Horaire[];
  /** Règle de fidélité propre au restaurant (D-20) : jamais codée en dur. */
  fidelite: RegleFidelite;
  /** Identité visuelle du site public (D-P4) : chaque restaurant a la sienne. */
  theme: {
    accent: string;
    /** Accent lisible en texte sur fond clair (AA). */
    accentTexte: string;
    /** Couleur du texte posé sur l'accent (AA). */
    surAccent: string;
    /** Surlignage des mots-clés : assez clair pour garder le texte encre lisible. */
    surligne: string;
    fond: string;
    encre: string;
  };
};

/** D-20 : points par visite vérifiée uniquement, jamais liés à la note ou au ton d'un avis. */
export type RegleFidelite = { pointsParVisite: number; visitesRegulier: number; fenetreJours: number };

export type Categorie = { id: Id; restaurantId: Id; nom: string; ordre: number };

export type CreditPhoto = { auteur: string; licence: "CC0" | "CC BY 4.0" | "CC BY-SA 4.0"; source: string };

export type Plat = {
  id: Id;
  restaurantId: Id;
  categorieId: Id;
  slug: string;
  nom: string;
  description: string;
  prix: Fcfa;
  photo: string | null;
  credit: CreditPhoto | null;
  disponible: boolean;
};

export type RoleMembre = "proprietaire" | "responsable" | "serveur" | "collaborateur";
export type Membre = { id: Id; restaurantId: Id; nom: string; role: RoleMembre };

/** Compte client : il appartient au client, pas à un restaurant (un client fréquente plusieurs restaurants). */
export type Client = {
  id: Id;
  nomAffichage: string;
  /** Photo de profil choisie par le client ; null : on affiche ses initiales. On ne peut pas ouvrir son profil (D-05). */
  avatar: string | null;
  creeLe: DateIso;
};

export type LigneExperience = { platId: Id; quantite: number };

/**
 * Expérience = un service à une table, saisi par le personnel (D-03). C'est la preuve de consommation :
 * seuls ses plats peuvent être notés. `depense` n'existe que si le personnel l'a saisie (D-08).
 */
export type Experience = {
  id: Id;
  restaurantId: Id;
  table: string;
  serveurId: Id;
  servieLe: DateIso;
  lignes: LigneExperience[];
  depense: Fcfa | null;
  /** Client rattaché une fois le QR scanné et le compte identifié ; null si personne ne s'est identifié. */
  clientId: Id | null;
};

export type Critere = "gout" | "presentation" | "quantite" | "temperature" | "fraicheur" | "rapportQualitePrix";

/** Note d'un plat dans un avis. `note` peut manquer : un commentaire seul ne change jamais la note (D-P7). */
export type NotePlat = {
  platId: Id;
  note: Note | null;
  criteres: Partial<Record<Critere, Note>>;
  commentaire: string | null;
};

export type StatutModeration = "publie" | "en_attente" | "retire";

/**
 * Avis public : compte et expérience vérifiée obligatoires (D-05). Les notes restent séparées
 * et ne sont jamais fusionnées (D-04).
 */
export type Avis = {
  id: Id;
  restaurantId: Id;
  experienceId: Id;
  clientId: Id;
  notesPlats: NotePlat[];
  noteService: Note | null;
  noteAccueil: Note | null;
  noteGlobale: Note | null;
  recommande: boolean | null;
  commentaire: string | null;
  creeLe: DateIso;
  moderation: StatutModeration;
  /** Comptes qui ont aimé ce commentaire sur le site public (cœur, façon réseau social). */
  likes: Id[];
};

export type StatutSignalement = "nouveau" | "en_cours" | "traite";

/** Signalement privé : possible sans compte, visible seulement du personnel autorisé (D-05). */
export type Signalement = {
  id: Id;
  restaurantId: Id;
  experienceId: Id;
  clientId: Id | null;
  message: string;
  contact: string | null;
  creeLe: DateIso;
  statut: StatutSignalement;
};

/** Publication Story Time : photo liée à une visite vérifiée, jointe à un avis ou publiée seule (D-28). */
export type PublicationStory = {
  id: Id;
  restaurantId: Id;
  clientId: Id;
  experienceId: Id;
  avisId: Id | null;
  platId: Id | null;
  photo: string;
  legende: string;
  creeLe: DateIso;
  moderation: StatutModeration;
  likes: Id[];
};

export type TransactionPoints = {
  id: Id;
  restaurantId: Id;
  clientId: Id;
  points: number;
  motif: "visite" | "utilisation_recompense" | "ajustement";
  statut: "en_attente" | "valide" | "annule";
  le: DateIso;
};

export type Recompense = { id: Id; restaurantId: Id; nom: string; description: string; actif: boolean };

/** Attribution décidée par le restaurant, jamais automatique (D-09). */
export type Attribution = {
  id: Id;
  restaurantId: Id;
  clientId: Id;
  recompenseId: Id;
  motif: string;
  attribueLe: DateIso;
  utiliseLe: DateIso | null;
  statut: "attribuee" | "utilisee" | "expiree";
};
