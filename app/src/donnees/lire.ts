import "server-only";
import { horairesSurs, photoSure } from "@/domain/confiance";
import type { CreditPhoto, Horaire, Note } from "@/domain/types";

/**
 * Lecture PUBLIQUE de la base, côté serveur, avec la clé publiable : elle n'ouvre que ce que les règles
 * de `supabase/migrations` autorisent à un visiteur. Adresse et clé sont publiques par nature, pas secrètes.
 */
const URL_BASE = process.env.SUPABASE_URL ?? "https://qdhqgtbjkabmrhpzliar.supabase.co";
const CLE_PUBLIABLE = process.env.SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_E2F3zbQkdajOK86ldM6rZw_2wcVBRwe";

async function lire<T>(table: string, filtres: Record<string, string>): Promise<T[]> {
  const r = await fetch(`${URL_BASE}/rest/v1/${table}?${new URLSearchParams(filtres)}`, {
    headers: { apikey: CLE_PUBLIABLE },
    next: { revalidate: 30 },
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`Lecture de ${table} impossible (${r.status})`);
  return r.json() as Promise<T[]>;
}

export type RestaurantListe = { id: string; slug: string; nom: string; accroche: string; photo: string | null; quartier: string; ville: string; horaires: Horaire[]; prix: { min: number; max: number } | null; nbPlats: number };

export async function listerRestaurants(): Promise<RestaurantListe[]> {
  const lignes = await lire<Omit<RestaurantListe, "prix" | "nbPlats"> & { plats: { prix: number }[] }>("restaurants", {
    select: "id,slug,nom,accroche,photo,quartier,ville,horaires,plats(prix)",
    "plats.retire_le": "is.null",
    // Par nom, jamais par note : TablePulse ne classe pas les restaurants entre eux (D-01).
    order: "nom",
  });
  return lignes.map(({ plats, ...r }) => {
    const p = plats.map((x) => x.prix);
    return { ...r, horaires: horairesSurs(r.horaires), photo: photoSure(r.photo), nbPlats: p.length, prix: p.length ? { min: Math.min(...p), max: Math.max(...p) } : null };
  });
}

export type PlatMenu = { id: string; slug: string; categorie_id: string; nom: string; description: string; prix: number; photo: string | null; credit: CreditPhoto | null; disponible: boolean; aime: { bons: number; nombre: number } | null };
export type AvisPublic = { id: string; nom: string; avatar: string | null; commentaire: string; cree_le: string; nb_coeurs: number; plats: { nom: string; note: Note | null }[]; reponse: string | null };
export type StoryPublique = { id: string; nom: string; legende: string; src: string; largeur: number; hauteur: number };
type Fiche = {
  id: string; slug: string; nom: string; accroche: string; description: string; photo: string | null; quartier: string; ville: string; adresse: string;
  lat: number | null; lng: number | null; telephone: string | null; whatsapp: string | null; horaires: Horaire[]; points_par_visite: number;
};
export type Profil = Fiche & { menu: { id: string; nom: string; plats: PlatMenu[] }[]; recompenses: { id: string; nom: string; description: string; points: number }[]; avis: AvisPublic[]; stories: StoryPublique[] };

// Selon la version de l'API, une relation unique arrive seule ou dans une liste.
type Reponse = { texte: string };
const SLUG = /^[a-z0-9-]{1,60}$/;

export async function lireProfil(slug: string): Promise<Profil | null> {
  if (!SLUG.test(slug)) return null;
  const [r] = await lire<Fiche>("restaurants", { slug: `eq.${slug}`, select: "id,slug,nom,accroche,description,photo,quartier,ville,adresse,lat,lng,telephone,whatsapp,horaires,points_par_visite" });
  if (!r) return null;
  const ici = { restaurant_id: `eq.${r.id}` };
  const [categories, plats, appreciations, recompenses, avis, stories] = await Promise.all([
    lire<{ id: string; nom: string }>("categories", { ...ici, select: "id,nom", order: "ordre" }),
    // Tous les plats, même retirés : un ancien avis continue de citer le sien.
    lire<Omit<PlatMenu, "aime"> & { retire_le: string | null }>("plats", { ...ici, select: "id,slug,categorie_id,nom,description,prix,photo,credit,disponible,retire_le", order: "cree_le,nom" }),
    lire<{ plat_id: string; bons: number; nombre: number }>("appreciations", { ...ici, select: "plat_id,bons,nombre" }),
    lire<Profil["recompenses"][number]>("recompenses", { ...ici, select: "id,nom,description,points", actif: "is.true", points: "gt.0", order: "points" }),
    lire<{ id: string; pseudo: string | null; commentaire: string; cree_le: string; nb_coeurs: number; clients: { nom_public: string; avatar: string | null } | null; avis_plats: { plat_id: string; note: Note | null }[]; reponses: Reponse | Reponse[] | null }>("avis", {
      ...ici, select: "id,pseudo,commentaire,cree_le,nb_coeurs,clients(nom_public,avatar),avis_plats(plat_id,note),reponses(texte)", moderation: "eq.publie", commentaire: "not.is.null", order: "cree_le.desc", limit: "8",
    }),
    lire<{ id: string; legende: string; clients: { nom_public: string }; story_medias: { src: string; largeur: number; hauteur: number }[] }>("stories", {
      ...ici, select: "id,legende,clients(nom_public),story_medias(src,largeur,hauteur)", moderation: "eq.publie", "story_medias.type": "eq.photo", order: "cree_le.desc", limit: "8",
    }),
  ]);
  const aime = new Map(appreciations.map((a) => [a.plat_id, a]));
  const nomPlat = new Map(plats.map((p) => [p.id, p.nom]));
  const auMenu = plats.filter((p) => !p.retire_le).map((p) => ({ ...p, photo: photoSure(p.photo), aime: aime.get(p.id) ?? null }));
  return {
    ...r,
    horaires: horairesSurs(r.horaires),
    photo: photoSure(r.photo),
    menu: categories.map((c) => ({ ...c, plats: auMenu.filter((p) => p.categorie_id === c.id) })).filter((c) => c.plats.length),
    recompenses,
    avis: avis.map((a) => ({
      id: a.id, nom: a.clients?.nom_public ?? a.pseudo ?? "Client de passage", avatar: a.clients?.avatar ?? null, commentaire: a.commentaire, cree_le: a.cree_le, nb_coeurs: a.nb_coeurs,
      plats: a.avis_plats.flatMap((x) => { const nom = nomPlat.get(x.plat_id); return nom ? [{ nom, note: x.note }] : []; }), reponse: [a.reponses].flat()[0]?.texte ?? null,
    })),
    stories: stories.flatMap((s) => (s.story_medias[0] ? [{ id: s.id, nom: s.clients.nom_public, legende: s.legende, ...s.story_medias[0] }] : [])),
  };
}
