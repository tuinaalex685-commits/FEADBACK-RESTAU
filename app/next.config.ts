import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Tant que la vitrine des restaurateurs n'existe pas, l'adresse courte ouvre le restaurant de démo.
  // Temporaire (307), pour que la future vitrine puisse reprendre « / » sans cache à vider.
  async redirects() {
    return [{ source: "/", destination: "/r/le-verger-de-koulouba", permanent: false }];
  },
  partialPrefetching: true,
  images: {
    // AVIF d'abord : 30 à 50 % plus léger que WebP pour les photos de plats.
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
