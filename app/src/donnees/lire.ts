import "server-only";
import { horairesSurs, photoSure } from "@/domain/confiance";
import { enLots, parPages } from "@/domain/lots";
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

/** Toutes les lignes, au-delà des 1 000 que l'API rend à la fois. L'ordre doit être unique (finir par une clé). */
const lireTout = <T>(table: string, filtres: Record<string, string>) =>
  parPages<T>((debut, taille) => lire<T>(table, { ...filtres, offset: String(debut), limit: String(taille) }));

export type RestaurantListe = { id: string; slug: string; nom: string; accroche: string; photo: string | null; quartier: string; ville: string; horaires: Horaire[]; prix: { min: number; max: number } | null; nbPlats: number };

export async function listerRestaurants(): Promise<RestaurantListe[]> {
  const lignes = await lireTout<Omit<RestaurantListe, "prix" | "nbPlats"> & { plats: { prix: number }[] }>("restaurants", {
    select: "id,slug,nom,accroche,photo,quartier,ville,horaires,plats(prix)",
    "plats.retire_le": "is.null",
    // Par nom, jamais par note : TablePulse ne classe pas les restaurants entre eux (D-01).
    order: "nom,id",
  });
  return lignes.map(({ plats, ...r }) => {
    const p = plats.map((x) => x.prix);
    return { ...r, horaires: horairesSurs(r.horaires), photo: photoSure(r.photo), nbPlats: p.length, prix: p.length ? { min: Math.min(...p), max: Math.max(...p) } : null };
  });
}

export type PlatMenu = { id: string; slug: string; categorie_id: string; nom: string; description: string; prix: number; photo: string | null; credit: CreditPhoto | null; disponible: boolean; aime: { bons: number; nombre: number } | null };
type Enseigne = { slug: string; nom: string };
export type AvisPublic = { id: string; restaurant: Enseigne; nom: string; avatar: string | null; commentaire: string; cree_le: string; plats: { slug: string; nom: string; note: Note | null }[]; reponse: string | null };
export type StoryPublique = { id: string; restaurant: Enseigne; nom: string; legende: string; cree_le: string; src: string; largeur: number; hauteur: number };

// Selon la version de l'API, une relation unique arrive seule ou dans une liste.
type Reponse = { texte: string };
type Quoi = { restaurantId?: string; limite: number };
const enseignes = async () => new Map((await lireTout<Enseigne & { id: string }>("restaurants", { select: "id,slug,nom", order: "nom,id" })).map((r) => [r.id, { slug: r.slug, nom: r.nom }]));
const du = (id?: string): Record<string, string> => (id ? { restaurant_id: `eq.${id}` } : {});

/** Le nom des plats cités. S'il manque, l'avis s'affiche sans lui : la page ne tombe pas pour autant. */
async function nommerPlats(ids: string[]) {
  const lots = await Promise.all(enLots(ids, 100).map((lot) =>
    lire<Enseigne & { id: string }>("plats", { id: `in.(${lot.join(",")})`, select: "id,slug,nom" }).catch((e) => { console.error(e); return []; })));
  return new Map(lots.flat().map((p) => [p.id, p]));
}

/** Commentaires publiés, du plus récent au plus ancien : d'un restaurant, ou de tous. */
export async function lireAvis({ restaurantId, limite }: Quoi): Promise<AvisPublic[]> {
  const [noms, avis] = await Promise.all([
    enseignes(),
    lire<{ id: string; restaurant_id: string; pseudo: string | null; commentaire: string; cree_le: string; clients: { nom_public: string; avatar: string | null } | null; avis_plats: { plat_id: string; note: Note | null }[]; reponses: Reponse | Reponse[] | null }>("avis", {
      ...du(restaurantId), select: "id,restaurant_id,pseudo,commentaire,cree_le,clients(nom_public,avatar),avis_plats(plat_id,note),reponses(texte)", moderation: "eq.publie", commentaire: "not.is.null", "avis_plats.limit": "12", order: "cree_le.desc", limit: String(limite),
    }),
  ]);
  // Même retiré du menu, un plat reste nommé dans les anciens avis.
  const ids = [...new Set(avis.flatMap((a) => a.avis_plats.map((p) => p.plat_id)))].sort();
  const plats = await nommerPlats(ids);
  return avis.flatMap((a) => {
    const restaurant = noms.get(a.restaurant_id);
    return restaurant ? [{
      id: a.id, restaurant, nom: a.clients?.nom_public ?? a.pseudo ?? "Client de passage", avatar: photoSure(a.clients?.avatar), commentaire: a.commentaire, cree_le: a.cree_le,
      plats: a.avis_plats.flatMap(({ plat_id, note }) => { const p = plats.get(plat_id); return p ? [{ slug: p.slug, nom: p.nom, note }] : []; }),
      reponse: [a.reponses].flat()[0]?.texte ?? null,
    }] : [];
  });
}

export async function lireStories({ restaurantId, limite }: Quoi): Promise<StoryPublique[]> {
  const [noms, stories] = await Promise.all([
    enseignes(),
    lire<{ id: string; restaurant_id: string; legende: string; cree_le: string; clients: { nom_public: string }; story_medias: { src: string; largeur: number; hauteur: number }[] }>("stories", {
      ...du(restaurantId), select: "id,restaurant_id,legende,cree_le,clients(nom_public),story_medias(src,largeur,hauteur)", moderation: "eq.publie", "story_medias.type": "eq.photo", order: "cree_le.desc", limit: String(limite),
    }),
  ]);
  return stories.flatMap((s) => {
    const restaurant = noms.get(s.restaurant_id), media = s.story_medias[0], src = photoSure(media?.src);
    return restaurant && src ? [{ id: s.id, restaurant, nom: s.clients.nom_public, legende: s.legende, cree_le: s.cree_le, src, largeur: media.largeur, hauteur: media.hauteur }] : [];
  });
}

export type RepasPublic = { id: string; slug: string; nom: string; description: string; prix: number; photo: string | null; credit: CreditPhoto | null; disponible: boolean; restaurant: Enseigne & { ville: string }; aime: { bons: number; nombre: number } | null };

/** Les repas de tous les menus, par nom. À plusieurs milliers de repas, la recherche devra passer côté base. */
export async function listerRepas(): Promise<RepasPublic[]> {
  const [plats, appreciations] = await Promise.all([
    lireTout<Omit<RepasPublic, "aime" | "restaurant"> & { restaurants: RepasPublic["restaurant"] | null }>("plats", { select: "id,slug,nom,description,prix,photo,credit,disponible,restaurants(slug,nom,ville)", retire_le: "is.null", order: "nom,id" }),
    lireTout<{ plat_id: string; bons: number; nombre: number }>("appreciations", { select: "plat_id,bons,nombre", order: "plat_id" }),
  ]);
  const aime = new Map(appreciations.map((a) => [a.plat_id, a]));
  return plats.flatMap(({ restaurants, ...p }) => (restaurants ? [{ ...p, photo: photoSure(p.photo), restaurant: restaurants, aime: aime.get(p.id) ?? null }] : []));
}

type Fiche = {
  id: string; slug: string; nom: string; accroche: string; description: string; photo: string | null; quartier: string; ville: string; adresse: string;
  lat: number | null; lng: number | null; telephone: string | null; whatsapp: string | null; horaires: Horaire[]; points_par_visite: number;
};
export type Profil = Fiche & { menu: { id: string; nom: string; plats: PlatMenu[] }[]; recompenses: { id: string; nom: string; description: string; points: number }[]; avis: AvisPublic[]; stories: StoryPublique[] };

const SLUG = /^[a-z0-9-]{1,60}$/;

export async function lireProfil(slug: string): Promise<Profil | null> {
  if (!SLUG.test(slug)) return null;
  const [r] = await lire<Fiche>("restaurants", { slug: `eq.${slug}`, select: "id,slug,nom,accroche,description,photo,quartier,ville,adresse,lat,lng,telephone,whatsapp,horaires,points_par_visite" });
  if (!r) return null;
  const ici = { restaurant_id: `eq.${r.id}` };
  const [categories, plats, appreciations, recompenses, avis, stories] = await Promise.all([
    lire<{ id: string; nom: string }>("categories", { ...ici, select: "id,nom", order: "ordre" }),
    lire<Omit<PlatMenu, "aime">>("plats", { ...ici, retire_le: "is.null", select: "id,slug,categorie_id,nom,description,prix,photo,credit,disponible", order: "cree_le,nom" }),
    lire<{ plat_id: string; bons: number; nombre: number }>("appreciations", { ...ici, select: "plat_id,bons,nombre" }),
    lire<Profil["recompenses"][number]>("recompenses", { ...ici, select: "id,nom,description,points", actif: "is.true", points: "gt.0", order: "points" }),
    lireAvis({ restaurantId: r.id, limite: 8 }),
    lireStories({ restaurantId: r.id, limite: 8 }),
  ]);
  const aime = new Map(appreciations.map((a) => [a.plat_id, a]));
  const auMenu = plats.map((p) => ({ ...p, photo: photoSure(p.photo), aime: aime.get(p.id) ?? null }));
  return {
    ...r,
    horaires: horairesSurs(r.horaires),
    photo: photoSure(r.photo),
    menu: categories.map((c) => ({ ...c, plats: auMenu.filter((p) => p.categorie_id === c.id) })).filter((c) => c.plats.length),
    recompenses,
    avis,
    stories,
  };
}
