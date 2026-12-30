import type { MetadataRoute } from "next";
import { platRacontable } from "@/domain/structure";
import { parVille } from "@/domain/villes";
import { lireAvis, listerRepas, listerRestaurants } from "@/donnees/lire";
import { absolu, toutReel } from "@/site";

// Une base muette donne une erreur, pas un plan vide : les moteurs gardent alors le précédent.
export const dynamic = "force-dynamic";

/** Les pages à découvrir. Jamais un contenu d'exemple (voir `toutReel`). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [tous, repas, recents] = await Promise.all([listerRestaurants(), listerRepas(), lireAvis({ limite: 500 })]);
  const vrais = tous.filter((r) => !r.exemple);
  const avis = new Map<string, string>();
  for (const a of recents) if (!avis.has(a.restaurant.slug)) avis.set(a.restaurant.slug, a.cree_le);
  const page = (chemin: string, lastModified?: string, photo?: string | null): MetadataRoute.Sitemap[number] => ({ url: absolu(chemin), ...(lastModified && { lastModified }), ...(photo && { images: [absolu(photo)] }) });
  return [
    ...["/a-propos", "/avis", "/regles", "/confidentialite"].map((c) => page(c)),
    ...(toutReel(tous) ? ["/", "/restaurants", "/repas", "/commentaires", "/story"].map((c) => page(c, recents[0]?.cree_le)) : []),
    ...parVille(tous).filter((v) => toutReel(v.restaurants)).map((v) => page(`/restaurants/${v.slug}`)),
    ...vrais.map((r) => page(`/r/${r.slug}`, avis.get(r.slug) ?? r.cree_le, r.photo)),
    ...vrais.filter((r) => avis.has(r.slug)).map((r) => page(`/r/${r.slug}/avis`, avis.get(r.slug))),
    ...repas.filter((p) => !p.restaurant.exemple && platRacontable(p)).map((p) => page(`/r/${p.restaurant.slug}/${p.slug}`, undefined, p.photo)),
  ];
}
