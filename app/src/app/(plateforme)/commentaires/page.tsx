import type { Metadata } from "next";
import Link from "next/link";
import { catalogueReel, lireAvis, trouverRestaurant } from "@/donnees/lire";
import { CarteAvis } from "@/features/plateforme/CarteAvis";
import { ChoixRestaurant } from "@/features/plateforme/ChoixRestaurant";
import { lireFil } from "@/features/plateforme/fil";
import { bouton, cadre, Titre } from "@/features/site/base";
import { cn } from "@/ui/cn";
import { fiche } from "@/site";

export async function generateMetadata(): Promise<Metadata> {
  return fiche({ titre: "Avis de clients sur des restaurants du Burkina Faso", description: "Les derniers avis de clients servis en salle, restaurant par restaurant, avec les plats qu’ils ont mangés et les réponses des restaurants.", chemin: "/commentaires", indexer: await catalogueReel() });
}
const BASE = "/commentaires";

export default async function Page({ searchParams }: PageProps<"/commentaires">) {
  const q = await searchParams;
  const restaurant = await trouverRestaurant(q.restaurant);
  const { n, suite } = lireFil(q, BASE, restaurant);
  const avis = await lireAvis({ restaurantId: restaurant?.id, limite: n + 1 });
  const maintenant = new Date().toISOString();
  return (
    <>
      <Titre ton="jaune" photo="/demo/gens/17599352.jpg" phrase="Tous écrits après un repas servi en salle. Un restaurant peut répondre, il ne peut rien effacer.">Ça parle à table</Titre>
      <section aria-label="Commentaires" className={cn(cadre, "grid gap-x-16 pb-16 lg:grid-cols-[16rem_minmax(0,1fr)] lg:pt-6")}>
        <div className="sticky top-0 z-10 -mx-5 bg-white px-5 py-3 lg:top-28 lg:mx-0 lg:self-start lg:px-0 lg:py-6"><ChoixRestaurant base={BASE} key={restaurant?.slug ?? "tous"} choisi={restaurant} /></div>
        <div className="max-w-2xl">
          {avis.length === 0 && <p className="py-14 text-xl font-normal">Pas encore de commentaire ici. Vous y avez mangé ? Scannez le QR de votre ticket.</p>}
          <div className="divide-y divide-filet">{avis.slice(0, n).map((a) => <CarteAvis key={a.id} a={a} maintenant={maintenant} situer />)}</div>
          {avis.length > n && suite && <Link href={suite} scroll={false} className={cn(bouton, "mt-6 w-full bg-nuit text-white sm:w-fit")}>Lire la suite</Link>}
        </div>
      </section>
    </>
  );
}
