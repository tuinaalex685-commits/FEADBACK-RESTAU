import type { Metadata } from "next";
import Link from "next/link";
import { tourDeRole, unParRestaurant } from "@/domain/equite";
import { organisation, site } from "@/domain/structure";
import { parVille } from "@/domain/villes";
import { lireAvis, lireStories, listerRepas, listerRestaurants } from "@/donnees/lire";
import { BandeStory } from "@/features/plateforme/BandeStory";
import { CarteAvis } from "@/features/plateforme/CarteAvis";
import { CarteRestaurant, enCarte } from "@/features/plateforme/CarteRestaurant";
import { Structure } from "@/features/plateforme/Structure";
import { bouton, cadre } from "@/features/site/base";
import { prix } from "@/features/site/format";
import { ListeRepas } from "@/features/site/ListeRepas";
import { PlatVedette } from "@/features/site/PlatVedette";
import { absolu, fiche, toutReel } from "@/site";
import { cn } from "@/ui/cn";

export const dynamic = "force-dynamic";
const grand = "titre-pub text-[clamp(2.9rem,12vw,7.5rem)] leading-[0.88]";

export async function generateMetadata(): Promise<Metadata> {
  return fiche({ titre: "TablePulse : restaurants du Burkina Faso, menus, prix et avis vérifiés", description: "Où manger à Ouagadougou et au Burkina Faso ? Les menus, les prix en francs CFA et les avis de clients qui ont vraiment mangé sur place.", chemin: "/", indexer: toutReel(await listerRestaurants()) });
}

export default async function Page() {
  const maintenant = new Date().toISOString();
  const [tous, repas, avis, stories] = await Promise.all([listerRestaurants(), listerRepas(), lireAvis({ limite: 30 }), lireStories({ limite: 30 })]);
  // Chaque restaurant présente son repas le plus aimé : les restaurants ne sont pas comparés entre eux.
  const vedettes = tourDeRole(tous, maintenant, 5).flatMap((r) => {
    const p = repas.filter((x) => x.restaurant.slug === r.slug && x.disponible && x.photo).sort((a, b) => (b.aime?.bons ?? 0) - (a.aime?.bons ?? 0))[0];
    return p ? [{ href: `/r/${r.slug}/${p.slug}`, nom: p.nom, sous: `${r.nom}, ${prix(p.prix)}`, photo: p.photo! }] : [];
  });
  return (
    <>
      <Structure noeuds={[organisation(absolu), site(absolu)]} />
      <PlatVedette avant="TablePulse,">
        <p className="max-w-[30ch] text-xl leading-snug font-semibold">Les restaurants du Burkina Faso, racontés par ceux qui y ont vraiment mangé.</p>
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5">
          <Link href="/restaurants" className={cn(bouton, "bg-jaune text-nuit")}>Voir les restaurants</Link>
          <Link href="/commentaires" className={cn(bouton, "bg-white text-nuit max-lg:hidden")}>Lire les commentaires</Link>
        </div>
      </PlatVedette>

      {tous.length > 0 && (
        <section aria-labelledby="t-restos" className={cn(cadre, "py-18 lg:py-28")}>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 id="t-restos" className={grand}>On va où ?</h2>
            <Link href="/restaurants" className={cn(bouton, "bg-nuit text-white")}>Tous les restaurants</Link>
          </div>
          <ul className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3">
            {tourDeRole(tous, maintenant, 6).map((r) => <li key={r.id}><CarteRestaurant r={enCarte(r, maintenant)} /></li>)}
          </ul>
          <ul aria-label="Restaurants par ville" className="mt-12 flex flex-wrap gap-2.5">
            {parVille(tous).map((v) => <li key={v.slug}><Link href={`/restaurants/${v.slug}`} className={cn(bouton, "bg-azur text-nuit")}>Manger à {v.nom}</Link></li>)}
          </ul>
        </section>
      )}

      {vedettes.length > 0 && (
        <section aria-labelledby="t-repas" className="bg-azur py-18 lg:py-28">
          <div className={cadre}>
            <h2 id="t-repas" className={grand}>Ce qu’on y redemande</h2>
            <ListeRepas repas={vedettes} />
          </div>
        </section>
      )}

      {avis.length > 0 && (
        <section aria-labelledby="t-avis" className="bg-jaune py-18 lg:py-28">
          <div className={cn(cadre, "grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]")}>
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 id="t-avis" className={grand}>Ça parle à table</h2>
              <p className="mt-5 max-w-[34ch] text-xl leading-snug font-semibold">Impossible d’écrire ici sans avoir mangé : chaque avis part du QR d’un ticket servi en salle.</p>
              <Link href="/commentaires" className={cn(bouton, "mt-7 bg-nuit text-white")}>Lire les commentaires</Link>
            </div>
            <ul className="grid gap-3">{unParRestaurant(avis, 3).map((a) => <li key={a.id} className="rounded-[1.75rem] bg-white px-4 sm:px-6"><CarteAvis a={a} maintenant={maintenant} situer /></li>)}</ul>
          </div>
        </section>
      )}

      {stories.length > 0 && (
        <section aria-labelledby="t-story" className="overflow-clip bg-nuit py-18 text-white lg:py-28">
          <div className={cn(cadre, "flex flex-wrap items-end justify-between gap-6")}>
            <h2 id="t-story" className={grand}>#StoryTime</h2>
            <Link href="/story" className={cn(bouton, "bg-white text-nuit")}>Entrer dans Story Time</Link>
          </div>
          <BandeStory stories={unParRestaurant(stories, 9)} situer />
        </section>
      )}

      <section aria-labelledby="t-mot" className="bg-orange py-18 text-nuit lg:py-28">
        <div className={cn(cadre, "grid items-end gap-8 lg:grid-cols-[1fr_auto]")}>
          <div>
            <h2 id="t-mot" className={grand}>À vous la parole</h2>
            <p className="mt-5 max-w-[40ch] text-xl leading-snug font-semibold">À la fin du repas, scannez le QR de votre ticket. Un mot par plat suffit, sans créer de compte.</p>
          </div>
          <Link href="/avis" className={cn(bouton, "bg-nuit text-white")}>Comment ça marche</Link>
        </div>
      </section>
    </>
  );
}
