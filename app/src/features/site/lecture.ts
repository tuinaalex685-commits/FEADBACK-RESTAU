import { texteCommentaire } from "@/domain/indicateurs";
import type { Avis, Client, Note, Plat, PublicationStory } from "@/domain/types";
import type { Etat } from "@/magasin/type";

/** Ce que le public a le droit de voir : rien d'ici ne contient un téléphone ni un signalement privé. */
export type Commentaire = { avis: Avis; auteur: Client | null; nom: string; texte: string | null; plats: { plat: Plat; note: Note | null }[]; photos: string[] };

export function enCommentaire(e: Etat, a: Avis): Commentaire {
  const auteur = e.clients.find((c) => c.id === a.clientId) ?? null;
  return {
    avis: a, auteur, nom: auteur?.nomAffichage ?? a.pseudo ?? "Client de passage", texte: texteCommentaire(a),
    plats: a.notesPlats.flatMap((n) => { const plat = e.plats.find((p) => p.id === n.platId); return plat ? [{ plat, note: n.note }] : []; }),
    photos: a.photos.filter((p) => p.statut === "publie").map((p) => p.src),
  };
}
const recent = (a: { creeLe: string }, b: { creeLe: string }) => b.creeLe.localeCompare(a.creeLe);

export const commentaires = (e: Etat) => e.avis.filter((a) => a.moderation === "publie" && texteCommentaire(a)).sort(recent).map((a) => enCommentaire(e, a));

export type Moment = { story: PublicationStory; auteur: Client | null; nom: string; plat: Plat | null };
export const enMoment = (e: Etat, s: PublicationStory): Moment => {
  const auteur = e.clients.find((c) => c.id === s.clientId) ?? null;
  return { story: s, auteur, nom: auteur?.nomAffichage ?? "Client", plat: e.plats.find((p) => p.id === s.platId) ?? null };
};
export const moments = (e: Etat) => e.story.filter((s) => s.moderation === "publie").sort(recent).map((s) => enMoment(e, s));
