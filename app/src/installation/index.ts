import { laTerrasse } from "./la-terrasse";
import { leVerger } from "./le-verger";
import type { Installation } from "./type";

const INSTALLATIONS: Record<string, Installation> = { "le-verger": leVerger, "la-terrasse": laTerrasse };

/** Le restaurant de CETTE installation. Un identifiant inconnu doit arrêter la construction, pas passer inaperçu. */
function choisir(): Installation {
  const id = process.env.NEXT_PUBLIC_INSTALLATION || "le-verger";
  const i = INSTALLATIONS[id];
  if (!i) throw new Error(`Installation inconnue : ${id}`);
  return i;
}
export const installation = choisir();
export type { Installation } from "./type";
