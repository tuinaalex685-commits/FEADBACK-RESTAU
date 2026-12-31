"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { authentifier, cookie, COOKIES, poserSession, type Session } from "@/donnees/connexion";
import { identifier } from "@/donnees/identifier";
import { JETON, monJeton, operer, opererUn, refus, type Resultat, SLUG, texte } from "@/donnees/ecrire";
import type { Gain } from "@/features/visite/type";

export type Saisie = { nouveau: boolean; nom: string; email: string; motDePasse: string };

/** Crée ou retrouve le compte, puis y met les points de la visite en cours : celle du QR ouvert, ou celle du dernier avis laissé ici. */
export async function entrer(s: Saisie, jetonOuvert?: string): Promise<Resultat<Gain | null>> {
  const nom = texte(s.nom, 40);
  if (s.nouveau && (nom.length < 2 || !/\p{L}/u.test(nom))) return refus("Indiquez le nom à afficher, entre 2 et 40 lettres.");
  const r = await identifier(s, { nom });
  if (!r.ok) return r;
  return accueillir(r.valeur, nom, jetonOuvert);
}

async function accueillir(session: Session, nom: string, jetonOuvert?: string): Promise<Resultat<Gain | null>> {
  const acces = session.access_token;
  const ouvert = await operer("ouvrir_mon_compte", { p_nom: nom || texte(session.user?.user_metadata?.nom, 40) || "Client" }, acces);
  if (!ouvert.ok) return ouvert;
  const boite = await cookies();
  poserSession(boite, session);
  const [jetonAvis, cle] = (boite.get(COOKIES.avis)?.value ?? "").split(".");
  const jeton = jetonOuvert && JETON.test(jetonOuvert) ? jetonOuvert : jetonAvis;
  if (!JETON.test(jeton)) return { ok: true, valeur: null };
  const v = await opererUn<{ points_gagnes: number; solde: number }>("confirmer_visite", { p_jeton: jeton, p_cle: jeton === jetonAvis ? cle : null }, acces);
  if (jeton === jetonAvis) boite.set(COOKIES.avis, "", cookie(0));
  // Le compte est ouvert de toute façon : un QR expiré explique l'absence de points, il n'annule pas la connexion.
  return { ok: true, valeur: v.ok ? { points: v.valeur.points_gagnes, solde: v.valeur.solde } : { points: 0, solde: 0, note: v.erreur } };
}

export async function sortir() {
  const jeton = await monJeton();
  if (jeton) await authentifier("logout?scope=local", {}, jeton);
  poserSession(await cookies(), null);
  revalidatePath("/compte");
}

export async function changerNom(nom: string): Promise<Resultat> {
  const r = await operer("changer_mon_nom", { p_nom: texte(nom, 60) });
  if (r.ok) revalidatePath("/compte");
  return r;
}

export async function supprimerAvis(id: string, slug: string): Promise<Resultat> {
  const r = await operer("supprimer_ma_publication", { p_type: "avis", p_id: String(id) });
  if (r.ok) for (const page of ["/compte", "/commentaires", "/", ...(SLUG.test(slug) ? [`/r/${slug}`, `/r/${slug}/avis`] : [])]) revalidatePath(page);
  return r;
}

export async function contesterRetrait(id: string, motif: string): Promise<Resultat> {
  const r = await operer("signaler_a_tablepulse", { p_type: "avis", p_id: String(id), p_motif: texte(motif, 500) });
  if (r.ok) revalidatePath("/compte");
  return r;
}

export async function supprimerCompte(): Promise<Resultat> {
  const r = await operer("supprimer_mon_compte", {});
  if (!r.ok) return r;
  poserSession(await cookies(), null);
  revalidatePath("/compte");
  return r;
}
