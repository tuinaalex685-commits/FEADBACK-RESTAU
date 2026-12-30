import type { Metadata } from "next";
import { catalogueReel, chercherRestaurants } from "@/donnees/lire";
import { enCarte } from "@/features/plateforme/CarteRestaurant";
import { adresseListe, lireNombre, lireTexte, type Recherche } from "@/features/plateforme/fil";
import { ListeRestaurants } from "@/features/plateforme/ListeRestaurants";
import { fiche } from "@/site";

const PAS = 24, MAX = 240;
export async function generateMetadata(): Promise<Metadata> {
  return fiche({ titre: "Restaurants au Burkina Faso : menus, prix et avis", description: "Les restaurants de TablePulse à Ouagadougou et ailleurs au Burkina Faso : leur menu, leurs prix, leurs horaires et les avis de ceux qui y ont mangé.", chemin: "/restaurants", indexer: await catalogueReel() });
}

export async function Contenu({ q }: { q: Recherche }) {
  const demande = lireTexte(q.q), n = lireNombre(q, PAS, MAX);
  const maintenant = new Date().toISOString();
  const restaurants = (await chercherRestaurants({ texte: demande, limite: n + 1 })).map((r) => enCarte(r, maintenant));
  return (
    <ListeRestaurants restaurants={restaurants.slice(0, n)} demande={demande} encore={restaurants.length > n} suite={n < MAX ? adresseListe("/restaurants", { q: demande, n: n + PAS }) : null} />
  );
}
