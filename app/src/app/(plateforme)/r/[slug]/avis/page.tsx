import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AVIS_MIN, filAriane, pourcent, restaurant } from "@/domain/structure";
import { slugVille } from "@/domain/villes";
import { lireAvis, lireProfil } from "@/donnees/lire";
import { CarteAvis } from "@/features/plateforme/CarteAvis";
import { Structure } from "@/features/plateforme/Structure";
import { bouton, cadre, Titre } from "@/features/site/base";
import { pluriel } from "@/features/site/format";
import { absolu, fiche } from "@/site";
import { cn } from "@/ui/cn";

export const dynamic = "force-dynamic";
const PAR_PAGE = 20;

async function lire({ params, searchParams }: PageProps<"/r/[slug]/avis">) {
  const r = await lireProfil((await params).slug);
  const page = Number((await searchParams).page ?? 1);
  // Une page au-delà du dernier avis n'existe pas : les robots ne tournent pas dans le vide.
  return r?.nbAvis && Number.isInteger(page) && page >= 1 && page <= Math.ceil(r.nbAvis / PAR_PAGE) ? { r, page } : null;
}
const adresse = (slug: string, page: number) => `/r/${slug}/avis${page > 1 ? `?page=${page}` : ""}`;

export async function generateMetadata(props: PageProps<"/r/[slug]/avis">): Promise<Metadata> {
  const trouve = await lire(props);
  if (!trouve) return { title: { absolute: "Avis introuvables, TablePulse" } };
  const { r, page } = trouve;
  return fiche({
    titre: `Avis sur ${r.nom}, ${r.ville}${page > 1 ? `, page ${page}` : ""}`,
    description: `${pluriel(r.nbAvis, "avis", "avis")} de clients servis en salle chez ${r.nom}, à ${r.ville}, avec les plats qu’ils ont mangés et les réponses du restaurant.`,
    chemin: adresse(r.slug, page), photo: r.photo, indexer: !r.exemple,
  });
}

export default async function Page(props: PageProps<"/r/[slug]/avis">) {
  const trouve = await lire(props);
  if (!trouve) notFound();
  const { r, page } = trouve;
  const avis = await lireAvis({ restaurantId: r.id, limite: PAR_PAGE, debut: (page - 1) * PAR_PAGE });
  const maintenant = new Date().toISOString();
  return (
    <>
      {!r.exemple && <Structure noeuds={[restaurant(absolu, r, { avis }), filAriane(absolu, [["Restaurants", "/restaurants"], [r.ville, `/restaurants/${slugVille(r.ville)}`], [r.nom, `/r/${r.slug}`], ["Avis", `/r/${r.slug}/avis`]])]} />}
      <Titre fond="bg-jaune text-nuit" phrase={`${pluriel(r.nbAvis, "avis", "avis")} de clients servis en salle, à ${r.ville}. Le restaurant peut répondre, il ne peut rien effacer.`} suite={r.recommandation.nombre >= AVIS_MIN && <p className="mt-3 text-xl font-extrabold">Recommandé par {r.recommandation.oui} clients sur {r.recommandation.nombre} ({pourcent(r.recommandation)} %)</p>}>
        <span className="block text-[0.62em] leading-[0.95] break-words">Avis sur {r.nom}</span>
      </Titre>
      <section aria-label="Avis" className={cn(cadre, "pt-4 pb-16")}>
        <div className="max-w-2xl">
          <div className="divide-y divide-filet">{avis.map((a) => <CarteAvis key={a.id} a={a} maintenant={maintenant} />)}</div>
          <nav aria-label="Pages d’avis" className="mt-6 flex flex-wrap gap-2.5">
            {page > 1 && <Link href={adresse(r.slug, page - 1)} className={cn(bouton, "bg-azur text-nuit")}>Avis plus récents</Link>}
            {page * PAR_PAGE < r.nbAvis && <Link href={adresse(r.slug, page + 1)} className={cn(bouton, "bg-nuit text-white")}>Avis plus anciens</Link>}
            <Link href={`/r/${r.slug}`} className={cn(bouton, "bg-jaune text-nuit")}>Voir le menu et les prix</Link>
          </nav>
        </div>
      </section>
    </>
  );
}
