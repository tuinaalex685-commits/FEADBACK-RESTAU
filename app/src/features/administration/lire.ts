import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { monJeton, operer } from "@/donnees/ecrire";
import type { Attentes } from "./type";

/** La base ne répond qu'à TablePulse. Pour toute autre personne, ces pages n'existent pas. */
export const exigerAdmin = cache(async () => {
  if (!(await monJeton())) redirect("/compte");
  const r = await operer<Attentes | null>("mon_administration", {});
  if (!r.ok) throw new Error("Administration illisible");
  return r.valeur ?? notFound();
});
export async function lireAdmin<T>(fonction: string, args: Record<string, unknown> = {}): Promise<T> {
  await exigerAdmin();
  const r = await operer<T>(fonction, args);
  if (!r.ok) throw new Error(`Administration illisible : ${fonction}`);
  return r.valeur;
}
/** Un paramètre d'adresse : une seule valeur, courte. */
export const un = (x: string | string[] | undefined, max = 60) => (typeof x === "string" ? x.slice(0, max) : "");
