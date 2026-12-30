import Link from "next/link";
import { bouton, cadre } from "@/features/site/base";
import { pluriel } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { CarteRestaurant, type RestaurantCarte } from "./CarteRestaurant";
import { ChampRecherche } from "./ChampRecherche";

export function ListeRestaurants({ restaurants, demande, suite, encore }: { restaurants: RestaurantCarte[]; demande: string; suite: string | null; encore: boolean }) {
  return (
    <div className="bg-azur"><div className={cn(cadre, "py-7 lg:py-9")}>
      <ChampRecherche base="/restaurants" demande={demande} etiquette="Chercher un restaurant, un quartier ou une ville" invite="Un nom, un quartier, une ville" />
      <p role="status" className="mt-4 font-normal text-taupe">{encore ? `Les ${restaurants.length} premiers restaurants` : restaurants.length ? pluriel(restaurants.length, "restaurant") : demande ? `Aucun restaurant pour « ${demande} ». Essayez un quartier ou une ville.` : "Les premiers restaurants arrivent bientôt."}</p>
      <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {restaurants.map((r, i) => <li key={r.id}><CarteRestaurant r={r} priority={i < 2} /></li>)}
      </ul>
      {encore && (suite
        ? <Link href={suite} replace scroll={false} className={cn(bouton, "mt-10 w-full bg-nuit text-white sm:w-fit")}>Voir d’autres restaurants</Link>
        : <p className="mt-10 max-w-[44ch] text-lg">Il y en a encore. Cherchez un nom, un quartier ou une ville pour aller plus vite.</p>)}
    </div></div>
  );
}
