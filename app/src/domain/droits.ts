import type { RoleMembre } from "./types";

export type Droit = "service" | "repondre" | "moderer" | "signalements" | "plats" | "clients" | "statistiques" | "equipe" | "reglages" | "journal";

const TOUT: Droit[] = ["service", "repondre", "moderer", "signalements", "plats", "clients", "statistiques", "equipe", "reglages", "journal"];

/**
 * Qui peut faire quoi. Dans cette version, ces règles pilotent l'affichage ;
 * le serveur devra les revérifier à chaque action (jamais de confiance dans le navigateur).
 */
export const DROITS: Record<RoleMembre, Droit[]> = {
  proprietaire: TOUT,
  administrateur: TOUT.filter((d) => d !== "reglages"),
  responsable: ["service", "repondre", "moderer", "signalements", "plats", "clients", "statistiques"],
  serveur: ["service"],
  moderateur: ["repondre", "moderer"],
};

export const peut = (role: RoleMembre, droit: Droit) => DROITS[role].includes(droit);

export const NOM_ROLE: Record<RoleMembre, string> = {
  proprietaire: "Propriétaire",
  administrateur: "Administrateur",
  responsable: "Responsable",
  serveur: "Serveur",
  moderateur: "Modérateur",
};

/** Seul le propriétaire nomme un administrateur ; personne ne modifie le propriétaire. */
export function peutGererRole(acteur: RoleMembre, cible: RoleMembre) {
  if (cible === "proprietaire") return false;
  if (cible === "administrateur") return acteur === "proprietaire";
  return peut(acteur, "equipe");
}
