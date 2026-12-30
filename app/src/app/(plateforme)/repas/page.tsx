import type { Metadata } from "next";
import { listerRepas } from "@/donnees/lire";
import { FilRepas } from "@/features/plateforme/FilRepas";
import { fiche, toutReel } from "@/site";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  return fiche({ titre: "Plats et prix des restaurants au Burkina Faso", description: "Poulet, tô, riz gras, alloco : cherchez un plat, voyez quel restaurant le prépare, dans quelle ville et à quel prix en francs CFA.", chemin: "/repas", indexer: toutReel((await listerRepas()).map((p) => p.restaurant)) });
}

export default async function Page({ searchParams }: PageProps<"/repas">) {
  const { q } = await searchParams;
  const demande = typeof q === "string" ? q.slice(0, 60) : "";
  return <FilRepas key={demande} repas={await listerRepas()} demande={demande} />;
}
