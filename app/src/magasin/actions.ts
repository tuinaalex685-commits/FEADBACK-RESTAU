"use client";

import { CODE_EQUIPE } from "@/demo/code";
import { peut, peutGererRole, type Droit } from "@/domain/droits";
import type { Avis, Client, Fcfa, Id, LigneExperience, Membre, Note, NotePlat, Plat, Recompense, Restaurant, RoleMembre, StatutSignalement } from "@/domain/types";
import { decoderJeton, estExpire } from "./jeton";
import { lireEtat, muter, StockagePlein } from "./magasin";
import type { Etat } from "./type";

/**
 * TOUTES les écritures de l'application. Elles sont asynchrones et renvoient un résultat explicite :
 * le jour du back-end, seul leur contenu change (appel au serveur), pas les écrans.
 * Les contrôles d'ici améliorent l'usage ; ils ne protègent rien, le serveur devra les refaire.
 */
export type Resultat<T = undefined> = { ok: true; valeur: T } | { ok: false; erreur: string };
const ok = <T,>(valeur: T): Resultat<T> => ({ ok: true, valeur });
const non = (erreur: string): Resultat<never> => ({ ok: false, erreur });

const iso = () => new Date().toISOString();
const nouvelId = (p: string) => `${p}-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

function enregistrer<T>(f: (e: Etat) => Etat, valeur: T): Resultat<T> {
  try {
    muter(f);
    return ok(valeur);
  } catch (err) {
    if (err instanceof StockagePlein) return non("La mémoire de ce navigateur est pleine. Retirez une photo, puis réessayez.");
    throw err;
  }
}

/** Vérifie le rôle du membre connecté, puis écrit dans le journal en même temps que l'action. */
function equipe<T>(droit: Droit, trace: { action: string; detail: string } | null, f: (e: Etat, m: Membre) => Etat, valeur: T): Resultat<T> {
  const e = lireEtat();
  const m = e.membres.find((x) => x.id === e.session.membreId && x.actif);
  if (!m) return non("Votre session est terminée. Reconnectez-vous.");
  if (!peut(m.role, droit)) return non("Votre rôle ne permet pas cette action.");
  return enregistrer((x) => {
    const s = f(x, m);
    return trace ? { ...s, journal: [{ id: nouvelId("j"), le: iso(), membreId: m.id, ...trace }, ...s.journal] } : s;
  }, valeur);
}
const remplacer = <T extends { id: Id }>(l: T[], id: Id, f: (x: T) => T) => l.map((x) => (x.id === id ? f(x) : x));

/* ── Visiteurs et clients ─────────────────────────────────────── */

export const idVisiteur = (e: Etat) => e.session.clientId ?? "moi";

export async function basculerCoeur(type: "avis" | "story", id: Id) {
  const moi = idVisiteur(lireEtat());
  const f = <T extends { id: Id; likes: Id[] }>(l: T[]) => remplacer(l, id, (x) => ({ ...x, likes: x.likes.includes(moi) ? x.likes.filter((v) => v !== moi) : [...x.likes, moi] }));
  return enregistrer((e) => (type === "avis" ? { ...e, avis: f(e.avis) } : { ...e, story: f(e.story) }), undefined);
}

export async function signalerContenu(type: "avis" | "story", id: Id, motif: string) {
  return enregistrer((e) => ({ ...e, signalementsContenu: [{ id: nouvelId("sc"), cible: { type, id }, motif, le: iso(), statut: "a_traiter" }, ...e.signalementsContenu] }), undefined);
}

const chiffres = (t: string) => t.replace(/\D/g, "").replace(/^226/, "");
export const telephoneValide = (t: string) => /^\d{8}$/.test(chiffres(t));

export async function seConnecter(telephone: string): Promise<Resultat<Id>> {
  if (!telephoneValide(telephone)) return non("Le numéro doit avoir 8 chiffres, par exemple 70 00 00 00.");
  const c = lireEtat().clients.find((x) => x.telephone && chiffres(x.telephone) === chiffres(telephone));
  if (!c) return non("Aucun compte avec ce numéro. Vérifiez-le ou créez un compte.");
  return enregistrer((e) => rattacherMesAvis({ ...e, session: { ...e.session, clientId: c.id } }, c.id), c.id);
}

export async function connecterDemo(clientId: Id) {
  return enregistrer((e) => ({ ...e, session: { ...e.session, clientId } }), clientId);
}

export async function creerCompte(nom: string, telephone: string): Promise<Resultat<{ id: Id; points: number }>> {
  const propre = nom.trim();
  if (propre.length < 2) return non("Indiquez le nom à afficher, au moins 2 lettres.");
  if (!telephoneValide(telephone)) return non("Le numéro doit avoir 8 chiffres, par exemple 70 00 00 00.");
  const e0 = lireEtat();
  if (e0.clients.some((x) => x.telephone && chiffres(x.telephone) === chiffres(telephone))) return non("Ce numéro a déjà un compte. Connectez-vous plutôt.");
  const n = chiffres(telephone).replace(/(\d{2})(?=\d)/g, "$1 ");
  const c: Client = { id: nouvelId("cl"), nomAffichage: propre, avatar: null, telephone: `+226 ${n}`, profilVisible: true, creeLe: iso() };
  const suivant = rattacherMesAvis({ ...e0, clients: [...e0.clients, c], session: { ...e0.session, clientId: c.id } }, c.id);
  return enregistrer(() => suivant, { id: c.id, points: soldePoints(suivant, c.id) });
}

/** Relie au compte les avis laissés sans compte depuis cet appareil, et crédite chaque visite une seule fois. */
function rattacherMesAvis(e: Etat, clientId: Id): Etat {
  const aRelier = e.avis.filter((a) => e.mesAvis.includes(a.id) && !a.clientId);
  // Un compte = une personne : un seul avis par visite, même si le téléphone a circulé à table.
  const parVisite = new Map(aRelier.map((a) => [a.experienceId, a.id]));
  let s = e;
  for (const [experienceId, avisId] of parVisite) {
    if (s.avis.some((a) => a.experienceId === experienceId && a.clientId === clientId)) continue;
    s = crediterVisite({ ...s, avis: remplacer(s.avis, avisId, (a) => ({ ...a, clientId })) }, experienceId, clientId);
  }
  return { ...s, mesAvis: s.mesAvis.filter((id) => !s.avis.find((a) => a.id === id)?.clientId) };
}

function crediterVisite(e: Etat, experienceId: Id, clientId: Id): Etat {
  const x = e.experiences.find((v) => v.id === experienceId);
  if (!x || x.clientIds.includes(clientId)) return e;
  return {
    ...e,
    experiences: remplacer(e.experiences, experienceId, (v) => ({ ...v, clientIds: [...v.clientIds, clientId] })),
    transactions: [...e.transactions, { id: nouvelId("tx"), clientId, points: e.restaurant.fidelite.pointsParVisite, motif: "visite", detail: `Visite n° ${x.numero}`, le: iso() }],
  };
}

export const soldePoints = (e: Etat, clientId: Id) => e.transactions.filter((t) => t.clientId === clientId).reduce((n, t) => n + t.points, 0);

export async function seDeconnecter() {
  return enregistrer((e) => ({ ...e, session: { ...e.session, clientId: null } }), undefined);
}

export async function modifierProfil(p: Partial<Pick<Client, "nomAffichage" | "avatar" | "profilVisible">>) {
  const id = lireEtat().session.clientId;
  if (!id) return non("Connectez-vous d’abord.");
  if (p.nomAffichage !== undefined && p.nomAffichage.trim().length < 2) return non("Le nom doit avoir au moins 2 lettres.");
  return enregistrer((e) => ({ ...e, clients: remplacer(e.clients, id, (c) => ({ ...c, ...p })) }), undefined);
}

/** Supprime le compte : les avis restent, sans nom ; les photos Story Time disparaissent. */
export async function supprimerCompte() {
  const id = lireEtat().session.clientId;
  if (!id) return non("Connectez-vous d’abord.");
  return enregistrer(
    (e) => ({
      ...e,
      clients: e.clients.filter((c) => c.id !== id),
      avis: e.avis.map((a) => (a.clientId === id ? { ...a, clientId: null, pseudo: null } : a)),
      story: e.story.filter((s) => s.clientId !== id),
      transactions: e.transactions.filter((t) => t.clientId !== id),
      attributions: e.attributions.filter((a) => a.clientId !== id),
      experiences: e.experiences.map((x) => ({ ...x, clientIds: x.clientIds.filter((c) => c !== id) })),
      session: { ...e.session, clientId: null },
    }),
    undefined,
  );
}

export async function ouvrirCadeau(attributionId: Id) {
  return enregistrer((e) => ({ ...e, cadeauxOuverts: [...(e.cadeauxOuverts ?? []), attributionId] }), undefined);
}

export async function supprimerMonAvis(id: Id) {
  const e0 = lireEtat();
  const a = e0.avis.find((x) => x.id === id);
  if (!a || !(a.clientId === e0.session.clientId && a.clientId) && !e0.mesAvis.includes(id)) return non("Cet avis n’est pas à vous.");
  return enregistrer((e) => ({ ...e, avis: e.avis.filter((x) => x.id !== id), mesAvis: e.mesAvis.filter((x) => x !== id) }), undefined);
}

export async function supprimerMaStory(id: Id) {
  return enregistrer((e) => ({ ...e, story: e.story.filter((s) => !(s.id === id && s.clientId === e.session.clientId)) }), undefined);
}

export async function contester(type: "avis" | "story", id: Id, texte: string) {
  if (texte.trim().length < 5) return non("Expliquez en quelques mots pourquoi ce retrait vous semble injuste.");
  const f = <T extends { id: Id; retrait: Avis["retrait"] }>(l: T[]) => remplacer(l, id, (x) => (x.retrait && !x.retrait.contestation ? { ...x, retrait: { ...x.retrait, contestation: texte.trim() } } : x));
  return enregistrer((e) => (type === "avis" ? { ...e, avis: f(e.avis) } : { ...e, story: f(e.story) }), undefined);
}

export async function publierStory(p: { photos: string[]; legende: string; experienceId: Id; platId: Id | null }): Promise<Resultat<Id>> {
  const clientId = lireEtat().session.clientId;
  if (!clientId) return non("Connectez-vous pour publier.");
  if (!p.photos.length || p.photos.length > 3) return non("Ajoutez entre 1 et 3 photos.");
  if (p.legende.trim().length < 3) return non("Ajoutez une légende.");
  if (!lireEtat().experiences.some((x) => x.id === p.experienceId && x.clientIds.includes(clientId) && !x.annulee)) return non("Choisissez l’une de vos visites.");
  const id = nouvelId("st");
  return enregistrer((e) => ({ ...e, story: [{ id, clientId, ...p, legende: p.legende.trim().slice(0, 280), creeLe: iso(), moderation: "en_attente", retrait: null, likes: [] }, ...e.story] }), id);
}

/* ── Parcours QR ──────────────────────────────────────────────── */

export type EtatVisite = "ouverte" | "inconnue" | "expiree" | "annulee" | "complete";

/** Lit un jeton. La visite peut venir de cet appareil ou être décrite par le QR lui-même. */
export function lireVisite(e: Etat, jeton: string, maintenant: string) {
  const decodee = decoderJeton(jeton, e.plats, e.membres.map((m) => m.id));
  if (!decodee) return { statut: "inconnue" as const, visite: null, places: 0 };
  const locale = e.experiences.find((x) => x.numero === decodee.numero && Math.abs(Date.parse(x.servieLe) - Date.parse(decodee.servieLe)) < 60_000);
  const visite = locale ?? { ...decodee, id: `${decodee.id}-q` };
  const places = visite.couverts - e.avis.filter((a) => a.experienceId === visite.id).length;
  const statut: EtatVisite = visite.annulee ? "annulee" : estExpire(visite, maintenant) ? "expiree" : places <= 0 ? "complete" : "ouverte";
  return { statut, visite, places };
}

const avecVisite = (e: Etat, visite: NonNullable<ReturnType<typeof lireVisite>["visite"]>): Etat => (e.experiences.some((x) => x.id === visite.id) ? e : { ...e, experiences: [...e.experiences, visite] });

export async function envoyerAvis(
  jeton: string,
  p: { notesPlats: NotePlat[]; service: Note | null; accueil: Note | null; globale: Note | null; recommande: boolean | null; commentaire: string; pseudo: string; photos: { src: string; platId: Id | null }[] },
): Promise<Resultat<Id>> {
  const e0 = lireEtat();
  const v = lireVisite(e0, jeton, iso());
  if (v.statut !== "ouverte" || !v.visite) return non("Ce QR n’accepte plus d’avis.");
  const visite = v.visite;
  const servis = new Set(visite.lignes.map((l) => l.platId));
  const notes = p.notesPlats.filter((n) => servis.has(n.platId) && n.note !== null);
  if (!notes.length && !p.commentaire.trim()) return non("Notez au moins un plat, ou laissez un commentaire.");
  // Le compte ne sert qu'une fois par visite : les autres personnes à table signent de leur nom.
  const dejaMoi = e0.avis.some((a) => a.experienceId === visite.id && a.clientId && a.clientId === e0.session.clientId);
  const clientId = dejaMoi ? null : e0.session.clientId;
  const id = nouvelId("a");
  const avis: Avis = {
    id, experienceId: visite.id, clientId, pseudo: clientId ? null : p.pseudo.trim().slice(0, 30) || null,
    notesPlats: notes, noteService: p.service, noteAccueil: p.accueil, noteGlobale: p.globale, recommande: p.recommande,
    commentaire: p.commentaire.trim().slice(0, 600) || null,
    photos: p.photos.slice(0, 3).map((x) => ({ ...x, statut: "en_attente" })),
    creeLe: iso(), moderation: "publie", retrait: null, reponse: null, likes: [],
  };
  return enregistrer((e) => {
    const s = { ...avecVisite(e, visite), mesAvis: clientId ? e.mesAvis : [...e.mesAvis, id] };
    const s2 = { ...s, avis: [avis, ...s.avis] };
    return clientId ? crediterVisite(s2, visite.id, clientId) : s2;
  }, id);
}

export async function envoyerSignalement(jeton: string, p: { sujet: string; message: string; contact: string }) {
  if (p.message.trim().length < 5) return non("Expliquez en quelques mots ce qui s’est passé.");
  const v = lireVisite(lireEtat(), jeton, iso());
  if (!v.visite || v.statut === "annulee") return non("Ce QR n’est plus valable.");
  const visite = v.visite;
  return enregistrer(
    (e) => ({
      ...avecVisite(e, visite),
      signalements: [{ id: nouvelId("s"), experienceId: visite.id, clientId: e.session.clientId, sujet: p.sujet, message: p.message.trim().slice(0, 1000), contact: p.contact.trim() || null, creeLe: iso(), statut: "nouveau", suivi: [] }, ...e.signalements],
    }),
    undefined,
  );
}

/* ── Équipe ───────────────────────────────────────────────────── */

const essais = { n: 0, bloqueJusqua: 0 };
export async function connecterMembre(membreId: Id, code: string) {
  const m = lireEtat().membres.find((x) => x.id === membreId);
  if (!m?.actif) return non("Ce compte est désactivé.");
  if (Date.now() < essais.bloqueJusqua) return non("Trop d’essais. Attendez une minute, puis réessayez.");
  if (code !== CODE_EQUIPE) {
    if (++essais.n >= 5) Object.assign(essais, { n: 0, bloqueJusqua: Date.now() + 60_000 });
    return non("Ce code n’est pas le bon. Réessayez, ou demandez-le au responsable.");
  }
  essais.n = 0;
  return enregistrer((e) => ({ ...e, session: { ...e.session, membreId } }), undefined);
}
export async function deconnecterMembre() {
  return enregistrer((e) => ({ ...e, session: { ...e.session, membreId: null } }), undefined);
}

export async function creerVisite(p: { table: string; couverts: number; lignes: LigneExperience[]; depense: Fcfa | null }): Promise<Resultat<Id>> {
  const table = p.table.trim();
  if (!/^[A-Za-z0-9]{1,6}$/.test(table)) return non("Indiquez la table : chiffres ou lettres, sans espace.");
  if (p.couverts < 1 || p.couverts > 30) return non("Le nombre de personnes va de 1 à 30.");
  if (!p.lignes.length) return non("Choisissez au moins un plat servi.");
  const e0 = lireEtat();
  const id = `e-${e0.prochainNumero}`;
  // Arrondi à la minute : le QR transporte l'heure à la minute près.
  const servieLe = new Date(Math.floor(Date.now() / 60_000) * 60_000).toISOString();
  return equipe("service", { action: "Ticket créé", detail: `N° ${e0.prochainNumero}, table ${table}` }, (e, m) => ({
    ...e, prochainNumero: e.prochainNumero + 1,
    experiences: [...e.experiences, { id, numero: e.prochainNumero, table, couverts: p.couverts, serveurId: m.id, servieLe, lignes: p.lignes, depense: p.depense, clientIds: [], annulee: false }],
  }), id);
}

export async function annulerVisite(id: Id) {
  const e0 = lireEtat();
  const x = e0.experiences.find((v) => v.id === id);
  if (!x) return non("Ticket introuvable.");
  if (e0.avis.some((a) => a.experienceId === id)) return non("Un avis a déjà été laissé : ce ticket ne peut plus être annulé.");
  return equipe("service", { action: "Ticket annulé", detail: `N° ${x.numero}, table ${x.table}` }, (e) => ({ ...e, experiences: remplacer(e.experiences, id, (v) => ({ ...v, annulee: true })) }), undefined);
}

export async function repondre(avisId: Id, texte: string) {
  const t = texte.trim();
  if (t.length < 2) return non("Écrivez votre réponse.");
  return equipe("repondre", { action: "Réponse publiée", detail: t.slice(0, 80) }, (e, m) => ({ ...e, avis: remplacer(e.avis, avisId, (a) => ({ ...a, reponse: { texte: t.slice(0, 600), membreId: m.id, le: iso() } })) }), undefined);
}
export async function retirerReponse(avisId: Id) {
  return equipe("repondre", { action: "Réponse supprimée", detail: "" }, (e) => ({ ...e, avis: remplacer(e.avis, avisId, (a) => ({ ...a, reponse: null })) }), undefined);
}

const cloreSignalements = (e: Etat, type: "avis" | "story", id: Id, statut: "conserve" | "retire") => e.signalementsContenu.map((s) => (s.cible.type === type && s.cible.id === id && s.statut === "a_traiter" ? { ...s, statut } : s));

export async function retirerContenu(type: "avis" | "story", id: Id, motif: string) {
  return equipe("moderer", { action: type === "avis" ? "Avis retiré" : "Photo refusée", detail: motif }, (e, m) => {
    const f = <T extends Avis | Etat["story"][number]>(l: T[]) => remplacer(l, id, (x) => ({ ...x, moderation: "retire", retrait: { motif, membreId: m.id, le: iso(), contestation: null } }));
    const s = { ...e, signalementsContenu: cloreSignalements(e, type, id, "retire") };
    return type === "avis" ? { ...s, avis: f(s.avis) } : { ...s, story: f(s.story) };
  }, undefined);
}
export async function publierContenu(type: "avis" | "story", id: Id) {
  return equipe("moderer", { action: type === "avis" ? "Avis conservé" : "Photo publiée", detail: "" }, (e) => {
    const f = <T extends Avis | Etat["story"][number]>(l: T[]) => remplacer(l, id, (x) => ({ ...x, moderation: "publie", retrait: null }));
    const s = { ...e, signalementsContenu: cloreSignalements(e, type, id, "conserve") };
    return type === "avis" ? { ...s, avis: f(s.avis) } : { ...s, story: f(s.story) };
  }, undefined);
}
export async function deciderPhotoAvis(avisId: Id, index: number, publier: boolean, motif = "") {
  return equipe("moderer", { action: publier ? "Photo publiée" : "Photo refusée", detail: motif }, (e) => ({
    ...e, avis: remplacer(e.avis, avisId, (a) => ({ ...a, photos: a.photos.map((p, i) => (i === index ? { ...p, statut: publier ? "publie" : "retire" } : p)) })),
  }), undefined);
}

export async function suivreSignalement(id: Id, statut: StatutSignalement, note: string) {
  const t = note.trim();
  return equipe("signalements", { action: "Signalement suivi", detail: { nouveau: "Nouveau", en_cours: "En cours", traite: "Traité" }[statut] }, (e, m) => ({
    ...e, signalements: remplacer(e.signalements, id, (s) => ({ ...s, statut, suivi: t ? [...s.suivi, { texte: t, membreId: m.id, le: iso() }] : s.suivi })),
  }), undefined);
}

const enSlug = (s: string) => s.toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export type SaisiePlat = Pick<Plat, "nom" | "description" | "categorieId" | "prix" | "photo" | "disponible">;
export async function enregistrerPlat(id: Id | null, p: SaisiePlat): Promise<Resultat<Id>> {
  if (p.nom.trim().length < 2) return non("Donnez un nom au plat.");
  if (!Number.isInteger(p.prix) || p.prix < 0 || p.prix > 1_000_000) return non("Le prix est un nombre entier de francs CFA.");
  const e0 = lireEtat();
  const avant = e0.plats.find((x) => x.id === id);
  if (id && !avant) return non("Plat introuvable.");
  let slug = avant?.slug ?? (enSlug(p.nom) || "plat");
  if (!avant) for (let n = 2; e0.plats.some((x) => x.slug === slug); n++) slug = `${enSlug(p.nom)}-${n}`;
  const plat: Plat = { ...p, nom: p.nom.trim(), description: p.description.trim(), id: avant?.id ?? slug, slug, credit: avant && avant.photo === p.photo ? avant.credit : null };
  const detail = avant && avant.prix !== p.prix ? `${plat.nom} : ${avant.prix} → ${p.prix} FCFA` : plat.nom;
  return equipe("plats", { action: avant ? (avant.prix !== p.prix ? "Prix modifié" : "Plat modifié") : "Plat ajouté", detail }, (e) => ({ ...e, plats: avant ? remplacer(e.plats, avant.id, () => plat) : [...e.plats, plat] }), plat.id);
}
export async function basculerDisponible(id: Id) {
  const p = lireEtat().plats.find((x) => x.id === id);
  if (!p) return non("Plat introuvable.");
  return equipe("plats", { action: p.disponible ? "Plat indisponible" : "Plat de nouveau disponible", detail: p.nom }, (e) => ({ ...e, plats: remplacer(e.plats, id, (x) => ({ ...x, disponible: !x.disponible })) }), undefined);
}

export async function ajusterPoints(clientId: Id, points: number, detail: string) {
  if (!Number.isInteger(points) || points === 0 || Math.abs(points) > 1000) return non("Indiquez un nombre entier, positif ou négatif, jusqu’à 1 000.");
  if (detail.trim().length < 3) return non("Indiquez la raison : elle sera visible dans le journal.");
  if (soldePoints(lireEtat(), clientId) + points < 0) return non("Le solde ne peut pas devenir négatif.");
  return equipe("clients", { action: "Points ajustés", detail: `${points > 0 ? "+" : ""}${points} · ${detail.trim()}` }, (e) => ({ ...e, transactions: [...e.transactions, { id: nouvelId("tx"), clientId, points, motif: "ajustement", detail: detail.trim(), le: iso() }] }), undefined);
}
export async function attribuerRecompense(clientId: Id, recompenseId: Id, motif: string): Promise<Resultat<string>> {
  const e0 = lireEtat();
  const r = e0.recompenses.find((x) => x.id === recompenseId && x.actif);
  if (!r) return non("Cette récompense n’est plus proposée.");
  if (r.points > soldePoints(e0, clientId)) return non(`Il faut ${r.points} points. Ce client en a ${soldePoints(e0, clientId)}.`);
  const code = `${"ABCDEFGHKLMNPRTV"[Math.floor(Math.random() * 16)]}${100 + Math.floor(Math.random() * 900)}`;
  return equipe("clients", { action: "Récompense attribuée", detail: r.nom }, (e) => ({
    ...e,
    attributions: [{ id: nouvelId("at"), clientId, recompenseId, motif: motif.trim() || "Client fidèle", code, attribueLe: iso(), utiliseLe: null, statut: "attribuee" }, ...e.attributions],
    transactions: r.points ? [...e.transactions, { id: nouvelId("tx"), clientId, points: -r.points, motif: "utilisation_recompense", detail: r.nom, le: iso() }] : e.transactions,
  }), code);
}
export async function utiliserRecompense(id: Id) {
  return equipe("clients", { action: "Récompense utilisée", detail: "" }, (e) => ({ ...e, attributions: remplacer(e.attributions, id, (a) => (a.statut === "attribuee" ? { ...a, statut: "utilisee", utiliseLe: iso() } : a)) }), undefined);
}
export async function enregistrerRecompense(id: Id | null, p: Omit<Recompense, "id">) {
  if (p.nom.trim().length < 2) return non("Donnez un nom à la récompense.");
  if (!Number.isInteger(p.points) || p.points < 0) return non("Les points sont un nombre entier, 0 pour un geste de la maison.");
  return equipe("clients", { action: id ? "Récompense modifiée" : "Récompense ajoutée", detail: p.nom }, (e) => ({ ...e, recompenses: id ? remplacer(e.recompenses, id, (r) => ({ ...r, ...p })) : [...e.recompenses, { id: nouvelId("rc"), ...p }] }), undefined);
}

export async function enregistrerMembre(id: Id | null, p: { nom: string; role: RoleMembre; actif: boolean }) {
  if (p.nom.trim().length < 2) return non("Indiquez le nom.");
  const e0 = lireEtat();
  const acteur = e0.membres.find((m) => m.id === e0.session.membreId);
  const cible = e0.membres.find((m) => m.id === id);
  if (!acteur || !peutGererRole(acteur.role, p.role) || (cible && !peutGererRole(acteur.role, cible.role))) return non("Votre rôle ne permet pas de gérer ce compte.");
  return equipe("equipe", { action: cible ? "Membre modifié" : "Membre ajouté", detail: p.nom.trim() }, (e) => ({ ...e, membres: cible ? remplacer(e.membres, cible.id, (m) => ({ ...m, ...p, nom: p.nom.trim() })) : [...e.membres, { id: nouvelId("m"), ...p, nom: p.nom.trim() }] }), undefined);
}

export async function enregistrerReglages(p: Partial<Restaurant>) {
  const f = p.fidelite;
  if (f && [f.pointsParVisite, f.visitesRegulier, f.fenetreJours].some((n) => !Number.isInteger(n) || n < 1)) return non("Les règles de fidélité sont des nombres entiers, à partir de 1.");
  if (p.nom !== undefined && p.nom.trim().length < 2) return non("Indiquez le nom du restaurant.");
  return equipe("reglages", { action: "Réglages modifiés", detail: "" }, (e) => ({ ...e, restaurant: { ...e.restaurant, ...p } }), undefined);
}
