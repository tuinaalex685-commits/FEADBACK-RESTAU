import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { restaurant, filAriane } from "@/domain/structure";
import { slugVille } from "@/domain/villes";
import { lireProfil, listerRestaurants } from "@/donnees/lire";
import { enCarte } from "@/features/plateforme/CarteRestaurant";
import { ProfilRestaurant } from "@/features/plateforme/ProfilRestaurant";
import { Structure } from "@/features/plateforme/Structure";
import { absolu, fiche } from "@/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/r/[slug]">): Promise<Metadata> {
  const r = await lireProfil((await params).slug);
  if (!r) return { title: { absolute: "Restaurant introuvable, TablePulse" } };
  return fiche({ titre: `${r.nom}, ${r.ville} : menu, prix et avis`, description: `${r.accroche} Le menu avec ses prix, les horaires et les avis de clients qui y ont mangé. ${[r.quartier, r.ville].filter(Boolean).join(", ")}, Burkina Faso.`.trim(), chemin: `/r/${r.slug}`, photo: r.photo, indexer: !r.exemple });
}

export default async function Page({ params }: PageProps<"/r/[slug]">) {
  const [r, tous] = await Promise.all([params.then((p) => lireProfil(p.slug)), listerRestaurants()]);
  if (!r) notFound();
  const maintenant = new Date().toISOString();
  // La table suivante est la suivante par nom, en boucle : aucun restaurant n'est mis en avant (D-01).
  const suivant = tous.length > 1 ? tous[(tous.findIndex((x) => x.slug === r.slug) + 1) % tous.length] : undefined;
  return (
    <>
      {!r.exemple && <Structure noeuds={[restaurant(absolu, r, { menu: true, avis: r.avis }), filAriane(absolu, [["Restaurants", "/restaurants"], [r.ville, `/restaurants/${slugVille(r.ville)}`], [r.nom, `/r/${r.slug}`]])]} />}
      <ProfilRestaurant r={r} suivant={suivant && enCarte(suivant, maintenant)} maintenant={maintenant} />
    </>
  );
}
