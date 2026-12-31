/** Ce que la base rend à l'administration (migration `administration`). */
export type Statut = "en_attente" | "essai" | "actif" | "expire" | "suspendu";
export const ETATS: Record<Statut, string> = { en_attente: "À activer", essai: "En essai", actif: "Abonné", expire: "Terminé", suspendu: "Suspendu" };
export const MOYENS: Record<string, string> = { especes: "Espèces", orange_money: "Orange Money", moov_money: "Moov Money", virement: "Virement", autre: "Autre" };
export const CATEGORIES: Record<string, string> = { site: "Site et outils", communication: "Communication", deplacement: "Déplacement", materiel: "Matériel", equipe: "Équipe", autre: "Autre" };

export type Attentes = { a_activer: number; signalements: number };
export type Mesure = "ticket" | "scan" | "avis" | "visite" | "client" | "restaurant" | "cadeau_utilise";
export type Point = { jour: string; ticket: number; avis: number; client: number };
export type Tableau = {
  jours: 7 | 30 | 90; statuts: Partial<Record<Statut, number>>; mesures: Partial<Record<Mesure, { n: number; avant: number }>>; courbe: Point[];
  parcours: { inscrits: number; menu: number; ouverts: number; ticket: number; abonnes: number };
  villes: { slug: string; nom: string; restaurants: number; tickets: number; avis: number }[]; choix_villes: { slug: string; nom: string }[];
  finissent: { id: string; nom: string; statut: Statut; fin: string }[];
};
export type Ligne = { id: string; nom: string; slug: string; photo: string | null; ville: string; quartier: string; telephone: string | null; le: string; statut: Statut; fin: string | null; plats: number; tickets: number };
export type Liste = { total: number; par_statut: Partial<Record<Statut, number>>; liste: Ligne[] };
export type Fiche = Omit<Ligne, "tickets"> & {
  adresse: string; whatsapp: string | null; visible: boolean; essai_fait: boolean; horaires: boolean; position: boolean; plats_photo: number; tickets: number; dernier_ticket: string | null;
  avis: number; clients: number; note: string; paye: number; journal: { id: string; action: string; detail: string; le: string }[];
};
export type Signalement = {
  type: "avis" | "story"; id: string; le: string; restaurant: string; slug: string; motifs: { origine: "visiteur" | "restaurant" | "auteur"; motif: string }[];
  contenu: { texte: string | null; nom: string | null; moderation: "publie" | "retire"; retrait: string | null; le: string; photo?: string | null };
};
export type Mois = { mois: string; recu: number; depense: number };
export type Argent = {
  mois: Mois[]; recu_total: number; depense_total: number; abonnes: number;
  paiements: { id: string; nom: string; montant: number; mois: number; moyen: string; le: string; annule: boolean }[];
  depenses: { id: string; nom: string; categorie: string; montant: number; le: string; annule: boolean }[];
};
