import type { Horaire, Restaurant } from "@/domain/types";

const nombre = new Intl.NumberFormat("fr-FR");
export const prix = (fcfa: number) => `${nombre.format(fcfa)}\u00a0FCFA`;
export const note = (n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
export const nomJour = (j: number) => JOURS[j];
export const heure = (h: string) => h.replace(":", "\u00a0h\u00a0").replace(/\u00a0h\u00a000$/, "\u00a0h");

export function dateCourte(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Africa/Ouagadougou" }).format(new Date(iso));
}

/** « il y a 3 jours », calculé par rapport à l'aujourd'hui de la source (figé en démo). */
export function ilYa(iso: string, maintenant: string) {
  const jours = Math.round((Date.parse(maintenant) - Date.parse(iso)) / 86_400_000);
  if (jours <= 0) return "aujourd'hui";
  if (jours === 1) return "hier";
  if (jours < 7) return `il y a ${jours} jours`;
  if (jours < 30) return `il y a ${Math.round(jours / 7)} semaine${jours >= 14 ? "s" : ""}`;
  return `en ${dateCourte(iso).split(" ")[1]}`;
}

/** Ouvert maintenant ? (fuseau de Ouagadougou = UTC, pas d'heure d'été). */
export function etatOuverture(horaires: Horaire[], maintenant: string): { ouvert: boolean; texte: string } {
  const d = new Date(maintenant);
  const h = horaires.find((x) => x.jour === d.getUTCDay());
  const minutes = d.getUTCHours() * 60 + d.getUTCMinutes();
  if (!h || "ferme" in h) return { ouvert: false, texte: `Fermé le ${nomJour(d.getUTCDay())}` };
  const [ho, mo] = h.ouverture.split(":").map(Number);
  const [hf, mf] = h.fermeture.split(":").map(Number);
  if (minutes < ho * 60 + mo) return { ouvert: false, texte: `Ouvre à ${heure(h.ouverture)}` };
  if (minutes >= hf * 60 + mf) return { ouvert: false, texte: "Fermé pour ce soir" };
  return { ouvert: true, texte: `Ouvert jusqu'à ${heure(h.fermeture)}` };
}

export const cleTheme = (r: Pick<Restaurant, "id">) => r.id.replace(/^r-/, "");

export const lienItineraire = (r: Pick<Restaurant, "coordonnees">) =>
  `https://www.google.com/maps/dir/?api=1&destination=${r.coordonnees.lat},${r.coordonnees.lng}`;
