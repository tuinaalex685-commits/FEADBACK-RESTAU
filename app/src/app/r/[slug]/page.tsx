import Link from "next/link";
import { notFound } from "next/navigation";
import { donnees } from "@/data";
import { CartePlatAime, CarteStory, Commentaire, ContenuPage } from "@/features/site-public/composants";
import { BoutonRecherche, Compartiments, ListeDepliable } from "@/features/site-public/Compartiments";
import { chargerFil, classerPlats } from "@/features/site-public/fil";

export default async function AccueilRestaurant({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await donnees.restaurant(slug);
  if (!r) notFound();

  const { commentaires, photos, plats, avis, story } = await chargerFil(slug);
  const aimes = classerPlats(plats, avis, story).slice(0, 8);

  return (
    <ContenuPage className="mx-auto max-w-6xl px-5 sm:px-8">
      {/* En-tête court : le contenu principal, c'est ce que disent les clients. */}
      <header className="grid gap-6 pb-8 pt-6 lg:grid-cols-[1fr_auto] lg:items-end lg:pt-12">
        <div>
          <h1 className="text-[clamp(2.4rem,7vw,4.4rem)] font-extrabold leading-[0.92] tracking-tight [font-variation-settings:'wdth'_76]">{r.nom}</h1>
          <p className="mt-3 max-w-[48ch] text-taupe">{r.accroche} Ici, seuls les clients servis à table peuvent commenter.</p>
        </div>
        <BoutonRecherche className="lg:w-[25rem]" />
      </header>

      <Compartiments
        nbCommentaires={commentaires.length}
        nbPhotos={photos.length}
        commentaires={
          commentaires.length === 0 ? (
            <p className="py-8 text-taupe">Pas encore de commentaire. Le premier viendra d&apos;un client qui a scanné son ticket.</p>
          ) : (
            <ListeDepliable libelle="commentaires" pas={12} className="divide-y divide-encre/10">
              {commentaires.map((c) => (
                <Commentaire key={c.id} c={c} slug={slug} />
              ))}
            </ListeDepliable>
          )
        }
        story={
          photos.length === 0 ? (
            <p className="py-8 text-taupe">Pas encore de photo.</p>
          ) : (
            <>
              <ul className="mt-4 grid grid-cols-2 gap-3">
                {photos.slice(0, 4).map((s) => (
                  <li key={s.id}>
                    <CarteStory s={s} slug={slug} sizes="(min-width: 1024px) 20vw, 50vw" />
                  </li>
                ))}
              </ul>
              {photos.length > 4 && (
                <Link href={`/r/${slug}/story`} className="mt-4 inline-flex min-h-11 items-center font-semibold underline decoration-resto decoration-2 underline-offset-4">
                  Voir les {photos.length} photos
                </Link>
              )}
            </>
          )
        }
      />

      {aimes.length > 0 && (
        <section aria-labelledby="titre-aimes" className="mt-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="titre-aimes" className="text-[clamp(1.9rem,4.5vw,2.8rem)] font-extrabold leading-[1] tracking-tight [font-variation-settings:'wdth'_82]">
                Les plats les plus aimés
              </h2>
              <p className="mt-2 max-w-[52ch] text-[0.95rem] text-taupe">Classés par les cœurs et les commentaires des clients, pas par une note.</p>
            </div>
            <Link href={`/r/${slug}/plats`} className="font-semibold underline decoration-resto decoration-2 underline-offset-4">
              Tout le classement
            </Link>
          </div>
          <ol className="-mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:-mx-8 sm:px-8">
            {aimes.map((p, i) => (
              <li key={p.platId} className="w-[62vw] shrink-0 snap-start sm:w-[16rem]">
                <CartePlatAime p={p} slug={slug} rang={i + 1} />
              </li>
            ))}
          </ol>
        </section>
      )}
    </ContenuPage>
  );
}
