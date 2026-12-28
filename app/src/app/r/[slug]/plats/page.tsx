import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { donnees } from "@/data";
import { popularitePlats } from "@/domain/indicateurs";
import { CartePlatAime, ContenuPage } from "@/features/site-public/composants";
import { BoutonRecherche } from "@/features/site-public/Compartiments";
import { classerPlats } from "@/features/site-public/fil";

export const metadata: Metadata = { title: "Plats les plus aimés" };

export default async function PlatsAimes({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await donnees.restaurant(slug);
  if (!r) notFound();

  const [plats, avis, story] = await Promise.all([donnees.plats(slug), donnees.avis(slug, { publicSeulement: true }), donnees.story(slug, { publicSeulement: true })]);
  const classement = classerPlats(plats, avis, story);
  const definition = popularitePlats(avis, story).definition;

  return (
    <ContenuPage className="mx-auto max-w-6xl px-5 sm:px-8">
      <header className="grid gap-6 pb-10 pt-6 lg:grid-cols-[1fr_auto] lg:items-end lg:pt-12">
        <div>
          <h1 className="text-[clamp(2.6rem,8vw,4.8rem)] font-extrabold leading-[0.92] tracking-tight [font-variation-settings:'wdth'_76]">Les plats les plus aimés</h1>
          <p className="mt-4 max-w-[56ch] text-taupe">{definition}</p>
        </div>
        <BoutonRecherche className="lg:w-[25rem]" />
      </header>

      {classement.length === 0 ? (
        <p className="text-taupe">Aucun plat n&apos;a encore reçu de commentaire ni de cœur.</p>
      ) : (
        <ol className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
          {classement.map((p, i) => (
            <li key={p.platId}>
              <CartePlatAime p={p} slug={slug} rang={i + 1} niveau={2} />
            </li>
          ))}
        </ol>
      )}
    </ContenuPage>
  );
}
