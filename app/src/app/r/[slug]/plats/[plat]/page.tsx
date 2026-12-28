import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { donnees } from "@/data";
import { CarteStory, Commentaire, ContenuPage, PhotoPlat } from "@/features/site-public/composants";
import { ListeDepliable } from "@/features/site-public/Compartiments";
import { chargerFil, classerPlats } from "@/features/site-public/fil";
import { prix } from "@/features/site-public/format";
import { IconBulle, IconCoeur, IconFleche } from "@/ui/icons";

export async function generateStaticParams({ params }: { params: { slug: string } }) {
  return (await donnees.plats(params.slug)).map((p) => ({ plat: p.slug }));
}

type Params = { params: Promise<{ slug: string; plat: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, plat } = await params;
  const p = await donnees.plat(slug, plat);
  return p ? { title: `${p.nom} : ce qu'en disent les clients`, description: p.description } : {};
}

export default async function FichePlat({ params }: Params) {
  const { slug, plat: platSlug } = await params;
  const [r, p] = await Promise.all([donnees.restaurant(slug), donnees.plat(slug, platSlug)]);
  if (!r || !p) notFound();

  const { commentaires, photos, plats, avis, story } = await chargerFil(slug, p.id);
  const stats = classerPlats(plats, avis, story).find((x) => x.platId === p.id);

  return (
    <ContenuPage className="mx-auto max-w-6xl px-5 sm:px-8">
      <nav aria-label="Fil d'Ariane" className="pt-5">
        <Link href={`/r/${slug}/plats`} className="inline-flex min-h-11 items-center gap-2 font-semibold hover:underline">
          <IconFleche size={16} className="rotate-180" />
          Les plats les plus aimés
        </Link>
      </nav>

      <div className="grid gap-10 pt-3 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <PhotoPlat plat={p} priority sizes="(min-width: 1024px) 45vw, 100vw" className="aspect-[4/3] rounded-[28px]" />
          {p.credit && (
            <p className="mt-2 text-[0.8rem] text-taupe">
              Photo : {p.credit.auteur}, {p.credit.licence}.{" "}
              <a href={p.credit.source} className="underline" rel="noopener noreferrer" target="_blank">
                Source
              </a>
            </p>
          )}
          <h1 className="mt-6 text-[clamp(2.4rem,6vw,3.8rem)] font-extrabold leading-[0.95] tracking-tight [font-variation-settings:'wdth'_78]">{p.nom}</h1>
          <p className="mt-3 max-w-[48ch] text-taupe">{p.description}</p>
          <p className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="inline-flex items-center gap-2 font-semibold">
              <IconCoeur plein size={20} className="text-coeur" />
              <span className="chiffres">{stats?.coeurs ?? 0}</span> j&apos;aime
            </span>
            <span className="inline-flex items-center gap-2 font-semibold">
              <IconBulle size={20} />
              <span className="chiffres">{commentaires.length}</span> commentaire{commentaires.length > 1 ? "s" : ""}
            </span>
            <span className="font-data text-[0.9rem] text-taupe chiffres">{prix(p.prix)}</span>
          </p>
          {!p.disponible && <p className="mt-3 font-semibold text-bissap">Pas disponible aujourd&apos;hui.</p>}
        </div>

        <div className="min-w-0">
          <section aria-labelledby="titre-commentaires">
            <h2 id="titre-commentaires" className="text-[1.6rem] font-extrabold tracking-tight [font-variation-settings:'wdth'_84]">
              Ce qu&apos;en disent les clients
            </h2>
            {commentaires.length === 0 ? (
              <p className="py-6 text-taupe">Personne n&apos;a encore commenté ce plat. Le premier commentaire viendra d&apos;un client servi ici.</p>
            ) : (
              <ListeDepliable libelle="commentaires" pas={10} className="divide-y divide-encre/10">
                {commentaires.map((c) => (
                  <Commentaire key={c.id} c={c} slug={slug} sansPlats />
                ))}
              </ListeDepliable>
            )}
          </section>

          {photos.length > 0 && (
            <section aria-labelledby="titre-photos" className="mt-12">
              <h2 id="titre-photos" className="text-[1.6rem] font-extrabold tracking-tight [font-variation-settings:'wdth'_84]">
                En photo, sur place
              </h2>
              <ul className="mt-4 grid grid-cols-2 gap-3">
                {photos.slice(0, 6).map((s) => (
                  <li key={s.id}>
                    <CarteStory s={s} slug={slug} sizes="(min-width: 1024px) 25vw, 50vw" />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </ContenuPage>
  );
}
