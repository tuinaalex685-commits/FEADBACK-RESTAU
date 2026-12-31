import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { monJeton, operer } from "@/donnees/ecrire";
import type { Espace } from "./type";

export const ENTREE = "/mon-restaurant/entrer";

/** Lit au nom du gérant connecté. La base refuse à toute autre personne : ici, on ne fait que la mener au bon écran. */
export async function lireMien<T>(fonction: string, args: Record<string, unknown> = {}): Promise<T> {
  if (!(await monJeton())) redirect(ENTREE);
  const r = await operer<T>(fonction, args);
  if (r.ok) return r.valeur;
  if (!(await monEspace())) redirect(ENTREE);
  throw new Error(`Espace illisible : ${fonction}`);
}

/** Une seule lecture par page, même si le cadre et son contenu la demandent. Nul : cette personne n'a pas de restaurant. */
export const monEspace = cache(async () => {
  const r = await operer<Espace | null>("mon_espace", {});
  if (!r.ok) throw new Error("Espace illisible");
  return r.valeur;
});
export async function exigerEspace() {
  if (!(await monJeton())) redirect(ENTREE);
  return (await monEspace()) ?? redirect(ENTREE);
}
