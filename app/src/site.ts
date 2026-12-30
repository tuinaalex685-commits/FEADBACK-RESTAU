import type { Metadata } from "next";

/**
 * Adresse officielle du site, la seule que les moteurs doivent retenir. À changer ici (ou par SITE_URL)
 * le jour où TablePulse a son nom de domaine : plan du site, pages et partages suivent.
 */
export const URL_SITE = (process.env.SITE_URL ?? "https://tablepulse-three.vercel.app").replace(/\/$/, "");
export const absolu = (chemin: string) => new URL(chemin, URL_SITE).href;

/** La photo d'origine peut peser plus d'un mégaoctet : on partage sa version allégée. */
export const photoPartage = (photo: string) => `/_next/image?url=${encodeURIComponent(photo)}&w=1200&q=70`;

/**
 * Un contenu d'exemple ne va jamais dans un moteur de recherche ni dans une IA : ce serait y publier de faux
 * avis. Une page n'est proposée que si tout ce qu'elle montre vient de vrais restaurants.
 */
export const toutReel = (restaurants: { exemple: boolean }[]) => restaurants.length > 0 && restaurants.every((r) => !r.exemple);

const OUVERT: Metadata["robots"] = { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 };
const FERME: Metadata["robots"] = { index: false, follow: true };

export function fiche({ titre, description, chemin, photo, indexer }: { titre: string; description: string; chemin: string; photo?: string | null; indexer: boolean }): Metadata {
  const images = [photo ? { url: photoPartage(photo), alt: titre } : { url: "/partage.jpg", width: 1200, height: 630, alt: "TablePulse" }];
  return {
    title: { absolute: titre },
    description,
    alternates: { canonical: chemin },
    openGraph: { title: titre, description, url: chemin, siteName: "TablePulse", locale: "fr_FR", type: "website", images },
    twitter: { card: "summary_large_image", title: titre, description, images },
    robots: indexer ? OUVERT : FERME,
  };
}
