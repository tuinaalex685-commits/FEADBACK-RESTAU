import type { Attribution, Avis, DateIso, Experience, Fcfa, Id, Note, PublicationStory, RegleFidelite } from "./types";

/**
 * Indicateurs de la PRD §7.7. Règles :
 * - chaque indicateur porte sa définition écrite, affichable telle quelle ;
 * - si la donnée source n'existe pas, il est « indisponible » avec la raison, jamais inventé (D-10) ;
 * - les notes plat, service, accueil et globale ne sont jamais fusionnées (D-04) ;
 * - seuls les avis publiés comptent dans les statistiques publiques.
 */

export type Indicateur<T> =
  | { disponible: true; valeur: T; definition: string }
  | { disponible: false; raison: string; definition: string };

export type Periode = { debut: DateIso; fin: DateIso };

/** Seuils proposés, à valider par le fondateur (signalés « à valider » dans le plan). */
export const SEUILS = {
  /** Classement des plats : nombre minimal de notes pour qu'un plat soit classé. */
  notesMinClassement: 3,
  /** Client à forte valeur : dépense saisie cumulée sur la fenêtre. */
  depenseForteValeur: 60_000 as Fcfa,
  fenetreValeurJours: 90,
} as const;

const JOUR = 86_400_000;

export function dansPeriode(date: DateIso, p: Periode) {
  const t = Date.parse(date);
  return t >= Date.parse(p.debut) && t < Date.parse(p.fin);
}

export function periodeGlissante(fin: DateIso, jours: number): Periode {
  return { debut: new Date(Date.parse(fin) - jours * JOUR).toISOString(), fin };
}

const publies = (avis: Avis[], p?: Periode) => avis.filter((a) => a.moderation === "publie" && (!p || dansPeriode(a.creeLe, p)));

function moyenne(notes: Note[]): { moyenne: number; nombre: number } | null {
  if (notes.length === 0) return null;
  const somme = notes.reduce<number>((s, n) => s + n, 0);
  return { moyenne: Math.round((somme / notes.length) * 10) / 10, nombre: notes.length };
}

const pasDAvis = "Aucun avis publié sur la période.";

export function nombreAvis(avis: Avis[], p?: Periode): Indicateur<number> {
  return { disponible: true, valeur: publies(avis, p).length, definition: "Nombre d'avis publics publiés sur la période." };
}

export type Dimension = "service" | "accueil" | "globale";

/** Moyenne d'une seule dimension, calculée sur les avis qui l'ont renseignée. */
export function noteMoyenne(avis: Avis[], dimension: Dimension, p?: Periode): Indicateur<{ moyenne: number; nombre: number }> {
  const champ = { service: "noteService", accueil: "noteAccueil", globale: "noteGlobale" } as const;
  const definition = `Moyenne des notes « ${dimension} » des avis publiés qui l'ont renseignée. Elle n'est jamais mélangée aux autres notes.`;
  const notes = publies(avis, p)
    .map((a) => a[champ[dimension]])
    .filter((n): n is Note => n !== null);
  const m = moyenne(notes);
  return m ? { disponible: true, valeur: m, definition } : { disponible: false, raison: pasDAvis, definition };
}

/** Note moyenne de tous les plats notés (une note par plat et par avis). */
export function noteMoyennePlats(avis: Avis[], p?: Periode): Indicateur<{ moyenne: number; nombre: number }> {
  const definition = "Moyenne des notes données aux plats. Un commentaire sans note ne compte pas.";
  const notes = publies(avis, p).flatMap((a) => a.notesPlats.map((n) => n.note).filter((n): n is Note => n !== null));
  const m = moyenne(notes);
  return m ? { disponible: true, valeur: m, definition } : { disponible: false, raison: pasDAvis, definition };
}

export function tauxRecommandation(avis: Avis[], p?: Periode): Indicateur<{ taux: number; nombre: number }> {
  const definition = "Part des avis publiés qui recommandent le restaurant, parmi ceux qui ont répondu à la question.";
  const reponses = publies(avis, p).filter((a) => a.recommande !== null);
  if (reponses.length === 0) return { disponible: false, raison: pasDAvis, definition };
  const oui = reponses.filter((a) => a.recommande).length;
  return { disponible: true, valeur: { taux: Math.round((oui / reponses.length) * 100), nombre: reponses.length }, definition };
}

export type NoteDePlat = { platId: Id; moyenne: number; nombre: number };

/** Note de chaque plat, calculée uniquement sur les notes chiffrées (D-P7). */
export function notesParPlat(avis: Avis[], p?: Periode): NoteDePlat[] {
  const acc = new Map<Id, Note[]>();
  for (const a of publies(avis, p))
    for (const n of a.notesPlats) if (n.note !== null) acc.set(n.platId, [...(acc.get(n.platId) ?? []), n.note]);
  return [...acc].map(([platId, notes]) => ({ platId, ...moyenne(notes)! }));
}

function classement(avis: Avis[], sens: "meilleurs" | "critiques", limite: number, p?: Periode): Indicateur<NoteDePlat[]> {
  const definition =
    sens === "meilleurs"
      ? `Plats à la meilleure note moyenne, parmi ceux qui ont reçu au moins ${SEUILS.notesMinClassement} notes.`
      : `Plats à la note moyenne la plus basse, parmi ceux qui ont reçu au moins ${SEUILS.notesMinClassement} notes.`;
  const eligibles = notesParPlat(avis, p).filter((n) => n.nombre >= SEUILS.notesMinClassement);
  if (eligibles.length === 0) return { disponible: false, raison: `Aucun plat n'a encore ${SEUILS.notesMinClassement} notes.`, definition };
  const tri = [...eligibles].sort((a, b) => (sens === "meilleurs" ? b.moyenne - a.moyenne : a.moyenne - b.moyenne) || b.nombre - a.nombre);
  return { disponible: true, valeur: tri.slice(0, limite), definition };
}

export const platsMieuxNotes = (avis: Avis[], limite = 3, p?: Periode) => classement(avis, "meilleurs", limite, p);
export const platsPlusCritiques = (avis: Avis[], limite = 3, p?: Periode) => classement(avis, "critiques", limite, p);

const storyPubliees = (story: PublicationStory[], p?: Periode) =>
  story.filter((s) => s.moderation === "publie" && s.platId !== null && (!p || dansPeriode(s.creeLe, p)));

export function platsPlusPhotographies(story: PublicationStory[], limite = 3, p?: Periode): Indicateur<{ platId: Id; photos: number }[]> {
  const definition = "Plats qui apparaissent dans le plus de photos Story Time publiées et rattachées à un plat.";
  const compte = new Map<Id, number>();
  for (const s of storyPubliees(story, p)) compte.set(s.platId!, (compte.get(s.platId!) ?? 0) + 1);
  if (compte.size === 0) return { disponible: false, raison: "Aucune photo de plat publiée sur la période.", definition };
  const valeur = [...compte].map(([platId, photos]) => ({ platId, photos })).sort((a, b) => b.photos - a.photos).slice(0, limite);
  return { disponible: true, valeur, definition };
}

export function platsPlusAimes(story: PublicationStory[], limite = 3, p?: Periode): Indicateur<{ platId: Id; likes: number }[]> {
  const definition = "Plats dont les photos Story Time ont reçu le plus de « j'aime » de clients inscrits.";
  const compte = new Map<Id, number>();
  for (const s of storyPubliees(story, p)) compte.set(s.platId!, (compte.get(s.platId!) ?? 0) + s.likes.length);
  const valeur = [...compte].filter(([, l]) => l > 0).map(([platId, likes]) => ({ platId, likes })).sort((a, b) => b.likes - a.likes).slice(0, limite);
  if (valeur.length === 0) return { disponible: false, raison: "Aucune photo de plat n'a reçu de « j'aime » sur la période.", definition };
  return { disponible: true, valeur, definition };
}

/** Au niveau 4 ou 5 : « Bon » ou « Excellent ». C'est ce que le public lit sur la fiche d'un plat. */
export function appreciationPlat(avis: Avis[], platId: Id): { bons: number; nombre: number } {
  const notes = publies(avis).flatMap((a) => a.notesPlats.filter((n) => n.platId === platId && n.note !== null).map((n) => n.note!));
  return { bons: notes.filter((n) => n >= 4).length, nombre: notes.length };
}

export type PopularitePlat = { platId: Id; score: number; coeurs: number; commentaires: number };

/** Texte d'un avis tel qu'il s'affiche en commentaire : le mot général, sinon le mot laissé sur un plat. */
export const texteCommentaire = (a: Avis) => a.commentaire ?? a.notesPlats.find((n) => n.commentaire)?.commentaire ?? null;

/**
 * Plats les plus aimés du site public (demande du fondateur, 28/12) : on ne regarde PAS les notes,
 * seulement l'engagement des clients vérifiés. Score = cœurs des commentaires qui citent le plat
 * + cœurs de ses photos Story Time + nombre de commentaires écrits sur lui.
 */
export function popularitePlats(avis: Avis[], story: PublicationStory[], p?: Periode): Indicateur<PopularitePlat[]> {
  const definition =
    "Plats classés par l'engagement des clients servis : cœurs reçus par les commentaires qui citent le plat, cœurs de ses photos Story Time, et nombre de commentaires écrits sur lui.";
  const acc = new Map<Id, { coeurs: number; commentaires: number }>();
  const ligne = (id: Id) => acc.get(id) ?? acc.set(id, { coeurs: 0, commentaires: 0 }).get(id)!;
  for (const a of publies(avis, p)) {
    const aUnTexte = texteCommentaire(a) !== null;
    for (const n of a.notesPlats) {
      const l = ligne(n.platId);
      l.coeurs += a.likes.length;
      if (aUnTexte || n.commentaire) l.commentaires += 1;
    }
  }
  for (const s of storyPubliees(story, p)) ligne(s.platId!).coeurs += s.likes.length;
  const valeur = [...acc]
    .map(([platId, v]) => ({ platId, ...v, score: v.coeurs + v.commentaires }))
    .filter((v) => v.score > 0)
    .sort((a, b) => b.score - a.score || b.commentaires - a.commentaires);
  if (valeur.length === 0) return { disponible: false, raison: "Aucun commentaire ni « j'aime » sur la période.", definition };
  return { disponible: true, valeur, definition };
}

/** Visite vérifiée = expérience saisie par le personnel puis rattachée à un client via son QR. */
export const estVisiteVerifiee = (e: Experience) => !e.annulee && e.clientIds.length > 0;

export function visitesVerifiees(experiences: Experience[], p?: Periode): Indicateur<number> {
  return {
    disponible: true,
    valeur: experiences.filter((e) => estVisiteVerifiee(e) && (!p || dansPeriode(e.servieLe, p))).length,
    definition: "Services saisis par le personnel puis rattachés à un client qui a scanné son QR.",
  };
}

/** Fidélité : fréquence des visites, indépendante des montants dépensés (D-08). Règle du restaurant (D-20). */
export function clientsReguliers(experiences: Experience[], aujourdhui: DateIso, regle: RegleFidelite): Indicateur<Id[]> {
  const p = periodeGlissante(aujourdhui, regle.fenetreJours);
  const compte = new Map<Id, number>();
  for (const e of experiences)
    if (!e.annulee && dansPeriode(e.servieLe, p)) for (const id of e.clientIds) compte.set(id, (compte.get(id) ?? 0) + 1);
  return {
    disponible: true,
    valeur: [...compte].filter(([, n]) => n >= regle.visitesRegulier).map(([id]) => id),
    definition: `Client ayant au moins ${regle.visitesRegulier} visites vérifiées sur les ${regle.fenetreJours} derniers jours. Les montants dépensés n'entrent pas en compte.`,
  };
}

/** Valeur commerciale : n'existe que si le personnel a saisi des dépenses (D-08, D-10). */
export function clientsForteValeur(experiences: Experience[], aujourdhui: DateIso): Indicateur<{ clientId: Id; depense: Fcfa }[]> {
  const definition = `Client dont les dépenses saisies par le personnel atteignent ${SEUILS.depenseForteValeur.toLocaleString("fr-FR")} FCFA sur les ${SEUILS.fenetreValeurJours} derniers jours.`;
  const p = periodeGlissante(aujourdhui, SEUILS.fenetreValeurJours);
  const avecDepense = experiences.filter((e) => estVisiteVerifiee(e) && e.depense !== null && dansPeriode(e.servieLe, p));
  if (avecDepense.length === 0)
    return { disponible: false, raison: "Aucune dépense n'a été saisie par le personnel : la valeur des clients ne peut pas être calculée.", definition };
  const cumul = new Map<Id, Fcfa>();
  // Une addition partagée est divisée entre les couverts : on ne prête pas toute la table à chaque client.
  for (const e of avecDepense)
    for (const id of e.clientIds) cumul.set(id, (cumul.get(id) ?? 0) + Math.round(e.depense! / Math.max(1, e.couverts)));
  const valeur = [...cumul]
    .filter(([, d]) => d >= SEUILS.depenseForteValeur)
    .map(([clientId, depense]) => ({ clientId, depense }))
    .sort((a, b) => b.depense - a.depense);
  return { disponible: true, valeur, definition };
}

export function recompenses(attributions: Attribution[], p?: Periode): Indicateur<{ attribuees: number; utilisees: number }> {
  const dansP = attributions.filter((a) => !p || dansPeriode(a.attribueLe, p));
  return {
    disponible: true,
    valeur: { attribuees: dansP.length, utilisees: dansP.filter((a) => a.statut === "utilisee").length },
    definition: "Récompenses décidées par le restaurant et attribuées sur la période, et combien ont été utilisées.",
  };
}

