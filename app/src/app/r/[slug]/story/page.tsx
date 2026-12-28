import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { donnees } from "@/data";
import { platParId } from "@/domain/indicateurs";
import { ContenuPage } from "@/features/site-public/composants";
import { ilYa } from "@/features/site-public/format";

export const metadata: Metadata = { title: "Story Time" };

export default async function StoryRestaurant({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await donnees.restaurant(slug);
  if (!r) notFound();

  const [plats, story] = await Promise.all([donnees.plats(slug), donnees.story(slug, { publicSeulement: true })]);
  const maintenant = donnees.maintenant();
  const publications = [...story].sort((a, b) => b.creeLe.localeCompare(a.creeLe));
  const auteurs = await Promise.all(publications.map((s) => donnees.nomPublic(s.clientId)));

  return (
    <ContenuPage className="mx-auto max-w-6xl px-5 sm:px-8">
      <header className="pb-10 pt-8 lg:pt-14">
        <h1 className="text-[clamp(3rem,9vw,5.6rem)] font-extrabold leading-[0.9] tracking-tight [font-variation-settings:'wdth'_76]">Story Time</h1>
        <p className="mt-4 max-w-[54ch] text-taupe">
          Des photos prises par les clients pendant leur repas. Chacune est liée à une visite confirmée par le personnel, et relue par la maison avant d&apos;être publiée.
        </p>
      </header>

      {publications.length === 0 ? (
        <p className="text-taupe">Aucune photo pour l&apos;instant. Les premières arriveront avec les prochains clients.</p>
      ) : (
        <ul className="columns-2 gap-3 sm:columns-3 lg:gap-4">
          {publications.map((s, i) => {
            const plat = s.platId ? platParId(plats, s.platId) : null;
            const haute = i % 3 === 0;
            return (
              <li key={s.id} className="mb-3 break-inside-avoid lg:mb-4">
                <figure className="overflow-hidden rounded-[20px] bg-papier">
                  <div className={`relative ${haute ? "aspect-[3/4]" : "aspect-square"}`}>
                    <Image src={s.photo} alt={s.legende} fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 33vw, 50vw" quality={65} className="object-cover" />
                  </div>
                  <figcaption className="p-3 text-[0.9rem]">
                    <p className="leading-snug">{s.legende}</p>
                    <p className="mt-2 flex flex-wrap items-center gap-x-2 text-[0.82rem] text-taupe">
                      <span className="font-semibold text-encre">{auteurs[i] ?? "Client"}</span>
                      <span>{ilYa(s.creeLe, maintenant)}</span>
                      {s.likes.length > 0 && (
                        <span>
                          {s.likes.length} j&apos;aime
                        </span>
                      )}
                    </p>
                    {plat && (
                      <Link href={`/r/${slug}/menu/${plat.slug}`} className="mt-2 inline-flex min-h-9 items-center font-semibold underline decoration-resto decoration-2 underline-offset-4">
                        {plat.nom}
                      </Link>
                    )}
                  </figcaption>
                </figure>
              </li>
            );
          })}
        </ul>
      )}
    </ContenuPage>
  );
}
