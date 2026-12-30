import type { Metadata } from "next";
import Link from "next/link";
import { lireStories, listerRestaurants } from "@/donnees/lire";
import { ChoixRestaurant } from "@/features/plateforme/ChoixRestaurant";
import { Defile } from "@/features/plateforme/Defile";
import { lireFil } from "@/features/plateforme/fil";
import { bouton } from "@/features/site/base";
import { ilYa } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { fiche, toutReel } from "@/site";

export async function generateMetadata(): Promise<Metadata> {
  return fiche({ titre: "Story Time : photos de repas dans les restaurants du Burkina Faso", description: "Des photos prises à table par des clients, dans les restaurants de TablePulse au Burkina Faso.", chemin: "/story", indexer: toutReel(await listerRestaurants()) });
}
const BASE = "/story";

/** Une photo par écran, on passe à la suivante en glissant. « ?photo=… » ouvre directement la bonne. */
export default async function Page({ searchParams }: PageProps<"/story">) {
  const q = await searchParams;
  const restaurants = await listerRestaurants();
  const { restaurant, n, suite } = lireFil(q, restaurants, BASE);
  const stories = await lireStories({ restaurantId: restaurant?.id, limite: n + 1 });
  const maintenant = new Date().toISOString();
  const vues = stories.slice(0, n).map((s) => ({
    id: `story-${s.id}`, photo: s.src, alt: `Photo de ${s.nom} chez ${s.restaurant.nom}`, portrait: s.hauteur > s.largeur,
    auteur: { nom: s.nom, photo: s.avatar }, quand: ilYa(s.cree_le, maintenant), titre: s.legende,
    lien: { href: `/r/${s.restaurant.slug}`, texte: s.restaurant.nom }, avis: `/r/${s.restaurant.slug}/avis`, partage: `${BASE}?photo=${s.id}`,
  }));
  return (
    <section aria-label="Photos des clients" className="relative bg-nuit pt-16 text-white">
      <div className="absolute inset-x-4 top-19 z-10 flex items-center justify-between gap-4 lg:inset-x-10 lg:top-26 lg:block lg:w-60">
        <h1 className="text-[1.25rem] text-shadow-lg lg:text-[2rem]">#StoryTime</h1>
        <p className="mt-2 mb-5 hidden lg:block">Des photos prises à table, par ceux qui y étaient.</p>
        <ChoixRestaurant base={BASE} choisi={restaurant?.slug} restaurants={restaurants} className="w-44 lg:w-full" />
      </div>
      {vues.length === 0
        ? <p className="grid h-[calc(100svh-8rem)] place-items-center px-6 text-center text-xl">Pas encore de photo dans ce restaurant.</p>
        : <Defile key={restaurant?.slug ?? "tous"} vues={vues} depart={Math.max(0, stories.findIndex((s) => s.id === q.photo))} etiquette="Photos des clients" className="h-[calc(100svh-8rem)] lg:h-[calc(100svh-4rem)]"
          suite={stories.length > n && suite ? <Link href={suite} scroll={false} className={cn(bouton, "bg-jaune text-nuit")}>Voir d’autres photos</Link> : undefined} />}
    </section>
  );
}
