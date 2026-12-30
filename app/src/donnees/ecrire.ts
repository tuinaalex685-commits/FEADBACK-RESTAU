import "server-only";
import { cookies } from "next/headers";
import { CLE_PUBLIABLE, COOKIES, perime, URL_BASE } from "./connexion";

export type Resultat<T = undefined> = { ok: true; valeur: T } | { ok: false; erreur: string };
export const refus = (erreur: string): { ok: false; erreur: string } => ({ ok: false, erreur });

/** La personne connectée, si sa session est encore bonne. `proxy.ts` l'a déjà renouvelée au besoin. */
export async function monJeton() {
  const acces = (await cookies()).get(COOKIES.acces)?.value;
  return acces && !perime(acces, 0) ? acces : undefined;
}

/**
 * Appelle une opération de la base au nom de la personne connectée, ou sans compte. Tous les contrôles sont dans la base :
 * ses refus (P0001) sont écrits pour être lus tels quels ; toute autre erreur va au journal, pas à l'écran.
 */
export async function operer<T = undefined>(fonction: string, args: Record<string, unknown>, jeton?: string): Promise<Resultat<T>> {
  const qui = jeton ?? (await monJeton());
  let r: Response;
  try {
    r = await fetch(`${URL_BASE}/rest/v1/rpc/${fonction}`, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(10_000), body: JSON.stringify(args),
      headers: { apikey: CLE_PUBLIABLE, "content-type": "application/json", ...(qui && { authorization: `Bearer ${qui}` }) },
    });
  } catch {
    return refus("Pas de réponse. Vérifiez votre connexion et réessayez.");
  }
  const texte = await r.text();
  if (r.ok) return { ok: true, valeur: (texte ? JSON.parse(texte) : undefined) as T };
  let e: { code?: string; message?: string } = {};
  try { e = JSON.parse(texte); } catch { /* réponse illisible : traitée comme une panne */ }
  if (e.code === "P0001" && e.message) return refus(e.message);
  if (r.status === 401) return refus("Votre connexion a expiré. Reconnectez-vous.");
  console.error(`Opération ${fonction} refusée : ${r.status} ${e.code ?? ""}`);
  return refus("Une erreur est survenue. Réessayez dans un instant.");
}

/** Une fonction qui rend une table répond par une liste : on en prend la première ligne. */
export async function opererUn<T>(fonction: string, args: Record<string, unknown>, jeton?: string): Promise<Resultat<T>> {
  const r = await operer<T[]>(fonction, args, jeton);
  return r.ok ? { ok: true, valeur: r.valeur[0] } : r;
}

export const texte = (x: unknown, max: number) => (typeof x === "string" ? x.trim().slice(0, max) : "");
export const JETON = /^[0-9a-f]{64}$/;
export const SLUG = /^[a-z0-9-]{1,60}$/;
