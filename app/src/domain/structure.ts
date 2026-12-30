import type { AvisPublic, PlatMenu, Profil, RepasPublic, RestaurantListe, StoryPublique } from "@/donnees/lire";
import type { Horaire } from "./types";

/**
 * Données structurées (schema.org) : la même information que la page, dans une forme que les moteurs lisent
 * sans se tromper. Règle : rien ici que le visiteur ne voie pas aussi à l'écran.
 */
type Noeud = Record<string, unknown>;
type Url = (chemin: string) => string;

const JOURS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** En dessous, une proportion ne veut rien dire : ni affichée, ni déclarée. */
export const AVIS_MIN = 5;
export type Recommandation = { oui: number; nombre: number };
export const pourcent = (r: Recommandation) => Math.round((r.oui / r.nombre) * 100);

const sansVide = (n: Noeud): Noeud => Object.fromEntries(Object.entries(n).filter(([, v]) => v !== null && v !== undefined && v !== "" && !(Array.isArray(v) && !v.length)));

export const organisation = (url: Url): Noeud => ({
  "@type": "Organization", "@id": url("/#organisation"), name: "TablePulse", url: url("/"), logo: url("/icon.svg"),
  description: "Les restaurants du Burkina Faso, leurs menus, leurs prix et les avis de clients qui y ont mangé.",
  areaServed: { "@type": "Country", name: "Burkina Faso" },
});
export const site = (url: Url): Noeud => ({ "@type": "WebSite", "@id": url("/#site"), name: "TablePulse", url: url("/"), inLanguage: "fr", publisher: { "@id": url("/#organisation") } });

export const filAriane = (url: Url, etapes: [nom: string, chemin: string][]): Noeud => ({
  "@type": "BreadcrumbList",
  itemListElement: etapes.map(([name, chemin], i) => ({ "@type": "ListItem", position: i + 1, name, item: url(chemin) })),
});

const horaires = (h: Horaire[]) => h.flatMap((x) => ("ferme" in x ? [] : [{ "@type": "OpeningHoursSpecification", dayOfWeek: JOURS[x.jour], opens: x.ouverture, closes: x.fermeture }]));

export const plat = (url: Url, r: { slug: string }, p: PlatMenu): Noeud => sansVide({
  "@type": "MenuItem", "@id": url(`/r/${r.slug}/${p.slug}#plat`), name: p.nom, description: p.description, url: url(`/r/${r.slug}/${p.slug}`), image: p.photo && url(p.photo),
  offers: { "@type": "Offer", price: p.prix, priceCurrency: "XOF", availability: `https://schema.org/${p.disponible ? "InStock" : "OutOfStock"}` },
});

/** Un avis sans nom, ou sans appréciation d'ensemble, reste sur la page mais n'est pas déclaré : Google le refuserait. */
export const avis = (liste: AvisPublic[]): Noeud[] => liste.flatMap((a) => (a.anonyme || !a.globale ? [] : [{
  "@type": "Review", author: { "@type": "Person", name: a.nom }, datePublished: a.cree_le, reviewBody: a.commentaire, inLanguage: "fr",
  reviewRating: { "@type": "Rating", ratingValue: a.globale, bestRating: 5, worstRating: 1 },
}]));

const photos = (url: Url, stories: StoryPublique[]): Noeud[] => stories.map((s) => ({
  "@type": "ImageObject", contentUrl: url(s.src), caption: s.legende, width: s.largeur, height: s.hauteur, datePublished: s.cree_le, creator: { "@type": "Person", name: s.nom },
}));

/** Le restaurant et ce que la page en montre. `menu` : sur le profil seulement. */
export function restaurant(url: Url, r: Profil, montre: { menu?: boolean; avis?: AvisPublic[] } = {}): Noeud {
  const plats = r.menu.flatMap((c) => c.plats), prix = plats.map((p) => p.prix);
  const declares = avis(montre.avis ?? []);
  return sansVide({
    "@type": "Restaurant", "@id": url(`/r/${r.slug}#restaurant`), name: r.nom, url: url(`/r/${r.slug}`), description: r.description || r.accroche, image: r.photo && url(r.photo), telephone: r.telephone,
    address: sansVide({ "@type": "PostalAddress", streetAddress: r.adresse || r.quartier, addressLocality: r.ville, addressCountry: "BF" }),
    geo: r.lat !== null && r.lng !== null ? { "@type": "GeoCoordinates", latitude: r.lat, longitude: r.lng } : null,
    openingHoursSpecification: horaires(r.horaires), currenciesAccepted: "XOF",
    priceRange: prix.length ? `${Math.min(...prix)} à ${Math.max(...prix)} FCFA` : null,
    aggregateRating: r.recommandation.nombre >= AVIS_MIN ? { "@type": "AggregateRating", ratingValue: pourcent(r.recommandation), bestRating: 100, worstRating: 0, ratingCount: r.recommandation.nombre } : null,
    review: r.recommandation.nombre >= AVIS_MIN ? declares : null,
    photo: montre.menu ? photos(url, r.stories) : null,
    hasMenu: montre.menu && plats.length ? {
      "@type": "Menu", url: url(`/r/${r.slug}#menu`), inLanguage: "fr",
      hasMenuSection: r.menu.map((c) => ({ "@type": "MenuSection", name: c.nom, hasMenuItem: c.plats.map((p) => plat(url, r, p)) })),
    } : null,
  });
}

export const listeRestaurants = (url: Url, liste: RestaurantListe[]): Noeud => ({
  // Une liste sans ordre de mérite : TablePulse ne classe pas les restaurants (D-01).
  "@type": "ItemList", itemListOrder: "https://schema.org/ItemListUnordered", numberOfItems: liste.length,
  itemListElement: liste.map((r, i) => ({ "@type": "ListItem", position: i + 1, name: r.nom, url: url(`/r/${r.slug}`) })),
});

/** Une page de plat ne va dans les moteurs que si elle dit plus qu'un nom et un prix. */
export const platRacontable = (p: Pick<RepasPublic, "description" | "photo" | "aime">) => p.description.length > 0 || !!p.photo || (p.aime?.nombre ?? 0) > 0;

/** Un client écrit ce qu'il veut dans son avis : `</script>` ne doit pas pouvoir fermer la balise. */
export const enTexte = (noeuds: Noeud[]) => JSON.stringify({ "@context": "https://schema.org", "@graph": noeuds }).replace(/</g, "\\u003c");
