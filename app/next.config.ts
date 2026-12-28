import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Anciennes adresses, du temps où le site regroupait plusieurs restaurants.
  async redirects() {
    return [
      { source: "/r/:slug", destination: "/", permanent: false },
      { source: "/r/:slug/story", destination: "/story", permanent: false },
      { source: "/r/:slug/plats", destination: "/repas", permanent: false },
      { source: "/r/:slug/plats/:plat", destination: "/repas/:plat", permanent: false },
      { source: "/r/:slug/infos", destination: "/infos", permanent: false },
    ];
  },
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
