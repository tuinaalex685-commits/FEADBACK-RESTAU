import type { Metadata } from "next";
import Link from "next/link";
import { lireStories, listerRestaurants } from "@/donnees/lire";
import { ChoixRestaurant } from "@/features/plateforme/ChoixRestaurant";
import { lireFil } from "@/features/plateforme/fil";
import { bouton, cadre, Photo, Titre } from "@/features/site/base";
import { ilYa } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { fiche, toutReel } from "@/site";

export async function generateMetadata(): Promise<Metadata> {
  return fiche({ titre: "Story Time : photos de repas dans les restaurants du Burkina Faso", description: "Des photos prises à table par des clients, dans les restaurants de TablePulse au Burkina Faso.", chemin: "/story", indexer: toutReel(await listerRestaurants()) });
}
const BASE = "/story";

export default async function Page({ searchParams }: PageProps<"/story">) {
  const restaurants = await listerRestaurants();
  const { restaurant, n, suite } = lireFil(await searchParams, restaurants, BASE);
  const stories = await lireStories({ restaurantId: restaurant?.id, limite: n + 1 });
  const maintenant = new Date().toISOString();
  return (
    <div className="bg-nuit text-white">
      <Titre photo="/demo/gens/6210508.jpg" phrase="Des photos prises à table, par ceux qui y étaient.">#StoryTime</Titre>
      <section aria-label="Photos des clients" className={cn(cadre, "pt-10 pb-20")}>
        <ChoixRestaurant base={BASE} choisi={restaurant?.slug} restaurants={restaurants} />
        {stories.length === 0 && <p className="py-14 text-xl font-normal">Pas encore de photo dans ce restaurant.</p>}
        <ul className="mt-8 gap-4 sm:columns-2 lg:columns-3 lg:gap-5">
          {stories.slice(0, n).map((s, i) => (
            <li key={s.id} className="mb-8 break-inside-avoid">
              <span className="relative block overflow-hidden rounded-bloc bg-bleu" style={{ aspectRatio: Math.max(0.8, s.largeur / s.hauteur) }}><Photo src={s.src} alt={`Photo de ${s.nom} chez ${s.restaurant.nom}`} sizes="(min-width: 1024px) 350px, (min-width: 640px) 48vw, 92vw" priority={i === 0} /></span>
              <p className="mt-3 text-[1.3rem] leading-tight font-semibold tracking-tight [font-variation-settings:'wdth'_108]">{s.legende}</p>
              <p className="mt-1.5 text-[0.95rem]"><strong>{s.nom}</strong> <span className="text-white/80">{ilYa(s.cree_le, maintenant)}</span></p>
              <Link href={`/r/${s.restaurant.slug}`} className="inline-flex min-h-11 items-center font-medium">{s.restaurant.nom}</Link>
            </li>
          ))}
        </ul>
        {stories.length > n && suite && <Link href={suite} scroll={false} className={cn(bouton, "bg-jaune text-nuit")}>Voir d’autres photos</Link>}
      </section>
    </div>
  );
}
