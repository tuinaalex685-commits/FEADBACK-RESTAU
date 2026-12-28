import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { donnees } from "@/data";
import { notesParPlat } from "@/domain/indicateurs";
import { ContenuPage, NoteVerifiee, PhotoPlat } from "@/features/site-public/composants";
import { prix } from "@/features/site-public/format";
import { RailCategories } from "@/features/site-public/RailCategories";

export const metadata: Metadata = { title: "Menu" };

export default async function MenuRestaurant({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await donnees.restaurant(slug);
  if (!r) notFound();

  const [plats, categories, avis] = await Promise.all([donnees.plats(slug), donnees.categories(slug), donnees.avis(slug, { publicSeulement: true })]);
  const notes = new Map(notesParPlat(avis).map((n) => [n.platId, n]));
  const rubriques = [...categories].sort((a, b) => a.ordre - b.ordre).map((c) => ({ ...c, plats: plats.filter((p) => p.categorieId === c.id) })).filter((c) => c.plats.length > 0);

  return (
    <ContenuPage className="mx-auto max-w-6xl px-5 sm:px-8">
      <header className="pb-6 pt-8 lg:pt-14">
        <h1 className="text-[clamp(3rem,9vw,5.6rem)] font-extrabold leading-[0.9] tracking-tight [font-variation-settings:'wdth'_76]">Le menu</h1>
        <p className="mt-4 max-w-[52ch] text-taupe">
          Les notes viennent uniquement de clients servis ici. Un plat sans note n&apos;a simplement pas encore été noté.
        </p>
      </header>

      <RailCategories categories={rubriques.map(({ id, nom }) => ({ id, nom }))} />

      {rubriques.map((c) => (
        <section key={c.id} id={`cat-${c.id}`} aria-labelledby={`titre-${c.id}`} className="scroll-mt-40 pt-12">
          <h2 id={`titre-${c.id}`} className="text-[clamp(1.8rem,4vw,2.5rem)] font-extrabold tracking-tight [font-variation-settings:'wdth'_82]">
            {c.nom}
          </h2>
          <ul className="mt-6 grid gap-x-8 lg:grid-cols-2">
            {c.plats.map((p) => (
              <li key={p.id} className="border-t border-encre/12">
                <Link href={`/r/${slug}/menu/${p.slug}`} className="group flex gap-4 py-5" aria-describedby={!p.disponible ? `indispo-${p.id}` : undefined}>
                  <PhotoPlat plat={p} sizes="112px" className={`h-24 w-24 shrink-0 rounded-[18px] sm:h-28 sm:w-28 ${p.disponible ? "" : "opacity-50 grayscale"}`} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-[1.2rem] font-bold leading-tight decoration-resto decoration-2 underline-offset-4 group-hover:underline">{p.nom}</h3>
                      <p className="shrink-0 font-data text-[0.85rem] chiffres">{prix(p.prix)}</p>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[0.95rem] text-taupe">{p.description}</p>
                    <div className="mt-auto pt-2">
                      {p.disponible ? (
                        <NoteVerifiee n={notes.get(p.id)} />
                      ) : (
                        <span id={`indispo-${p.id}`} className="text-[0.88rem] font-semibold text-bissap">
                          Pas disponible aujourd&apos;hui
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </ContenuPage>
  );
}
