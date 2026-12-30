import type { Metadata } from "next";
import { listerRestaurants } from "@/donnees/lire";
import { enCarte } from "@/features/plateforme/CarteRestaurant";
import { ListeRestaurants } from "@/features/plateforme/ListeRestaurants";
import { Titre } from "@/features/site/base";

// L'état « ouvert » dépend de l'heure : la page se calcule à la demande, les données restent en cache 30 s.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Restaurants", description: "Les restaurants de TablePulse : leur menu, leurs prix et les avis de ceux qui y ont mangé." };

export default async function Page() {
  const maintenant = new Date().toISOString();
  const restaurants = (await listerRestaurants()).map((r) => enCarte(r, maintenant));
  return (
    <>
      <Titre fond="bg-orange text-nuit" phrase="Leur menu, leurs prix, et l’avis de ceux qui y ont mangé.">On va où ?</Titre>
      <ListeRestaurants restaurants={restaurants} />
    </>
  );
}
