import type { Metadata } from "next";
import { catalogueReel, chercherRepas, trouverVille } from "@/donnees/lire";
import { adresseListe, lireNombre, lireTexte, type Recherche } from "@/features/plateforme/fil";
import { FilRepas } from "@/features/plateforme/FilRepas";
import { fiche } from "@/site";

const PAS = 24, MAX = 240;

export async function generateMetadata(): Promise<Metadata> {
  return fiche({ titre: "Plats et prix des restaurants au Burkina Faso", description: "Poulet, tô, riz gras, alloco : cherchez un plat, voyez quel restaurant le prépare, dans quelle ville et à quel prix en francs CFA.", chemin: "/repas", indexer: await catalogueReel() });
}

export async function Contenu({ q }: { q: Recherche }) {
  const demande = lireTexte(q.q), tri = q.tri === "prix" ? "prix" : "nom", n = lireNombre(q, PAS, MAX);
  const ville = await trouverVille(q.ville);
  // Une ligne de plus que demandé : c'est elle qui dit s'il en reste, sans tout compter.
  const repas = await chercherRepas({ texte: demande, ville: ville?.slug, tri, limite: n + 1 });
  return <FilRepas repas={repas.slice(0, n)} demande={demande} ville={ville} tri={tri} encore={repas.length > n} suite={n < MAX ? adresseListe("/repas", { ville: ville?.slug, q: demande, tri: tri === "prix" ? tri : undefined, n: n + PAS }) : null} />;
}
