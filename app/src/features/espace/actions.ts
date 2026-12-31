"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authentifier, CLE_PUBLIABLE, poserSession, URL_BASE } from "@/donnees/connexion";
import { monJeton, operer, refus, type Resultat, SLUG, texte } from "@/donnees/ecrire";
import { identifier } from "@/donnees/identifier";
import type { Horaire } from "@/domain/types";

/** Tous les droits sont vérifiés par la base, qui retrouve le restaurant de la personne connectée. Rien ici ne dit lequel. */
const espace = () => revalidatePath("/mon-restaurant", "layout");
/** Refait tout de suite les pages publiques qui montrent ce restaurant. */
function publier(slug: string, partout = true) {
  espace();
  if (SLUG.test(slug)) for (const p of [`/r/${slug}`, `/r/${slug}/avis`]) revalidatePath(p);
  if (partout) for (const p of ["/", "/repas", "/restaurants"]) revalidatePath(p);
}
async function faire<T = undefined>(fonction: string, args: Record<string, unknown>, apres: () => void): Promise<Resultat<T>> {
  const r = await operer<T>(fonction, args);
  if (r.ok) apres();
  return r;
}
const entier = (x: unknown) => (typeof x === "number" && Number.isInteger(x) ? x : null);
const decimal = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : null);

export async function entrerRestaurant(s: { nouveau: boolean; email: string; motDePasse: string }): Promise<Resultat> {
  const r = await identifier(s);
  if (!r.ok) return r;
  poserSession(await cookies(), r.valeur);
  espace();
  return { ok: true, valeur: undefined };
}
export async function quitter() {
  const jeton = await monJeton();
  if (jeton) await authentifier("logout?scope=local", {}, jeton);
  poserSession(await cookies(), null);
  redirect("/mon-restaurant/entrer");
}
export const creerRestaurant = async (x: { nom: string; ville: string; quartier: string; telephone: string }) =>
  faire<string>("creer_restaurant", { p_nom: texte(x.nom, 90), p_ville: texte(x.ville, 60), p_quartier: texte(x.quartier, 60), p_telephone: texte(x.telephone, 30) }, espace);

/** Dépose une photo déjà réduite par le téléphone. On regarde le contenu, pas ce qu'il dit être. */
async function deposer(photo: string): Promise<Resultat<string>> {
  const [entete, corps] = photo.split(",", 2);
  const octets = entete === "data:image/jpeg;base64" && corps ? Buffer.from(corps, "base64") : null;
  if (!octets || octets.length > 1_400_000 || octets.length < 100 || octets[0] !== 0xff || octets[1] !== 0xd8 || octets[2] !== 0xff) return refus("Cette photo n’a pas pu être lue. Essayez-en une autre.");
  const jeton = await monJeton();
  const e = jeton && (await operer<{ id: string } | null>("mon_espace", {}, jeton));
  if (!e || !e.ok || !e.valeur) return refus("Votre connexion a expiré. Reconnectez-vous.");
  const chemin = `${e.valeur.id}/${randomUUID()}.jpg`;
  const r = await fetch(`${URL_BASE}/storage/v1/object/photos/${chemin}`, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(20_000), body: new Uint8Array(octets),
    headers: { apikey: CLE_PUBLIABLE, authorization: `Bearer ${jeton}`, "content-type": "image/jpeg", "cache-control": "max-age=31536000" },
  }).catch(() => null);
  if (r?.ok) return { ok: true, valeur: `/photos/${chemin}` };
  console.error(`Photo refusée : ${r?.status ?? "pas de réponse"}`);
  return refus("La photo n’est pas partie. Vérifiez votre connexion et réessayez.");
}
/** Une photo nouvelle arrive en contenu ; une photo déjà enregistrée, en adresse. */
async function photoEnregistree(p: unknown): Promise<Resultat<string | null>> {
  if (typeof p !== "string" || !p) return { ok: true, valeur: null };
  return p.startsWith("data:") ? deposer(p) : { ok: true, valeur: p.slice(0, 200) };
}

export type PlatSaisi = { id: string | null; categorie: string; nom: string; description: string; prix: number; photo: string | null };
export async function enregistrerPlat(slug: string, p: PlatSaisi): Promise<Resultat<string>> {
  const prix = entier(p.prix);
  if (prix === null) return refus("Indiquez le prix en FCFA, sans virgule.");
  const photo = await photoEnregistree(p.photo);
  if (!photo.ok) return photo;
  return faire<string>("enregistrer_plat", { p_id: p.id, p_categorie: p.categorie, p_nom: texte(p.nom, 90), p_description: texte(p.description, 400), p_prix: prix, p_photo: photo.valeur }, () => publier(slug));
}
export const servirPlat = async (slug: string, id: string, oui: boolean) => faire("servir_plat", { p_id: id, p_oui: oui === true }, () => publier(slug));
export const retirerPlat = async (slug: string, id: string) => faire("retirer_plat", { p_id: id }, () => publier(slug));
export const enregistrerCategorie = async (slug: string, id: string | null, nom: string) => faire<string>("enregistrer_categorie", { p_id: id, p_nom: texte(nom, 60) }, () => publier(slug, false));
export const monterCategorie = async (slug: string, id: string) => faire("monter_categorie", { p_id: id }, () => publier(slug, false));
export const supprimerCategorie = async (slug: string, id: string) => faire("supprimer_categorie", { p_id: id }, () => publier(slug, false));

export async function repondre(slug: string, id: string, reponse: string): Promise<Resultat> {
  const t = texte(reponse, 600);
  return t.length < 2 ? refus("Écrivez votre réponse.") : faire("repondre", { p_avis: id, p_texte: t }, () => publier(slug, false));
}
export const signalerAvis = async (id: string, motif: string) => faire("signaler_avis", { p_avis: id, p_motif: texte(motif, 200) }, espace);
export const suivreMessage = async (id: string, statut: string, note: string) => faire("suivre_message", { p_id: id, p_statut: texte(statut, 20), p_note: texte(note, 300) || null }, espace);

export type CadeauSaisi = { id: string | null; nom: string; description: string; points: number; fin_le: string | null; stock: number | null; actif: boolean };
export const enregistrerCadeau = async (slug: string, c: CadeauSaisi) => faire<string>("enregistrer_recompense", {
  p_id: c.id, p_nom: texte(c.nom, 70), p_description: texte(c.description, 200), p_points: entier(c.points), p_fin: typeof c.fin_le === "string" && /^\d{4}-\d\d-\d\d$/.test(c.fin_le) ? c.fin_le : null, p_stock: entier(c.stock), p_actif: c.actif === true,
}, () => publier(slug, false));
export const offrirCadeau = async (client: string, cadeau: string) => faire<string>("attribuer_recompense", { p_client: client, p_recompense: cadeau }, espace);

export type FicheSaisie = { accroche: string; description: string; ville: string; quartier: string; adresse: string; lat: number | null; lng: number | null; telephone: string; whatsapp: string; horaires: Horaire[]; points: number };
export const enregistrerFiche = async (slug: string, f: FicheSaisie) => faire("enregistrer_fiche", {
  p_accroche: texte(f.accroche, 140), p_description: texte(f.description, 1200), p_ville: texte(f.ville, 60), p_quartier: texte(f.quartier, 60), p_adresse: texte(f.adresse, 160),
  p_lat: decimal(f.lat), p_lng: decimal(f.lng), p_telephone: texte(f.telephone, 30), p_whatsapp: texte(f.whatsapp, 30), p_horaires: Array.isArray(f.horaires) ? f.horaires.slice(0, 7) : [], p_points: entier(f.points),
}, () => publier(slug));
export async function changerPhoto(slug: string, photo: string | null): Promise<Resultat> {
  const p = await photoEnregistree(photo);
  return p.ok ? faire("changer_photo", { p_photo: p.valeur }, () => publier(slug)) : p;
}
/** La clé n'est montrée qu'ici, une fois : la base n'en garde que l'empreinte. */
export const ouvrirSalle = async () => faire<string>("ouvrir_service", {}, espace);
export const fermerSalle = async () => faire("fermer_service", {}, espace);

/** TablePulse seulement : la base le vérifie. */
export async function validerRestaurant(slug: string, id: string, prolonger: boolean): Promise<Resultat<string>> {
  return faire<string>(prolonger ? "prolonger_essai" : "activer_essai", { p_restaurant: id }, () => {
    publier(slug);
    revalidatePath("/restaurants/[ville]", "page");
    revalidatePath("/administration");
  });
}
