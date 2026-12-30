import type { Metadata } from "next";
import { listerRestaurants } from "@/donnees/lire";
import { enCarte } from "@/features/plateforme/CarteRestaurant";
import { ListeRestaurants } from "@/features/plateforme/ListeRestaurants";
import { Titre } from "@/features/site/base";
import { fiche, toutReel } from "@/site";

// L'état « ouvert » dépend de l'heure : la page se calcule à la demande, les données restent en cache 30 s.
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  return fiche({ titre: "Restaurants au Burkina Faso : menus, prix et avis", description: "Les restaurants de TablePulse à Ouagadougou et ailleurs au Burkina Faso : leur menu, leurs prix, leurs horaires et les avis de ceux qui y ont mangé.", chemin: "/restaurants", indexer: toutReel(await listerRestaurants()) });
}

export default async function Page() {
  const maintenant = new Date().toISOString();
  const restaurants = (await listerRestaurants()).map((r) => enCarte(r, maintenant));
  return (
    <>
      <Titre ton="bleu" photo="/ambiance/table.jpg" phrase="Au Burkina Faso : leur menu, leurs prix, et l’avis de ceux qui y ont mangé.">On va où ?</Titre>
      <ListeRestaurants restaurants={restaurants} />
    </>
  );
}
