import { donnees } from "@/data";
import type { ProfilPublic } from "@/data/source";
import { popularitePlats, texteCommentaire, type PopularitePlat } from "@/domain/indicateurs";
import type { Plat } from "@/domain/types";
import { ilYa } from "./format";

/** Un commentaire prêt à afficher : jamais de note chiffrée ni d'étoiles sur le site public. */
export type CommentaireFil = {
  id: string;
  auteur: ProfilPublic;
  texte: string;
  quand: string;
  plats: { slug: string; nom: string }[];
  likes: number;
};

export type PhotoFil = {
  id: string;
  auteur: ProfilPublic;
  photo: string;
  legende: string;
  quand: string;
  plat: { slug: string; nom: string } | null;
  likes: number;
};

const ANONYME: ProfilPublic = { nom: "Client", avatar: null };
const lienPlat = (p: Plat) => ({ slug: p.slug, nom: p.nom });

/**
 * Fil du site public d'un restaurant : commentaires (avis publiés qui ont un texte) et photos Story Time,
 * du plus récent au plus ancien. Avec `platId`, seulement ce qui concerne ce plat.
 */
export async function chargerFil(slug: string, platId?: string) {
  const [plats, avis, story] = await Promise.all([donnees.plats(slug), donnees.avis(slug, { publicSeulement: true }), donnees.story(slug, { publicSeulement: true })]);
  const maintenant = donnees.maintenant();
  const parId = new Map(plats.map((p) => [p.id, p]));

  const avecTexte = avis
    .filter((a) => !platId || a.notesPlats.some((n) => n.platId === platId))
    .map((a) => {
      const surCePlat = platId ? a.notesPlats.find((n) => n.platId === platId)?.commentaire : null;
      return { a, texte: surCePlat ?? texteCommentaire(a) };
    })
    .filter((x): x is { a: (typeof avis)[number]; texte: string } => x.texte !== null)
    .sort((x, y) => y.a.creeLe.localeCompare(x.a.creeLe));

  const photos = story.filter((s) => !platId || s.platId === platId).sort((a, b) => b.creeLe.localeCompare(a.creeLe));

  const ids = [...new Set([...avecTexte.map((x) => x.a.clientId), ...photos.map((s) => s.clientId)])];
  const profils = new Map(await Promise.all(ids.map(async (id) => [id, (await donnees.profilPublic(id)) ?? ANONYME] as const)));

  const commentaires: CommentaireFil[] = avecTexte.map(({ a, texte }) => ({
    id: a.id,
    auteur: profils.get(a.clientId) ?? ANONYME,
    texte,
    quand: ilYa(a.creeLe, maintenant),
    plats: a.notesPlats.map((n) => parId.get(n.platId)).filter((p): p is Plat => !!p).map(lienPlat),
    likes: a.likes.length,
  }));

  const fil: PhotoFil[] = photos.map((s) => {
    const p = s.platId ? parId.get(s.platId) : undefined;
    return { id: s.id, auteur: profils.get(s.clientId) ?? ANONYME, photo: s.photo, legende: s.legende, quand: ilYa(s.creeLe, maintenant), plat: p ? lienPlat(p) : null, likes: s.likes.length };
  });

  return { commentaires, photos: fil, plats, avis, story };
}

export type PlatAime = PopularitePlat & { plat: Plat };

/** Plats classés par cœurs et commentaires (jamais par note). */
export function classerPlats(plats: Plat[], ...args: Parameters<typeof popularitePlats>): PlatAime[] {
  const r = popularitePlats(...args);
  if (!r.disponible) return [];
  const parId = new Map(plats.map((p) => [p.id, p]));
  return r.valeur.flatMap((v) => (parId.get(v.platId) ? [{ ...v, plat: parId.get(v.platId)! }] : []));
}
