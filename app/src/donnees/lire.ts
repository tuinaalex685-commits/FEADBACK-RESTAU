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

async function demander(table: string, filtres: Record<string, string>, entetes?: Record<string, string>) {
  const r = await fetch(`${URL_BASE}/rest/v1/${table}?${new URLSearchParams(filtres)}`, {
    headers: { apikey: CLE_PUBLIABLE, ...entetes },
    next: { revalidate: 30 },
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`Lecture de ${table} impossible (${r.status})`);
  return r;
}
const lire = async <T>(table: string, filtres: Record<string, string>) => (await demander(table, filtres)).json() as Promise<T[]>;

/** Le nombre de lignes, compté par la base sans les transporter (« 0-0/57 »). */
async function compter(table: string, filtres: Record<string, string>) {
  const r = await demander(table, { ...filtres, select: "id", limit: "1" }, { Prefer: "count=exact" });
  return Number(r.headers.get("content-range")?.split("/")[1]) || 0;
}

/** Toutes les lignes, au-delà des 1 000 que l'API rend à la fois. L'ordre doit être unique (finir par une clé). */
const lireTout = <T>(table: string, filtres: Record<string, string>) =>
  parPages<T>((debut, taille) => lire<T>(table, { ...filtres, offset: String(debut), limit: String(taille) }));

export type RestaurantListe = { id: string; exemple: boolean; cree_le: string; slug: string; nom: string; accroche: string; photo: string | null; quartier: string; ville: string; horaires: Horaire[]; prix: { min: number; max: number } | null; nbPlats: number; apercu: string[] };

export async function listerRestaurants(): Promise<RestaurantListe[]> {
  const lignes = await lireTout<Omit<RestaurantListe, "prix" | "nbPlats" | "apercu"> & { plats: { prix: number; photo?: string | null }[] }>("restaurants", {
    select: "id,exemple,cree_le,slug,nom,accroche,photo,quartier,ville,horaires,plats(prix,photo)",
    "plats.retire_le": "is.null", "plats.order": "cree_le,id",
    // Par nom, jamais par note : TablePulse ne classe pas les restaurants entre eux (D-01).
    order: "nom,id",
  });
  return lignes.map(({ plats, ...r }) => {
    const p = plats.map((x) => x.prix), photo = photoSure(r.photo);
    // Trois assiettes pour la carte du restaurant, sans répéter sa photo de profil.
    const apercu = plats.flatMap((x) => photoSure(x.photo) ?? []).filter((x) => x !== photo).slice(0, 3);
    return { ...r, apercu, horaires: horairesSurs(r.horaires), photo, nbPlats: p.length, prix: p.length ? { min: Math.min(...p), max: Math.max(...p) } : null };
  });
}

export type PlatMenu = { id: string; slug: string; categorie_id: string; nom: string; description: string; prix: number; photo: string | null; credit: CreditPhoto | null; disponible: boolean; aime: { bons: number; nombre: number } | null };
export type Enseigne = { slug: string; nom: string; exemple: boolean; photo: string | null };
/** `globale` : l'appréciation d'ensemble. `retire` : le plat n'est plus au menu, il n'a donc plus de page. */
export type AvisPublic = { id: string; restaurant: Enseigne; nom: string; anonyme: boolean; globale: Note | null; avatar: string | null; commentaire: string; cree_le: string; plats: { slug: string; nom: string; note: Note | null; retire: boolean }[]; reponse: string | null };
export type StoryPublique = { id: string; restaurant: Enseigne; nom: string; avatar: string | null; legende: string; cree_le: string; src: string; largeur: number; hauteur: number };

// Selon la version de l'API, une relation unique arrive seule ou dans une liste.
type Reponse = { texte: string };
type Quoi = { restaurantId?: string; limite: number };
const PUBLIES = { moderation: "eq.publie", commentaire: "not.is.null" };
const enseignes = async () => new Map((await lireTout<Enseigne & { id: string }>("restaurants", { select: "id,slug,nom,exemple,photo", order: "nom,id" })).map(({ id, ...r }) => [id, { ...r, photo: photoSure(r.photo) }]));
const du = (id?: string): Record<string, string> => (id ? { restaurant_id: `eq.${id}` } : {});

/** Le nom des plats cités. S'il manque, l'avis s'affiche sans lui : la page ne tombe pas pour autant. */
async function nommerPlats(ids: string[]) {
  const lots = await Promise.all(enLots(ids, 100).map((lot) =>
    lire<{ id: string; slug: string; nom: string; retire_le: string | null }>("plats", { id: `in.(${lot.join(",")})`, select: "id,slug,nom,retire_le" }).catch((e) => { console.error(e); return []; })));
  return new Map(lots.flat().map((p) => [p.id, p]));
}

/** Commentaires publiés, du plus récent au plus ancien : de tous, d'un restaurant ou d'un seul plat. */
export async function lireAvis({ restaurantId, platId, limite, debut = 0 }: Quoi & { platId?: string; debut?: number }): Promise<AvisPublic[]> {
  const [noms, avis] = await Promise.all([
    enseignes(),
    lire<{ id: string; restaurant_id: string; pseudo: string | null; note_globale: Note | null; commentaire: string; cree_le: string; clients: { nom_public: string; avatar: string | null } | null; avis_plats: { plat_id: string; note: Note | null }[]; reponses: Reponse | Reponse[] | null }>("avis", {
      ...du(restaurantId), ...PUBLIES, ...(platId && { "avis_plats.plat_id": `eq.${platId}` }),
      select: `id,restaurant_id,pseudo,note_globale,commentaire,cree_le,clients(nom_public,avatar),avis_plats${platId ? "!inner" : ""}(plat_id,note),reponses(texte)`,
      "avis_plats.limit": "12", order: "cree_le.desc,id", limit: String(limite), offset: String(debut),
    }),
  ]);
  // Même retiré du menu, un plat reste nommé dans les anciens avis.
  const ids = [...new Set(avis.flatMap((a) => a.avis_plats.map((p) => p.plat_id)))].sort();
  const plats = await nommerPlats(ids);
  return avis.flatMap((a) => {
    const restaurant = noms.get(a.restaurant_id);
    return restaurant ? [{
      id: a.id, restaurant, nom: a.clients?.nom_public ?? a.pseudo ?? "Client de passage", anonyme: !a.clients && !a.pseudo, globale: a.note_globale, avatar: photoSure(a.clients?.avatar), commentaire: a.commentaire, cree_le: a.cree_le,
      plats: a.avis_plats.flatMap(({ plat_id, note }) => { const p = plats.get(plat_id); return p ? [{ slug: p.slug, nom: p.nom, note, retire: p.retire_le !== null }] : []; }),
      reponse: [a.reponses].flat()[0]?.texte ?? null,
    }] : [];
  });
}

export async function lireStories({ restaurantId, limite }: Quoi): Promise<StoryPublique[]> {
  const [noms, stories] = await Promise.all([
    enseignes(),
    lire<{ id: string; restaurant_id: string; legende: string; cree_le: string; clients: { nom_public: string; avatar: string | null }; story_medias: { src: string; largeur: number; hauteur: number }[] }>("stories", {
      ...du(restaurantId), select: "id,restaurant_id,legende,cree_le,clients(nom_public,avatar),story_medias(src,largeur,hauteur)", moderation: "eq.publie", "story_medias.type": "eq.photo", order: "cree_le.desc", limit: String(limite),
    }),
  ]);
  return stories.flatMap((s) => {
    const restaurant = noms.get(s.restaurant_id), media = s.story_medias[0], src = photoSure(media?.src);
    return restaurant && src ? [{ id: s.id, restaurant, nom: s.clients.nom_public, avatar: photoSure(s.clients.avatar), legende: s.legende, cree_le: s.cree_le, src, largeur: media.largeur, hauteur: media.hauteur }] : [];
  });
}

export type RepasPublic = { id: string; cree_le: string; slug: string; nom: string; description: string; prix: number; photo: string | null; credit: CreditPhoto | null; disponible: boolean; restaurant: Enseigne & { ville: string }; aime: { bons: number; nombre: number } | null };

/** Les repas de tous les menus, par nom. À plusieurs milliers de repas, la recherche devra passer côté base. */
export async function listerRepas(): Promise<RepasPublic[]> {
  const [plats, appreciations] = await Promise.all([
    lireTout<Omit<RepasPublic, "aime" | "restaurant"> & { restaurants: RepasPublic["restaurant"] | null }>("plats", { select: "id,cree_le,slug,nom,description,prix,photo,credit,disponible,restaurants(slug,nom,ville,exemple,photo)", retire_le: "is.null", order: "nom,id" }),
    lireTout<{ plat_id: string; bons: number; nombre: number }>("appreciations", { select: "plat_id,bons,nombre", order: "plat_id" }),
  ]);
  const aime = new Map(appreciations.map((a) => [a.plat_id, a]));
  return plats.flatMap(({ restaurants, ...p }) => (restaurants ? [{ ...p, photo: photoSure(p.photo), restaurant: { ...restaurants, photo: photoSure(restaurants.photo) }, aime: aime.get(p.id) ?? null }] : []));
}

type Fiche = {
  id: string; exemple: boolean; slug: string; nom: string; accroche: string; description: string; photo: string | null; quartier: string; ville: string; adresse: string;
  lat: number | null; lng: number | null; telephone: string | null; whatsapp: string | null; horaires: Horaire[]; points_par_visite: number;
};
/** `nbAvis` : les avis écrits. `recommandation` : les réponses à « Vous le recommandez ? », avis écrits ou non. */
export type Profil = Fiche & { nbAvis: number; recommandation: { oui: number; nombre: number }; menu: { id: string; nom: string; plats: PlatMenu[] }[]; recompenses: { id: string; nom: string; description: string; points: number }[]; avis: AvisPublic[]; stories: StoryPublique[] };

const SLUG = /^[a-z0-9-]{1,60}$/;

export async function lireProfil(slug: string): Promise<Profil | null> {
  if (!SLUG.test(slug)) return null;
  const [r] = await lire<Fiche>("restaurants", { slug: `eq.${slug}`, select: "id,exemple,slug,nom,accroche,description,photo,quartier,ville,adresse,lat,lng,telephone,whatsapp,horaires,points_par_visite" });
  if (!r) return null;
  const ici = { restaurant_id: `eq.${r.id}` };
  const [categories, plats, appreciations, recompenses, avis, stories, nbAvis, oui, nombre] = await Promise.all([
    lire<{ id: string; nom: string }>("categories", { ...ici, select: "id,nom", order: "ordre" }),
    lire<Omit<PlatMenu, "aime">>("plats", { ...ici, retire_le: "is.null", select: "id,slug,categorie_id,nom,description,prix,photo,credit,disponible", order: "cree_le,nom" }),
    lire<{ plat_id: string; bons: number; nombre: number }>("appreciations", { ...ici, select: "plat_id,bons,nombre" }),
    lire<Profil["recompenses"][number]>("recompenses", { ...ici, select: "id,nom,description,points", actif: "is.true", points: "gt.0", order: "points" }),
    lireAvis({ restaurantId: r.id, limite: 8 }),
    lireStories({ restaurantId: r.id, limite: 8 }),
    compter("avis", { ...ici, ...PUBLIES }),
    compter("avis", { ...ici, moderation: "eq.publie", recommande: "is.true" }),
    compter("avis", { ...ici, moderation: "eq.publie", recommande: "not.is.null" }),
  ]);
  const aime = new Map(appreciations.map((a) => [a.plat_id, a]));
  const auMenu = plats.map((p) => ({ ...p, photo: photoSure(p.photo), aime: aime.get(p.id) ?? null }));
  return {
    ...r,
    nbAvis,
    recommandation: { oui, nombre },
    horaires: horairesSurs(r.horaires),
    photo: photoSure(r.photo),
    menu: categories.map((c) => ({ ...c, plats: auMenu.filter((p) => p.categorie_id === c.id) })).filter((c) => c.plats.length),
    recompenses,
    avis,
    stories,
  };
}
