import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { filAriane, listeRestaurants } from "@/domain/structure";
import { catalogueReel, chercherRepas, restaurantsDeLaVille, trouverVille } from "@/donnees/lire";
import { CarteRestaurant, enCarte } from "@/features/plateforme/CarteRestaurant";
import { adresse, lireNombre } from "@/features/plateforme/fil";
import { Structure } from "@/features/plateforme/Structure";
import { bouton, cadre, grand, Titre } from "@/features/site/base";
import { pluriel, prix } from "@/features/site/format";
import { absolu, fiche } from "@/site";
import { cn } from "@/ui/cn";

export const dynamic = "force-dynamic";
const PAS = 24, MAX = 240, REPAS = 60;

async function lire(params: PageProps<"/restaurants/[ville]">["params"]) {
  const ville = await trouverVille((await params).ville);
  if (!ville) return null;
  const { repas, prix_min: min, prix_max: max } = ville;
  const resume = `${pluriel(ville.restaurants, "restaurant")}${min !== null && max !== null ? ` et ${pluriel(repas, "repas", "repas")}, de ${prix(min)} à ${prix(max)}` : ""}`;
  return { ...ville, resume, reel: await catalogueReel(ville.slug) };
}

export async function generateMetadata({ params }: PageProps<"/restaurants/[ville]">): Promise<Metadata> {
  const v = await lire(params);
  if (!v) return { title: { absolute: "Ville introuvable, TablePulse" } };
  return fiche({ titre: `Restaurants à ${v.nom} : menus, prix et avis`, description: `Où manger à ${v.nom}, Burkina Faso : ${v.resume}. Les menus, les horaires et les avis de clients qui y ont mangé.`, chemin: `/restaurants/${v.slug}`, indexer: v.reel });
}

export default async function Page({ params, searchParams }: PageProps<"/restaurants/[ville]">) {
  const v = await lire(params);
  if (!v) notFound();
  const n = lireNombre(await searchParams, PAS, MAX);
  const maintenant = new Date().toISOString();
  const [restaurants, repas] = await Promise.all([restaurantsDeLaVille(maintenant, v.slug, n, PAS), chercherRepas({ ville: v.slug, limite: REPAS })]);
  return (
    <>
      {v.reel && <Structure noeuds={[listeRestaurants(absolu, restaurants), filAriane(absolu, [["Restaurants", "/restaurants"], [v.nom, `/restaurants/${v.slug}`]])]} />}
      <Titre ton="bleu" photo="/ambiance/table.jpg" phrase={`${v.resume}. Menus saisis par les restaurants, avis de ceux qui y ont mangé.`}>Restaurants à {v.nom}</Titre>
      <section aria-label={`Les restaurants de ${v.nom}`} className={"bg-azur"}>
        <ul className={cn(cadre, "grid gap-6 py-8 sm:grid-cols-2 lg:grid-cols-3 lg:py-10")}>{restaurants.map((r, i) => <li key={r.id}><CarteRestaurant r={enCarte(r, maintenant)} priority={i < 2} /></li>)}</ul>
        {v.restaurants > n && n < MAX && <div className={cn(cadre, "pb-10")}><Link href={adresse(`/restaurants/${v.slug}`, { n: n + PAS })} replace scroll={false} className={cn(bouton, "w-full bg-nuit text-white sm:w-fit")}>Voir d’autres restaurants</Link></div>}
      </section>
      {repas.length > 0 && (
        <section aria-labelledby="t-prix" className="py-11 lg:py-14">
          <div className={cadre}>
            <h2 id="t-prix" className={grand}>{v.repas > repas.length ? "Des repas et leurs prix" : "Les repas et leurs prix"}</h2>
            <ul className="mt-8 gap-x-12 lg:columns-2">
              {repas.map((p) => (
                <li key={p.id} className="break-inside-avoid border-b border-nuit/20"><Link href={`/r/${p.restaurant.slug}/${p.slug}`} className="flex min-h-14 items-baseline justify-between gap-5 py-3 no-underline hover:underline">
                  <span><span className="block text-lg leading-tight font-semibold">{p.nom}</span><span className="block text-[0.95rem]">{p.restaurant.nom}</span></span>
                  <span className="chiffres shrink-0 font-semibold">{p.disponible ? prix(p.prix) : "Pas aujourd’hui"}</span>
                </Link></li>
              ))}
            </ul>
            {v.repas > repas.length && <Link href={adresse("/repas", { ville: v.slug })} className={cn(bouton, "mt-8 bg-nuit text-white")}>Chercher parmi {pluriel(v.repas, "repas", "repas")}</Link>}
          </div>
        </section>
      )}
    </>
  );
}
