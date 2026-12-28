import type { Etat } from "@/magasin/type";
import { pluriel } from "./format";

/** Ce que le solde permet déjà, ou ce qui manque pour la prochaine récompense. */
export function prochaine(e: Etat, solde: number): { phrase: string; cible: number | null; nom: string | null } {
  const r = e.recompenses.filter((x) => x.actif && x.points > 0).sort((a, b) => a.points - b.points);
  const suivante = r.find((x) => x.points > solde);
  if (suivante) return { phrase: `Encore ${pluriel(suivante.points - solde, "point")} pour «\u00a0${suivante.nom}\u00a0».`, cible: suivante.points, nom: suivante.nom };
  return { phrase: r.length ? "Vous avez assez de points pour toutes nos récompenses. Demandez au serveur." : "Vos points sont gardés pour la suite.", cible: null, nom: null };
}
