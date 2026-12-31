"use server";

import { revalidatePath } from "next/cache";
import { operer, refus, type Resultat, texte } from "@/donnees/ecrire";

/** Aucun droit n'est décidé ici : chaque fonction de la base vérifie elle-même que c'est TablePulse. */
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const inconnu = refus("Cette ligne est introuvable. Rechargez la page.");
const montant = (x: unknown) => { const n = Number(texte(x, 20).replace(/[\s.]/g, "")); return Number.isInteger(n) && n > 0 && n <= 100_000_000 ? n : null; };
const jour = (x: unknown) => (typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x) ? x : null);

async function faire(fonction: string, args: Record<string, unknown>, public_ = false): Promise<Resultat> {
  const r = await operer<unknown>(fonction, args);
  if (!r.ok) return r;
  revalidatePath("/administration", "layout");
  // Un restaurant paraît ou disparaît partout à la fois : accueil, recherche, villes, sa page et celles de ses plats.
  if (public_) revalidatePath("/(plateforme)", "layout");
  return { ok: true, valeur: undefined };
}

export const activer = async (id: string) => (UUID.test(id) ? faire("activer_essai", { p_restaurant: id }, true) : inconnu);
export const prolonger = async (id: string) => (UUID.test(id) ? faire("prolonger_essai", { p_restaurant: id }, true) : inconnu);
export const suspendre = async (id: string, motif: string) => (UUID.test(id) ? faire("suspendre_restaurant", { p_restaurant: id, p_suspendre: true, p_motif: texte(motif, 200) }, true) : inconnu);
export const retablir = async (id: string) => (UUID.test(id) ? faire("suspendre_restaurant", { p_restaurant: id, p_suspendre: false }, true) : inconnu);
export const noter = async (id: string, note: string) => (UUID.test(id) ? faire("noter_restaurant", { p_restaurant: id, p_texte: texte(note, 1000) }) : inconnu);

export async function encaisser(restaurant: string, x: { id: string; montant: string; mois: number; moyen: string; le: string }) {
  if (!UUID.test(restaurant) || !UUID.test(x.id)) return inconnu;
  return faire("enregistrer_paiement", { p_id: x.id, p_restaurant: restaurant, p_montant: montant(x.montant), p_mois: Number.isInteger(x.mois) ? x.mois : null, p_moyen: texte(x.moyen, 20), p_date: jour(x.le) }, true);
}
export const annulerPaiement = async (id: string) => (UUID.test(id) ? faire("annuler_paiement", { p_id: id }, true) : inconnu);
export async function depenser(x: { id: string; libelle: string; categorie: string; montant: string; le: string }) {
  return UUID.test(x.id) ? faire("enregistrer_depense", { p_id: x.id, p_libelle: texte(x.libelle, 100), p_categorie: texte(x.categorie, 20), p_montant: montant(x.montant), p_date: jour(x.le) }) : inconnu;
}
export const annulerDepense = async (id: string) => (UUID.test(id) ? faire("annuler_depense", { p_id: id }) : inconnu);

export async function trancher(type: "avis" | "story", id: string, garder: boolean, motif: string) {
  return UUID.test(id) && (type === "avis" || type === "story") ? faire("trancher_signalement", { p_type: type, p_id: id, p_en_ligne: garder === true, p_motif: texte(motif, 200) || null }, true) : inconnu;
}
