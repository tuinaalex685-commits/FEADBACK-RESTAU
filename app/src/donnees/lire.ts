import "server-only";
import { horairesSurs, photoSure } from "@/domain/confiance";
import { BUDGETS } from "@/domain/budgets";
import { enLots, parPages } from "@/domain/lots";
import type { CreditPhoto, Horaire, Note } from "@/domain/types";

/**
 * Lecture PUBLIQUE de la base, côté serveur, avec la clé publiable : elle n'ouvre que ce que les règles
 * de `supabase/migrations` autorisent à un visiteur. Adresse et clé sont publiques par nature, pas secrètes.
 */
const URL_BASE = process.env.SUPABASE_URL ?? "https://qdhqgtbjkabmrhpzliar.supabase.co";
const CLE_PUBLIABLE = process.env.SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_E2F3zbQkdajOK86ldM6rZw_2wcVBRwe";

async function lire<T>(table: string, filtres: Record<string, string>, fraicheur = 30): Promise<T[]> {
  const r = await fetch(`${URL_BASE}/rest/v1/${table}?${new URLSearchParams(filtres)}`, {
    headers: { apikey: CLE_PUBLIABLE },
    next: { revalidate: fraicheur },
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`Lecture de ${table} impossible (${r.status})`);
  return r.json();
}
/** Une fonction de la base (`supabase/migrations`). Un paramètre absent garde sa valeur par défaut. */
type Params = Record<string, string | number | undefined>;
const appeler = <T>(fonction: string, params: Params, select: string, fraicheur = 60) =>
  lire<T>(`rpc/${fonction}`, { ...Object.fromEntries(Object.entries(params).flatMap(([c, v]) => (v === undefined || v === "" ? [] : [[c, String(v)]]))), select }, fraicheur);

/**
 * Toutes les lignes, au-delà des 1 000 que l'API rend à la fois. L'ordre doit être unique (finir par une clé).
 * Réservé au plan du site : une page vue par un visiteur ne lit JAMAIS une table entière.
 */
async function lireTout<T>(table: string, filtres: Record<string, string>) {
  const tout = await parPages<T>((debut, taille) => lire<T>(table, { ...filtres, offset: String(debut), limit: String(taille) }, 3600), 1000, PAGES);
  if (tout.length >= PAGES * 1000) console.error(`Plan du site : ${table} dépasse ${PAGES * 1000} lignes, la suite n'est pas lue. À découper.`);
  return tout;
}
const PAGES = 45;

export type RestaurantListe = { id: string; exemple: boolean; cree_le: string; slug: string; nom: string; accroche: string; photo: string | null; quartier: string; ville: string; horaires: Horaire[]; prix: { min: number; max: number } | null; nbPlats: number; apercu: string[] };

const SLUG = /^[a-z0-9-]{1,60}$/;
type LigneRestaurant = Omit<RestaurantListe, "prix" | "nbPlats" | "apercu"> & { plats: { prix: number; photo: string | null }[] };
const RESTAURANT = "id,exemple,cree_le,slug,nom,accroche,photo,quartier,ville,horaires,plats(prix,photo)";

const enListe = ({ plats, ...r }: LigneRestaurant): RestaurantListe => {
  const p = plats.map((x) => x.prix), photo = photoSure(r.photo);
  // Trois assiettes pour la carte du restaurant, sans répéter sa photo de profil.
  const apercu = plats.flatMap((x) => photoSure(x.photo) ?? []).filter((x) => x !== photo).slice(0, 3);
  return { ...r, apercu, horaires: horairesSurs(r.horaires), photo, nbPlats: p.length, prix: p.length ? { min: Math.min(...p), max: Math.max(...p) } : null };
};

/**
 * La fonction dit lesquels et dans quel ordre ; leurs plats au menu se lisent ensuite. En deux temps, car l'API refuse de
 * filtrer les plats d'un restaurant (`plats.retire_le`) quand la liste vient d'une fonction.
 */
async function restaurantsPar(fonction: string, params: Params, fraicheur = 60): Promise<RestaurantListe[]> {
  const ids = (await appeler<{ id: string }>(fonction, params, "id", fraicheur)).map((r) => r.id);
  const lots = await Promise.all(enLots(ids, 100).map((lot) => lire<LigneRestaurant>("restaurants", { id: `in.(${[...lot].sort().join(",")})`, select: RESTAURANT, "plats.retire_le": "is.null", "plats.order": "cree_le,id" }, fraicheur)));
  const lus = new Map(lots.flat().map((r) => [r.id, enListe(r)]));
  return ids.flatMap((id) => lus.get(id) ?? []);
}

/** Par nom, jamais par note : TablePulse ne classe pas les restaurants entre eux (D-01). */
export const chercherRestaurants = ({ texte, limite }: { texte?: string; limite: number }) => restaurantsPar("rechercher_restaurants", { p_texte: texte, p_limite: limite });

/**
 * L'accueil a peu de places : le groupe change toutes les heures, et chacun y passe à son tour (D-01). `pas` : le plus petit
 * nombre de places où ce groupe est montré. La page d'une ville, elle, garde son ordre toute la journée.
 */
const HEURE = 3_600_000, JOUR = 24 * HEURE;
const tour = (maintenant: string, periode = HEURE) => Math.floor(Date.parse(maintenant) / periode);
export const restaurantsDuMoment = (maintenant: string, places: number, pas = places) => restaurantsPar("restaurants_a_tour_de_role", { p_tour: tour(maintenant), p_nombre: places, p_pas: pas });
export const restaurantsDeLaVille = (maintenant: string, ville: string, places: number, pas: number) => restaurantsPar("restaurants_a_tour_de_role", { p_tour: tour(maintenant, JOUR), p_nombre: places, p_pas: pas, p_ville: ville });

/** Celui qui suit, par nom, en boucle. Aucun s'il est seul. */
export const restaurantSuivant = async (id: string): Promise<RestaurantListe | undefined> => (await restaurantsPar("restaurant_suivant", { p_id: id }, 300))[0];

/** Pour choisir un restaurant dans une liste : son nom et son adresse web, rien de plus. */
export const nommerRestaurants = (texte: string, limite: number) =>
  appeler<{ slug: string; nom: string; ville: string }>("rechercher_restaurants", { p_texte: texte, p_limite: limite }, "slug,nom,ville");

export async function trouverRestaurant(slug: unknown) {
  if (typeof slug !== "string" || !SLUG.test(slug)) return undefined;
  return (await lire<{ id: string; slug: string; nom: string }>("restaurants", { slug: `eq.${slug}`, select: "id,slug,nom" }))[0];
}

/** Vrai si la page ne montre que de vrais restaurants : condition pour la proposer aux moteurs de recherche. */
export async function catalogueReel(ville?: string): Promise<boolean> {
  const un = (exemple: boolean) => lire("restaurants", { select: "id", exemple: `is.${exemple}`, ...(ville && { ville_slug: `eq.${ville}` }), limit: "1" }, 300);
  const [vrais, exemples] = await Promise.all([un(false), un(true)]);
  return vrais.length > 0 && !exemples.length;
}

/** `servis`, `petit`, `moyen` : les plats servis aujourd'hui, au total et dans chaque budget de l'accueil. */
export type VilleResumee = { slug: string; nom: string; restaurants: number; repas: number; prix_min: number | null; prix_max: number | null; servis: number; servis_petit: number; servis_moyen: number };
const villes = (ville?: string) => appeler<VilleResumee>("resumer_villes", { p_petit: BUDGETS.petit, p_moyen: BUDGETS.moyen, p_ville: ville }, "*", 300);
/** Les plus grandes villes d'abord, 200 au plus. */
export const resumerVilles = () => villes();
export const trouverVille = async (slug: unknown) => (typeof slug === "string" && SLUG.test(slug) ? (await villes(slug))[0] : undefined);

export type PlatMenu = { id: string; slug: string; categorie_id: string; nom: string; description: string; prix: number; photo: string | null; credit: CreditPhoto | null; disponible: boolean; aime: { bons: number; nombre: number } | null };
export type Enseigne = { slug: string; nom: string; exemple: boolean; photo: string | null };
/** `globale` : l'appréciation d'ensemble. `retire` : le plat n'est plus au menu, il n'a donc plus de page. */
export type AvisPublic = { id: string; restaurant: Enseigne; nom: string; anonyme: boolean; globale: Note | null; avatar: string | null; commentaire: string; cree_le: string; plats: { slug: string; nom: string; note: Note | null; retire: boolean }[]; reponse: string | null };
export type StoryPublique = { id: string; restaurant: Enseigne; nom: string; avatar: string | null; legende: string; cree_le: string; src: string; largeur: number; hauteur: number };

// Selon la version de l'API, une relation unique arrive seule ou dans une liste.
type Reponse = { texte: string };
type Quoi = { restaurantId?: string | string[]; limite: number };
const PUBLIES = { moderation: "eq.publie", commentaire: "not.is.null" };
const du = (id?: string | string[]): Record<string, string> => (id ? { restaurant_id: Array.isArray(id) ? `in.(${id.join(",")})` : `eq.${id}` } : {});

/** Seulement les restaurants cités par la page, jamais tous. */
async function enseignes(lignes: { restaurant_id: string }[]) {
  const ids = [...new Set(lignes.map((l) => l.restaurant_id))].sort();
  const lots = await Promise.all(enLots(ids, 100).map((lot) => lire<Enseigne & { id: string }>("restaurants", { id: `in.(${lot.join(",")})`, select: "id,slug,nom,exemple,photo" }, 60)));
  return new Map(lots.flat().map(({ id, ...r }) => [id, { ...r, photo: photoSure(r.photo) }]));
}

/** Le nom des plats cités. S'il manque, l'avis s'affiche sans lui : la page ne tombe pas pour autant. */
async function nommerPlats(ids: string[]) {
  const lots = await Promise.all(enLots(ids, 100).map((lot) =>
    lire<{ id: string; slug: string; nom: string; retire_le: string | null }>("plats", { id: `in.(${lot.join(",")})`, select: "id,slug,nom,retire_le" }).catch((e) => { console.error(e); return []; })));
  return new Map(lots.flat().map((p) => [p.id, p]));
}

/** Commentaires publiés, du plus récent au plus ancien : de tous, d'un restaurant ou d'un seul plat. */
export async function lireAvis({ restaurantId, platId, limite, debut = 0 }: Quoi & { platId?: string; debut?: number }): Promise<AvisPublic[]> {
  const avis = await lire<{ id: string; restaurant_id: string; pseudo: string | null; note_globale: Note | null; commentaire: string; cree_le: string; clients: { nom_public: string; avatar: string | null } | null; avis_plats: { plat_id: string; note: Note | null }[]; reponses: Reponse | Reponse[] | null }>("avis", {
    ...du(restaurantId), ...PUBLIES, ...(platId && { "avis_plats.plat_id": `eq.${platId}` }),
    select: `id,restaurant_id,pseudo,note_globale,commentaire,cree_le,clients(nom_public,avatar),avis_plats${platId ? "!inner" : ""}(plat_id,note),reponses(texte)`,
    "avis_plats.limit": "12", order: "cree_le.desc,id", limit: String(limite), offset: String(debut),
  });
  // Même retiré du menu, un plat reste nommé dans les anciens avis.
  const ids = [...new Set(avis.flatMap((a) => a.avis_plats.map((p) => p.plat_id)))].sort();
  const [plats, noms] = await Promise.all([nommerPlats(ids), enseignes(avis)]);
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
  const stories = await lire<{ id: string; restaurant_id: string; legende: string; cree_le: string; clients: { nom_public: string; avatar: string | null }; story_medias: { src: string; largeur: number; hauteur: number }[] }>("stories", {
    ...du(restaurantId), select: "id,restaurant_id,legende,cree_le,clients(nom_public,avatar),story_medias(src,largeur,hauteur)", moderation: "eq.publie", "story_medias.type": "eq.photo", order: "cree_le.desc,id", limit: String(limite),
  });
  const noms = await enseignes(stories);
  return stories.flatMap((s) => {
    const restaurant = noms.get(s.restaurant_id), media = s.story_medias[0], src = photoSure(media?.src);
    return restaurant && src ? [{ id: s.id, restaurant, nom: s.clients.nom_public, avatar: photoSure(s.clients.avatar), legende: s.legende, cree_le: s.cree_le, src, largeur: media.largeur, hauteur: media.hauteur }] : [];
  });
}

export type RepasPublic = { id: string; cree_le: string; slug: string; nom: string; description: string; prix: number; photo: string | null; credit: CreditPhoto | null; disponible: boolean; restaurant: Enseigne & { ville: string }; aime: { bons: number; nombre: number } | null };

type LigneRepas = Omit<RepasPublic, "aime" | "restaurant"> & { nb_notes: number; nb_aimes: number; restaurants: RepasPublic["restaurant"] | null };
const REPAS = "id,cree_le,slug,nom,description,prix,photo,credit,disponible,nb_notes,nb_aimes,restaurants(slug,nom,ville,exemple,photo)";
const aimePar = (p: { nb_notes: number; nb_aimes: number }) => (p.nb_notes ? { bons: p.nb_aimes, nombre: p.nb_notes } : null);
const enRepas = ({ restaurants, nb_notes, nb_aimes, ...p }: LigneRepas): RepasPublic[] =>
  restaurants ? [{ ...p, photo: photoSure(p.photo), restaurant: { ...restaurants, photo: photoSure(restaurants.photo) }, aime: aimePar({ nb_notes, nb_aimes }) }] : [];

/** Les repas de tous les menus. La base cherche, trie et ne rend que `limite` lignes, les plats en photo d'abord. */
export type DemandeRepas = { texte?: string; ville?: string; tri?: "nom" | "prix"; limite: number };
export const chercherRepas = async ({ texte, ville, tri, limite }: DemandeRepas) =>
  (await appeler<LigneRepas>("rechercher_repas", { p_texte: texte, p_ville: ville, p_tri: tri, p_limite: limite }, REPAS)).flatMap(enRepas);

/** « Je mange où ? » : des plats servis aujourd'hui, dans cette ville et ce budget. Les restaurants y passent à tour de rôle. */
export const repasDuMoment = async (maintenant: string, { ville, budget, places }: { ville?: string; budget?: number; places: number }) =>
  (await appeler<LigneRepas>("repas_a_tour_de_role", { p_tour: tour(maintenant), p_ville: ville, p_budget: budget, p_nombre: places }, REPAS)).flatMap(enRepas);

/** Les plats en photo de quelques restaurants, du plus cher au moins cher. Autant pour chacun : un grand menu n'efface pas les autres. */
export const platsEnPhoto = async (restaurantIds: string[]) =>
  (await Promise.all(restaurantIds.map((id) => lire<LigneRepas>("plats", { ...du(id), retire_le: "is.null", disponible: "is.true", photo: "not.is.null", select: REPAS, order: "prix.desc,id", limit: "30" }, 60)))).flat().flatMap(enRepas);

/** Les photos dont l'auteur doit être cité. */
export const lireCredits = () => lire<{ id: string; nom: string; photo: string | null; credit: CreditPhoto }>("plats", { credit: "not.is.null", retire_le: "is.null", select: "id,nom,photo,credit", order: "nom,id", limit: "500" }, 3600);

/** Pour le plan du site : les vrais restaurants et leurs repas, sans aucun contenu d'exemple. */
export const listerPourMoteurs = async () => {
  const [restaurants, plats] = await Promise.all([
    lireTout<{ slug: string; ville_slug: string; cree_le: string; photo: string | null; nb_avis: number }>("restaurants", { exemple: "is.false", select: "slug,ville_slug,cree_le,photo,nb_avis", order: "nom,id" }),
    lireTout<LigneRepas>("plats", { retire_le: "is.null", "restaurants.exemple": "is.false", select: REPAS.replace("restaurants(", "restaurants!inner("), order: "nom,id" }),
  ]);
  return { restaurants: restaurants.map((r) => ({ ...r, photo: photoSure(r.photo) })), repas: plats.flatMap(enRepas) };
};

type Fiche = {
  id: string; exemple: boolean; slug: string; nom: string; accroche: string; description: string; photo: string | null; quartier: string; ville: string; adresse: string;
  lat: number | null; lng: number | null; telephone: string | null; whatsapp: string | null; horaires: Horaire[]; points_par_visite: number;
  nb_avis: number; nb_oui: number; nb_recommandations: number;
};
/** `nbAvis` : les avis écrits. `recommandation` : les réponses à « Vous le recommandez ? », avis écrits ou non. */
export type Profil = Omit<Fiche, "nb_avis" | "nb_oui" | "nb_recommandations"> & { nbAvis: number; recommandation: { oui: number; nombre: number }; menu: { id: string; nom: string; plats: PlatMenu[] }[]; recompenses: { id: string; nom: string; description: string; points: number }[]; avis: AvisPublic[]; stories: StoryPublique[] };

export async function lireProfil(slug: string): Promise<Profil | null> {
  if (!SLUG.test(slug)) return null;
  const [fiche] = await lire<Fiche>("restaurants", { slug: `eq.${slug}`, select: "id,exemple,slug,nom,accroche,description,photo,quartier,ville,adresse,lat,lng,telephone,whatsapp,horaires,points_par_visite,nb_avis,nb_oui,nb_recommandations" });
  if (!fiche) return null;
  const { nb_avis: nbAvis, nb_oui: oui, nb_recommandations: nombre, ...r } = fiche;
  const ici = { restaurant_id: `eq.${r.id}` };
  const [categories, plats, recompenses, avis, stories] = await Promise.all([
    lire<{ id: string; nom: string }>("categories", { ...ici, select: "id,nom", order: "ordre" }),
    lire<Omit<PlatMenu, "aime"> & { nb_notes: number; nb_aimes: number }>("plats", { ...ici, retire_le: "is.null", select: "id,slug,categorie_id,nom,description,prix,photo,credit,disponible,nb_notes,nb_aimes", order: "cree_le,nom" }),
    lire<Profil["recompenses"][number]>("recompenses", { ...ici, select: "id,nom,description,points", actif: "is.true", points: "gt.0", order: "points" }),
    lireAvis({ restaurantId: r.id, limite: 8 }),
    lireStories({ restaurantId: r.id, limite: 8 }),
  ]);
  const auMenu = plats.map(({ nb_notes, nb_aimes, ...p }) => ({ ...p, photo: photoSure(p.photo), aime: aimePar({ nb_notes, nb_aimes }) }));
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
