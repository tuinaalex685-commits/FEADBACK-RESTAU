"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { cookie, COOKIES } from "@/donnees/connexion";
import { JETON, operer, opererUn, refus, type Resultat, SLUG, texte } from "@/donnees/ecrire";
import type { Gain } from "./type";

const note = (x: unknown) => (typeof x === "number" && [1, 2, 3, 4, 5].includes(x) ? x : null);
const QR_ILLISIBLE = refus("Ce QR n’est plus valable.");

export type AvisSaisi = { notes: { plat_id: string; note: number | null }[]; service: number | null; accueil: number | null; globale: number | null; recommande: boolean | null; commentaire: string; prenom: string };

/** L'avis part, puis les pages qui le montrent sont refaites tout de suite, sans attendre la minute de cache. */
export async function envoyerAvis(jeton: string, slug: string, a: AvisSaisi): Promise<Resultat<{ points: number }>> {
  if (!JETON.test(jeton)) return QR_ILLISIBLE;
  const r = await opererUn<{ points_gagnes: number; cle: string | null }>("envoyer_avis", {
    p_jeton: jeton, p_notes: Array.isArray(a.notes) ? a.notes.slice(0, 40).map((n) => ({ plat_id: String(n.plat_id), note: note(n.note) })) : [],
    p_service: note(a.service), p_accueil: note(a.accueil), p_globale: note(a.globale), p_recommande: typeof a.recommande === "boolean" ? a.recommande : null,
    p_commentaire: texte(a.commentaire, 600) || null, p_pseudo: texte(a.prenom, 30) || null,
  });
  if (!r.ok) return r;
  // Sans compte : cette clé prouvera que l'avis est bien de cette personne, si elle crée son compte dans la semaine.
  if (r.valeur.cle) (await cookies()).set(COOKIES.avis, `${jeton}.${r.valeur.cle}`, cookie(7));
  if (SLUG.test(slug)) for (const page of [`/r/${slug}`, `/r/${slug}/avis`, "/commentaires", "/"]) revalidatePath(page);
  return { ok: true, valeur: { points: r.valeur.points_gagnes } };
}

/** La visite donne les points, avec ou sans avis (D-47). */
export async function garderMesPoints(jeton: string): Promise<Resultat<Gain>> {
  if (!JETON.test(jeton)) return QR_ILLISIBLE;
  const r = await opererUn<{ points_gagnes: number; solde: number }>("confirmer_visite", { p_jeton: jeton });
  return r.ok ? { ok: true, valeur: { points: r.valeur.points_gagnes, solde: r.valeur.solde } } : r;
}

export async function prevenirDirection(jeton: string, m: { sujet: string; message: string; contact: string }): Promise<Resultat> {
  if (!JETON.test(jeton)) return QR_ILLISIBLE;
  return operer("ecrire_au_restaurant", { p_jeton: jeton, p_sujet: texte(m.sujet, 60), p_message: texte(m.message, 1000), p_contact: texte(m.contact, 80) || null });
}
