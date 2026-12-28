import type { Experience, Id, Plat } from "@/domain/types";

/**
 * Jeton du QR de DÉMONSTRATION : il décrit la visite (n° - table - couverts - serveur - heure - plats),
 * ce qui permet à un autre téléphone de l'ouvrir sans serveur. Il n'a rien de secret.
 * En production il sera remplacé par une valeur aléatoire que seul le serveur sait relier à la visite.
 */
export const VALIDITE_MS = 5 * 3_600_000;

export function encoderJeton(e: Experience, plats: Plat[], serveurs: Id[]): string {
  const lignes = e.lignes.map((l) => `${plats.findIndex((p) => p.id === l.platId)}x${l.quantite}`).join("_");
  return [e.numero, e.table, e.couverts, serveurs.indexOf(e.serveurId), Math.floor(Date.parse(e.servieLe) / 60_000).toString(36), lignes].join("-");
}

export function decoderJeton(jeton: string, plats: Plat[], serveurs: Id[]): Experience | null {
  const m = /^(\d{1,6})-([A-Za-z0-9]{1,6})-(\d{1,2})-(-?\d{1,3})-([0-9a-z]{4,8})-((?:\d{1,3}x\d{1,2}_?)+)$/.exec(jeton);
  if (!m) return null;
  const minutes = parseInt(m[5], 36);
  const lignes = m[6].split("_").filter(Boolean).flatMap((l) => {
    const [i, q] = l.split("x").map(Number);
    return plats[i] && q > 0 ? [{ platId: plats[i].id, quantite: q }] : [];
  });
  const couverts = Number(m[3]);
  if (!lignes.length || couverts < 1 || couverts > 30) return null;
  return {
    id: `e-${m[1]}`, numero: Number(m[1]), table: m[2], couverts, serveurId: serveurs[Number(m[4])] ?? serveurs[0], servieLe: new Date(minutes * 60_000).toISOString(),
    lignes, depense: null, clientIds: [], annulee: false,
  };
}

export const estExpire = (e: Experience, maintenant: string) => Date.parse(maintenant) - Date.parse(e.servieLe) > VALIDITE_MS;
