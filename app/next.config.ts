import type { NextConfig } from "next";

/**
 * Une liste sans choix est gardée prête au plus près du visiteur ; avec un choix, elle a sa propre adresse (`adresseListe`).
 * Les anciennes adresses, déjà partagées, y mènent : ce qui suit le « ? » est conservé.
 */
const anciennes: [page: string, sous: string, cles: string[]][] = [
  ["/r/:slug/avis", "suite", ["page"]],
  ["/restaurants/:ville((?!recherche$)[^/]+)", "suite", ["n"]],
  ["/restaurants", "recherche", ["q", "n"]],
  ["/repas", "recherche", ["q", "ville", "tri", "n"]],
  ["/commentaires", "recherche", ["restaurant", "n"]],
  ["/story", "recherche", ["restaurant", "photo", "n"]],
];

const nextConfig: NextConfig = {
  // Une photo de plat, déjà réduite par le téléphone, passe par une action.
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  redirects: async () => [{ source: "/salle/:p*", destination: "/restaurants", permanent: false }, ...anciennes.flatMap(([source, sous, cles]) => cles.map((key) => ({ source, has: [{ type: "query" as const, key }], destination: `${source.replace(/\(.*\)$/, "")}/${sous}`, permanent: false })))],
  images: {
    // AVIF d'abord : 30 à 50 % plus léger que WebP pour les photos.
    formats: ["image/avif", "image/webp"],
    qualities: [70],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
