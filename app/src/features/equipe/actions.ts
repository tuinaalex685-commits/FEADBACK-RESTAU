"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { cookie, COOKIES } from "@/donnees/connexion";
import { JETON, operer, opererUn, refus, type Resultat, texte } from "@/donnees/ecrire";
import type { Salle } from "./type";

/** La clé de la salle reste dans un cookie que la page ne peut pas lire. La base la vérifie à chaque appel. */
const cle = async () => (await cookies()).get(COOKIES.salle)?.value ?? null;

export async function ouvrirSalle(secret: string): Promise<Resultat> {
  const r = JETON.test(secret) ? await operer<Salle>("lire_service", { p_cle: secret }) : refus("");
  if (!r.ok) return refus("Ce lien ne marche plus. Demandez le nouveau au responsable.");
  (await cookies()).set(COOKIES.salle, secret, cookie(365));
  revalidatePath("/equipe");
  return { ok: true, valeur: undefined };
}

export async function quitterSalle() {
  (await cookies()).set(COOKIES.salle, "", cookie(0));
  revalidatePath("/equipe");
}

export type TicketSaisi = { table: string; couverts: number; plats: { plat_id: string; quantite: number }[]; depense: number | null };
export async function creerTicket(t: TicketSaisi): Promise<Resultat<{ id: string; jeton: string }>> {
  const table = String(t.table).trim();
  if (!/^[A-Za-z0-9]{1,6}$/.test(table)) return refus("Le nom de la table : 6 lettres ou chiffres au plus, sans espace.");
  if (!Number.isInteger(t.couverts) || t.couverts < 1 || t.couverts > 30) return refus("Entre 1 et 30 personnes.");
  if (!Array.isArray(t.plats) || !t.plats.length) return refus("Choisissez au moins un plat servi.");
  const r = await opererUn<{ experience_id: string; jeton: string }>("creer_ticket", {
    p_table: table, p_couverts: t.couverts, p_plats: t.plats.slice(0, 41).map((p) => ({ plat_id: String(p.plat_id), quantite: Number(p.quantite) })),
    p_depense: Number.isInteger(t.depense) && t.depense! >= 0 && t.depense! <= 100_000_000 ? t.depense : null, p_cle: await cle(),
  });
  if (!r.ok) return r;
  revalidatePath("/equipe");
  return { ok: true, valeur: { id: r.valeur.experience_id, jeton: r.valeur.jeton } };
}

export async function annulerTicket(id: string): Promise<Resultat> {
  const r = await operer("annuler_ticket", { p_experience: String(id), p_cle: await cle() });
  if (r.ok) revalidatePath("/equipe");
  return r;
}

export const refaireQr = async (id: string): Promise<Resultat<string>> => operer<string>("refaire_qr", { p_experience: String(id), p_cle: await cle() });

export const validerCadeau = async (code: string): Promise<Resultat<{ recompense: string; client: string }>> => opererUn("utiliser_recompense", { p_code: texte(code, 20), p_cle: await cle() });
