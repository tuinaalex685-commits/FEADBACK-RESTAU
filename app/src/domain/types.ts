/**
 * Types métier de TablePulse. Une installation = UN restaurant : aucune entité ne porte
 * d'identifiant de restaurant. Ces types préfigurent le futur schéma de base de données.
 * Montants en FCFA : entiers, jamais de décimales. Dates : chaînes ISO 8601 en UTC.
 */

export type Id = string;
export type DateIso = string;
/** Montant en francs CFA, entier. */
export type Fcfa = number;
/** Appréciation de 1 à 5, toujours affichée en mots (voir appreciations.ts). */
export type Note = 1 | 2 | 3 | 4 | 5;

type Jour = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type Horaire = { jour: Jour; ouverture: string; fermeture: string } | { jour: Jour; ferme: true };

export type Restaurant = {
  nom: string;
  accroche: string;
  description: string;
  quartier: string;
  ville: string;
  adresse: string;
  coordonnees: { lat: number; lng: number };
  telephone: string;
  whatsapp: string;
  horaires: Horaire[];
  /** Règle de fidélité propre au restaurant (D-20) : jamais codée en dur. */
  fidelite: RegleFidelite;
  theme: {
    accent: string;
    /** Accent lisible en texte sur fond clair (AA). */
    accentTexte: string;
    /** Couleur du texte posé sur l'accent (AA). */
    surAccent: string;
    /** Surlignage des mots-clés : assez clair pour garder le texte encre lisible. */
    surligne: string;
  };
};

/** D-20 : points par visite vérifiée uniquement, jamais liés à la note ou au ton d'un avis. */
export type RegleFidelite = { pointsParVisite: number; visitesRegulier: number; fenetreJours: number };

export type Categorie = { id: Id; nom: string; ordre: number };

export type CreditPhoto = { auteur: string; licence: string; source: string };

export type Plat = {
  id: Id;
  categorieId: Id;
  slug: string;
  nom: string;
  description: string;
  prix: Fcfa;
  photo: string | null;
  credit: CreditPhoto | null;
  disponible: boolean;
};

export type RoleMembre = "proprietaire" | "administrateur" | "responsable" | "serveur" | "moderateur";
export type Membre = { id: Id; nom: string; role: RoleMembre; actif: boolean };

/** Compte client. Le téléphone n'apparaît JAMAIS sur une page publique ni sur un profil. */
export type Client = {
  id: Id;
  nomAffichage: string;
  /** Photo de profil choisie par le client ; null : on affiche ses initiales. */
  avatar: string | null;
  telephone: string | null;
  /** Le client choisit si les autres membres connectés peuvent ouvrir son profil. */
  profilVisible: boolean;
  creeLe: DateIso;
};

export type LigneExperience = { platId: Id; quantite: number };

/**
 * Expérience = un service à une table, saisi par le personnel (D-03). C'est la preuve de consommation :
 * seuls ses plats peuvent être notés. `depense` n'existe que si le personnel l'a saisie (D-08).
 */
export type Experience = {
  id: Id;
  /** Numéro lisible, imprimé sur le ticket. */
  numero: number;
  table: string;
  /** Nombre de personnes à table : le QR accepte un avis par couvert. */
  couverts: number;
  serveurId: Id;
  servieLe: DateIso;
  lignes: LigneExperience[];
  depense: Fcfa | null;
  /** Clients qui ont scanné le QR et relié leur compte (plusieurs possibles à une même table). */
  clientIds: Id[];
  annulee: boolean;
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

export type PhotoAvis = { src: string; platId: Id | null; statut: StatutModeration };

/** Retrait : motif d'une liste fermée, affiché publiquement ; l'auteur peut contester une fois. */
export type Retrait = { motif: string; membreId: Id; le: DateIso; contestation: string | null };

/**
 * Avis public : l'expérience vérifiée est obligatoire, le compte ne l'est pas.
 * Les notes restent séparées et ne sont jamais fusionnées (D-04).
 */
export type Avis = {
  id: Id;
  experienceId: Id;
  clientId: Id | null;
  /** Nom choisi quand l'avis est laissé sans compte. */
  pseudo: string | null;
  notesPlats: NotePlat[];
  noteService: Note | null;
  noteAccueil: Note | null;
  noteGlobale: Note | null;
  recommande: boolean | null;
  commentaire: string | null;
  photos: PhotoAvis[];
  creeLe: DateIso;
  moderation: StatutModeration;
  retrait: Retrait | null;
  reponse: { texte: string; membreId: Id; le: DateIso } | null;
  /** Personnes qui ont aimé (compte, ou navigateur sans compte). Sans effet sur les points ni le classement. */
  likes: Id[];
};

export type StatutSignalement = "nouveau" | "en_cours" | "traite";

/** Signalement privé : possible sans compte, visible seulement du personnel autorisé (D-05). */
export type Signalement = {
  id: Id;
  experienceId: Id;
  clientId: Id | null;
  sujet: string;
  message: string;
  contact: string | null;
  creeLe: DateIso;
  statut: StatutSignalement;
  /** Notes internes de l'équipe, jamais visibles du client. */
  suivi: { texte: string; membreId: Id; le: DateIso }[];
};

/** Publication Story Time : 1 à 3 photos liées à une visite vérifiée, contrôlées avant publication. */
export type PublicationStory = {
  id: Id;
  clientId: Id;
  experienceId: Id;
  platId: Id | null;
  photos: string[];
  legende: string;
  creeLe: DateIso;
  moderation: StatutModeration;
  retrait: Retrait | null;
  likes: Id[];
};

export type TransactionPoints = {
  id: Id;
  clientId: Id;
  points: number;
  motif: "visite" | "utilisation_recompense" | "ajustement";
  detail: string;
  le: DateIso;
};

/** `points` : ce que la récompense retire au solde quand on l'attribue ; 0 = geste de la maison. */
export type Recompense = { id: Id; nom: string; description: string; points: number; actif: boolean };

/** Attribution décidée par le restaurant, jamais automatique (D-09). */
export type Attribution = {
  id: Id;
  clientId: Id;
  recompenseId: Id;
  motif: string;
  code: string;
  attribueLe: DateIso;
  utiliseLe: DateIso | null;
  statut: "attribuee" | "utilisee" | "expiree";
};

/** Signalement d'un contenu public par un visiteur (à ne pas confondre avec un signalement privé). */
export type SignalementContenu = {
  id: Id;
  cible: { type: "avis" | "story"; id: Id };
  motif: string;
  le: DateIso;
  statut: "a_traiter" | "conserve" | "retire";
};

/** Journal des actions du personnel : en ajout seul. */
export type LigneJournal = { id: Id; le: DateIso; membreId: Id; action: string; detail: string };
