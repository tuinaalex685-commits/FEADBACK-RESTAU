import type { MetadataRoute } from "next";
import { platRacontable } from "@/domain/structure";
import { catalogueReel, lireAvis, listerPourMoteurs } from "@/donnees/lire";
import { absolu } from "@/site";

// Une base muette donne une erreur, pas un plan vide : les moteurs gardent alors le précédent.
export const dynamic = "force-dynamic";
/** Un plan ne peut pas dépasser 50 000 adresses. Au-delà, il faudra le découper en plusieurs fichiers. */
const MAX = 50_000;

/** Les pages à découvrir. Jamais un contenu d'exemple (voir `catalogueReel`). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ restaurants, repas }, reel, recents] = await Promise.all([listerPourMoteurs(), catalogueReel(), lireAvis({ limite: 500 })]);
  const avis = new Map<string, string>();
  for (const a of recents) if (!avis.has(a.restaurant.slug)) avis.set(a.restaurant.slug, a.cree_le);
  const villes = [...new Set(restaurants.map((r) => r.ville_slug))].filter(Boolean).sort();
  const villesReelles = (await Promise.all(villes.map(async (v) => ((await catalogueReel(v)) ? [v] : [])))).flat();
  const page = (chemin: string, lastModified?: string, photo?: string | null): MetadataRoute.Sitemap[number] => ({ url: absolu(chemin), ...(lastModified && { lastModified }), ...(photo && { images: [absolu(photo)] }) });
  const pages = [
    ...["/a-propos", "/avis", "/regles", "/confidentialite"].map((c) => page(c)),
    ...(reel ? ["/", "/restaurants", "/repas", "/commentaires", "/story"].map((c) => page(c, recents[0]?.cree_le)) : []),
    ...villesReelles.map((v) => page(`/restaurants/${v}`)),
    ...restaurants.map((r) => page(`/r/${r.slug}`, avis.get(r.slug) ?? r.cree_le, r.photo)),
    ...restaurants.filter((r) => r.nb_avis).map((r) => page(`/r/${r.slug}/avis`, avis.get(r.slug))),
    ...repas.filter(platRacontable).map((p) => page(`/r/${p.restaurant.slug}/${p.slug}`, undefined, p.photo)),
  ];
  if (pages.length > MAX) console.error(`Plan du site : ${pages.length} adresses, ${pages.length - MAX} laissées de côté. À découper.`);
  return pages.slice(0, MAX);
}
