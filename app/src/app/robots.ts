import type { MetadataRoute } from "next";
import { absolu } from "@/site";

/**
 * Tout le monde peut lire les pages publiques : Google, Bing, et les robots de ChatGPT (OAI-SearchBot), Claude
 * (Claude-SearchBot), Perplexity (PerplexityBot) ou Gemini. Une seule règle pour tous, donc aucun robot oublié.
 * Les pages privées portent « noindex » ; seuls les tickets sont fermés ici, leur adresse contient un secret.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/x/" }, sitemap: absolu("/sitemap.xml") };
}
