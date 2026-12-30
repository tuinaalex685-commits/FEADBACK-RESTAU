import type { Horaire } from "./types";

/** Un gérant peut écrire dans la base sans passer par nos écrans : une valeur mal formée ne doit jamais casser une page commune. */
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
const heure = (h: unknown) => typeof h === "string" && HEURE.test(h);

export function horairesSurs(brut: unknown): Horaire[] {
  if (!Array.isArray(brut)) return [];
  const vus = new Set<number>();
  return brut.filter((h): h is Horaire => {
    if (!h || typeof h !== "object" || !Number.isInteger(h.jour) || h.jour < 0 || h.jour > 6 || vus.has(h.jour)) return false;
    const bon = "ferme" in h ? h.ferme === true : heure(h.ouverture) && heure(h.fermeture);
    if (bon) vus.add(h.jour);
    return bon;
  });
}

/** Seules nos propres images : une adresse extérieure ferait échouer l'affichage, et suivrait les visiteurs. */
export const photoSure = (p: unknown): string | null => (typeof p === "string" && /^\/[\w-][\w./-]*$/.test(p) && !p.includes("..") ? p : null);
