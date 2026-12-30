import type { Metadata } from "next";
import Link from "next/link";
import { tourDeRole, unParRestaurant } from "@/domain/equite";
import { organisation, site } from "@/domain/structure";
import { parVille } from "@/domain/villes";
import { lireAvis, lireStories, listerRepas, listerRestaurants } from "@/donnees/lire";
import { BandeStory } from "@/features/plateforme/BandeStory";
import { enCarte } from "@/features/plateforme/CarteRestaurant";
import { GrandsRepas } from "@/features/plateforme/GrandsRepas";
import { Structure } from "@/features/plateforme/Structure";
import { Tables } from "@/features/plateforme/Tables";
import { action, bouton, cadre, Disque, Photo, Titre } from "@/features/site/base";
import { pluriel, prix } from "@/features/site/format";
import { absolu, fiche, toutReel } from "@/site";
import { cn } from "@/ui/cn";

export const dynamic = "force-dynamic";
const grand = "titre-pub text-[clamp(2.3rem,9.5vw,5rem)] leading-[1.02]";

export async function generateMetadata(): Promise<Metadata> {
  return fiche({ titre: "TablePulse : restaurants du Burkina Faso, menus, prix et avis vérifiés", description: "Où manger à Ouagadougou et au Burkina Faso ? Les menus, les prix en francs CFA et les avis de clients qui ont vraiment mangé sur place.", chemin: "/", indexer: toutReel(await listerRestaurants()) });
}

export default async function Page() {
  const maintenant = new Date().toISOString();
  const [tous, repas, avis, stories] = await Promise.all([listerRestaurants(), listerRepas(), lireAvis({ limite: 30 }), lireStories({ limite: 30 })]);
  // Chaque restaurant présente sa plus grande assiette (la plus chère en photo) : ils ne sont pas comparés entre eux.
  const vedettes = tourDeRole(tous, maintenant, 5).flatMap((r) => {
    const p = repas.filter((x) => x.restaurant.slug === r.slug && x.disponible && x.photo && x.photo !== r.photo).sort((a, b) => b.prix - a.prix)[0];
    return p ? [{ href: `/r/${r.slug}/${p.slug}`, nom: p.nom, sous: `${r.nom}, ${r.ville}`, prix: prix(p.prix), photo: p.photo!, passage: `plat-${r.slug}-${p.slug}` }] : [];
  });
  // La plus courte d'abord : c'est elle qui s'affiche en très grand. Un avis par restaurant.
  const paroles = unParRestaurant(avis, 3).sort((a, b) => a.commentaire.length - b.commentaire.length);
  return (
    <>
      <Structure noeuds={[organisation(absolu), site(absolu)]} />
      {tous.length > 0
        ? <Tables restaurants={tourDeRole(tous, maintenant, 6).map((r) => enCarte(r, maintenant))} />
        : <Titre photo="/ambiance/table.jpg" phrase="Les premières tables arrivent bientôt.">Les tables du Burkina, racontées par ceux qui y ont mangé</Titre>}

      {vedettes.length > 0 && (
        <section aria-labelledby="t-repas" className={cn(cadre, "py-20 lg:py-36")}>
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6 lg:mb-16">
            <h2 id="t-repas" className={cn(grand, "max-w-[12ch]")}>Les grandes assiettes</h2>
            <Link href="/repas" className={cn(action, "bg-nuit text-white")}>Voir tous les repas<Disque /></Link>
          </div>
          <GrandsRepas repas={vedettes} />
        </section>
      )}

      {paroles.length > 0 && (
        <section aria-labelledby="t-avis" className="bg-jaune py-20 lg:py-36">
          <div className={cadre}>
            <h2 id="t-avis" className={grand}>Ça parle à table</h2>
            <p className="mt-5 max-w-[46ch] text-lg leading-relaxed">Chaque avis part du QR d’un ticket servi en salle.</p>
            <ul className="mt-12 grid gap-x-14 gap-y-12 lg:mt-20 lg:grid-cols-2">
              {paroles.map((a, i) => (
                <li key={a.id} className={cn("border-t border-nuit/30 pt-6", i === 0 && "lg:col-span-2")}>
                  <blockquote className={cn("titre-pub leading-[1.18]", i === 0 ? "max-w-[24ch] text-[clamp(1.75rem,7vw,3.6rem)]" : "text-[1.45rem] tracking-tight lg:text-[1.8rem]")}>« {a.commentaire} »</blockquote>
                  <p className="mt-5">{a.nom}, chez <Link href={`/r/${a.restaurant.slug}`} className="inline-flex min-h-11 items-center font-medium underline">{a.restaurant.nom}</Link></p>
                </li>
              ))}
            </ul>
            <Link href="/commentaires" className={cn(bouton, "mt-12 bg-nuit text-white hover:bg-white hover:text-nuit")}>Lire tous les commentaires</Link>
          </div>
        </section>
      )}

      {stories.length > 0 && (
        <section aria-labelledby="t-story" className="overflow-clip bg-nuit py-18 text-white lg:py-28">
          <div className={cn(cadre, "flex flex-wrap items-end justify-between gap-6")}>
            <h2 id="t-story" className={grand}>#StoryTime</h2>
            <Link href="/story" className={cn(action, "bg-white text-nuit")}>Voir les photos<Disque /></Link>
          </div>
          <BandeStory stories={unParRestaurant(stories, 9)} situer />
        </section>
      )}

      {tous.length > 0 && (
        <section aria-labelledby="t-villes" className={cn(cadre, "py-20 lg:py-36")}>
          <h2 id="t-villes" className={grand}>Où êtes-vous ?</h2>
          <ul className="mt-10 border-t border-filet">
            {parVille(tous).map((v) => <li key={v.slug} className="border-b border-filet"><Link href={`/restaurants/${v.slug}`} className="group flex items-center justify-between gap-6 py-6 no-underline lg:py-9">
              <span className="titre-pub text-[clamp(1.7rem,7.5vw,3.4rem)] leading-[1.05] transition-transform duration-500 ease-sortie group-hover:translate-x-4">{v.nom}</span>
              <span className="shrink-0 text-taupe">{pluriel(v.restaurants.length, "restaurant")}</span>
            </Link></li>)}
          </ul>
        </section>
      )}

      <section aria-labelledby="t-mot" className="relative isolate flex min-h-[80svh] flex-col justify-end overflow-clip bg-nuit text-white">
        <span className="absolute inset-0 -z-20"><Photo src="/ambiance/table.jpg" alt="" sizes="100vw" /></span>
        <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-nuit via-nuit/60 to-nuit/20" />
        <div className={cn(cadre, "grid items-end gap-8 py-14 lg:grid-cols-[1fr_auto] lg:py-24")}>
          <div>
            <h2 id="t-mot" className={grand}>À vous la parole</h2>
            <p className="mt-5 max-w-[42ch] text-lg leading-relaxed">À la fin du repas, scannez le QR de votre ticket. Un mot par plat suffit, sans créer de compte.</p>
          </div>
          <Link href="/avis" className={cn(action, "w-fit bg-white text-nuit")}>Donner mon avis<Disque /></Link>
        </div>
      </section>
    </>
  );
}
