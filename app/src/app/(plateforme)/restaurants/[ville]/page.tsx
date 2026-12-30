import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { tourDeRole } from "@/domain/equite";
import { filAriane, listeRestaurants } from "@/domain/structure";
import { parVille, slugVille } from "@/domain/villes";
import { listerRepas, listerRestaurants } from "@/donnees/lire";
import { CarteRestaurant, enCarte } from "@/features/plateforme/CarteRestaurant";
import { Structure } from "@/features/plateforme/Structure";
import { cadre, Titre } from "@/features/site/base";
import { pluriel, prix } from "@/features/site/format";
import { absolu, fiche, toutReel } from "@/site";
import { cn } from "@/ui/cn";

export const dynamic = "force-dynamic";
const MAX_REPAS = 200;

async function lire(params: PageProps<"/restaurants/[ville]">["params"]) {
  const demande = (await params).ville;
  const [restaurants, repas] = await Promise.all([listerRestaurants(), listerRepas()]);
  const ville = parVille(restaurants).find((v) => v.slug === demande);
  if (!ville) return null;
  const ici = repas.filter((p) => slugVille(p.restaurant.ville) === ville.slug);
  const montants = ici.map((p) => p.prix);
  const resume = `${pluriel(ville.restaurants.length, "restaurant")}${ici.length ? ` et ${pluriel(ici.length, "repas", "repas")}, de ${prix(Math.min(...montants))} à ${prix(Math.max(...montants))}` : ""}`;
  return { ...ville, ici, resume };
}

export async function generateMetadata({ params }: PageProps<"/restaurants/[ville]">): Promise<Metadata> {
  const v = await lire(params);
  if (!v) return { title: { absolute: "Ville introuvable, TablePulse" } };
  return fiche({ titre: `Restaurants à ${v.nom} : menus, prix et avis`, description: `Où manger à ${v.nom}, Burkina Faso : ${v.resume}. Les menus, les horaires et les avis de clients qui y ont mangé.`, chemin: `/restaurants/${v.slug}`, indexer: toutReel(v.restaurants) });
}

export default async function Page({ params }: PageProps<"/restaurants/[ville]">) {
  const v = await lire(params);
  if (!v) notFound();
  const maintenant = new Date().toISOString();
  return (
    <>
      {toutReel(v.restaurants) && <Structure noeuds={[listeRestaurants(absolu, v.restaurants), filAriane(absolu, [["Restaurants", "/restaurants"], [v.nom, `/restaurants/${v.slug}`]])]} />}
      <Titre fond="bg-orange text-nuit" phrase={`${v.resume}. Menus saisis par les restaurants, avis de ceux qui y ont mangé.`}><span className="block text-[0.62em] leading-[0.95] break-words">Restaurants à {v.nom}</span></Titre>
      <section aria-label={`Les restaurants de ${v.nom}`} className={cn(cadre, "py-12 lg:py-18")}>
        <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{tourDeRole(v.restaurants, maintenant, v.restaurants.length).map((r, i) => <li key={r.id}><CarteRestaurant r={enCarte(r, maintenant)} priority={i < 2} /></li>)}</ul>
      </section>
      {v.ici.length > 0 && (
        <section aria-labelledby="t-prix" className="bg-azur py-14 lg:py-20">
          <div className={cadre}>
            <h2 id="t-prix" className="titre-pub text-[clamp(2.7rem,10vw,6rem)] leading-[0.9]">Les repas et leurs prix</h2>
            <ul className="mt-8 gap-x-12 lg:columns-2">
              {v.ici.slice(0, MAX_REPAS).map((p) => (
                <li key={p.id} className="break-inside-avoid border-b border-nuit/20"><Link href={`/r/${p.restaurant.slug}/${p.slug}`} className="flex min-h-14 items-baseline justify-between gap-5 py-3 no-underline hover:underline">
                  <span><span className="block text-lg leading-tight font-extrabold">{p.nom}</span><span className="block text-[0.95rem]">{p.restaurant.nom}</span></span>
                  <span className="chiffres shrink-0 font-extrabold">{p.disponible ? prix(p.prix) : "Pas aujourd’hui"}</span>
                </Link></li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
