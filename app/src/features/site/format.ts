import type { Horaire, Restaurant } from "@/domain/types";

const nombre = new Intl.NumberFormat("fr-FR");
export const prix = (fcfa: number) => `${nombre.format(fcfa)}\u00a0FCFA`;
export const pluriel = (n: number, mot: string, plus = `${mot}s`) => `${nombre.format(n)}\u00a0${n > 1 ? plus : mot}`;

const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
export const nomJour = (j: number) => JOURS[j];
export const heure = (h: string) => h.replace(":", "\u00a0h\u00a0").replace(/\u00a0h\u00a000$/, "\u00a0h");

const dateFr = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Africa/Ouagadougou" });
const dateAnFr = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Ouagadougou" });
const moisFr = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "Africa/Ouagadougou" });
const heureFr = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Ouagadougou" });
export const dateCourte = (iso: string) => dateFr.format(new Date(iso));
export const dateLongue = (iso: string) => dateAnFr.format(new Date(iso));
export const moisAnnee = (iso: string) => moisFr.format(new Date(iso));
export const heureDe = (iso: string) => heureFr.format(new Date(iso)).replace(":", "\u00a0h\u00a0");

export function ilYa(iso: string, maintenant: string) {
  const minutes = Math.max(0, Math.floor((Date.parse(maintenant) - Date.parse(iso)) / 60_000));
  if (minutes < 2) return "à l’instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  if (minutes < 24 * 60) return `il y a ${Math.floor(minutes / 60)} h`;
  const jours = Math.floor(minutes / 1440);
  if (jours === 1) return "hier";
  if (jours < 7) return `il y a ${jours} jours`;
  if (jours < 30) return `il y a ${pluriel(Math.floor(jours / 7), "semaine")}`;
  return `le ${dateCourte(iso)}`;
}

/** Ouvert maintenant ? (Ouagadougou = UTC, pas d'heure d'été.) */
export function etatOuverture(horaires: Horaire[], maintenant: string): { ouvert: boolean; texte: string } {
  const d = new Date(maintenant);
  const minutes = d.getUTCHours() * 60 + d.getUTCMinutes();
  const enMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const du = (jour: number) => horaires.find((x) => x.jour === jour);
  // Une fermeture plus petite que l'ouverture tombe le lendemain : la soirée d'hier peut durer encore.
  const hier = du((d.getUTCDay() + 6) % 7);
  if (hier && !("ferme" in hier) && enMinutes(hier.fermeture) <= enMinutes(hier.ouverture) && minutes < enMinutes(hier.fermeture)) return { ouvert: true, texte: `Ouvert jusqu’à ${heure(hier.fermeture)}` };
  const h = du(d.getUTCDay());
  if (!h || "ferme" in h) return { ouvert: false, texte: `Fermé le ${nomJour(d.getUTCDay())}` };
  if (minutes < enMinutes(h.ouverture)) return { ouvert: false, texte: `Ouvre à ${heure(h.ouverture)}` };
  if (minutes >= enMinutes(h.fermeture) && enMinutes(h.fermeture) > enMinutes(h.ouverture)) return { ouvert: false, texte: "Fermé pour ce soir" };
  return { ouvert: true, texte: `Ouvert jusqu’à ${heure(h.fermeture)}` };
}

export const lienItineraire = (r: Pick<Restaurant, "coordonnees">) => `https://www.google.com/maps/dir/?api=1&destination=${r.coordonnees.lat},${r.coordonnees.lng}`;
export const lienWhatsApp = (r: Pick<Restaurant, "whatsapp" | "nom">) => `https://wa.me/${r.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Bonjour ${r.nom}, `)}`;
export const telephoneLisible = (t: string) => t.replace(/^\+226(\d{2})(\d{2})(\d{2})(\d{2})$/, "+226 $1 $2 $3 $4");
export const initiales = (nom: string) => nom.replace(/^(Le|La|Les|L['’])\s*/i, "").split(/\s+/).filter((m) => m.length > 2 || /^[A-ZÀ-Ý]\.?$/.test(m)).slice(0, 2).map((m) => m[0]).join("").toUpperCase() || nom.slice(0, 1).toUpperCase();
