import type { Metadata } from "next";
import { catalogueReel, chercherRestaurants } from "@/donnees/lire";
import { enCarte } from "@/features/plateforme/CarteRestaurant";
import { adresse, lireNombre, lireTexte } from "@/features/plateforme/fil";
import { ListeRestaurants } from "@/features/plateforme/ListeRestaurants";
import { Titre } from "@/features/site/base";
import { fiche } from "@/site";

// L'état « ouvert » dépend de l'heure : la page se calcule à la demande, les données restent en cache 30 s.
export const dynamic = "force-dynamic";
const PAS = 24, MAX = 240;
export async function generateMetadata(): Promise<Metadata> {
  return fiche({ titre: "Restaurants au Burkina Faso : menus, prix et avis", description: "Les restaurants de TablePulse à Ouagadougou et ailleurs au Burkina Faso : leur menu, leurs prix, leurs horaires et les avis de ceux qui y ont mangé.", chemin: "/restaurants", indexer: await catalogueReel() });
}

export default async function Page({ searchParams }: PageProps<"/restaurants">) {
  const q = await searchParams;
  const demande = lireTexte(q.q), n = lireNombre(q, PAS, MAX);
  const maintenant = new Date().toISOString();
  const restaurants = (await chercherRestaurants({ texte: demande, limite: n + 1 })).map((r) => enCarte(r, maintenant));
  return (
    <>
      <Titre ton="bleu" photo="/ambiance/table.jpg" phrase="Au Burkina Faso : leur menu, leurs prix, et l’avis de ceux qui y ont mangé.">On va où ?</Titre>
      <ListeRestaurants restaurants={restaurants.slice(0, n)} demande={demande} encore={restaurants.length > n} suite={n < MAX ? adresse("/restaurants", { q: demande, n: n + PAS }) : null} />
    </>
  );
}
