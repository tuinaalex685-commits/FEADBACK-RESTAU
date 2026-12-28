import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { donnees } from "@/data";
import { notesParPlat } from "@/domain/indicateurs";
import type { Critere, Note } from "@/domain/types";
import { BadgeVisiteVerifiee, ContenuPage, LIBELLES_CRITERES, NoteVerifiee, PhotoPlat } from "@/features/site-public/composants";
import { ilYa, note, prix } from "@/features/site-public/format";
import { IconFleche } from "@/ui/icons";

export async function generateStaticParams({ params }: { params: { slug: string } }) {
  return (await donnees.plats(params.slug)).map((p) => ({ plat: p.slug }));
}

type Params = { params: Promise<{ slug: string; plat: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, plat } = await params;
  const p = await donnees.plat(slug, plat);
  return p ? { title: p.nom, description: p.description } : {};
}

export default async function FichePlat({ params }: Params) {
  const { slug, plat: platSlug } = await params;
  const [r, p] = await Promise.all([donnees.restaurant(slug), donnees.plat(slug, platSlug)]);
  if (!r || !p) notFound();

  const [plats, categories, avis] = await Promise.all([donnees.plats(slug), donnees.categories(slug), donnees.avis(slug, { publicSeulement: true })]);
  const maintenant = donnees.maintenant();
  const n = notesParPlat(avis).find((x) => x.platId === p.id);
  const categorie = categories.find((c) => c.id === p.categorieId);

  // Critères : moyenne par critère, seulement sur les notes données pour CE plat.
  const parCritere = new Map<Critere, Note[]>();
  const retours: { id: string; clientId: string; note: Note | null; commentaire: string; creeLe: string }[] = [];
  for (const a of avis)
    for (const np of a.notesPlats) {
      if (np.platId !== p.id) continue;
      for (const [c, v] of Object.entries(np.criteres) as [Critere, Note][]) parCritere.set(c, [...(parCritere.get(c) ?? []), v]);
      if (np.commentaire) retours.push({ id: `${a.id}-${np.platId}`, clientId: a.clientId, note: np.note, commentaire: np.commentaire, creeLe: a.creeLe });
    }
  const criteres = [...parCritere].map(([c, v]) => ({ c, moyenne: v.reduce((s, x) => s + x, 0) / v.length, nombre: v.length })).sort((a, b) => b.nombre - a.nombre);
  retours.sort((a, b) => b.creeLe.localeCompare(a.creeLe));
  const derniers = retours.slice(0, 6);
  const auteurs = await Promise.all(derniers.map((x) => donnees.nomPublic(x.clientId)));
  const voisins = plats.filter((x) => x.categorieId === p.categorieId && x.id !== p.id && x.disponible).slice(0, 3);

  return (
    <ContenuPage className="mx-auto max-w-6xl px-5 sm:px-8">
      <nav aria-label="Fil d'Ariane" className="pt-6 text-[0.92rem] text-taupe">
        <Link href={`/r/${slug}/menu`} className="inline-flex min-h-11 items-center gap-2 font-semibold text-encre hover:underline">
          <IconFleche size={16} className="rotate-180" />
          Le menu
        </Link>
        {categorie && <span className="ml-2">{categorie.nom}</span>}
      </nav>

      <div className="grid gap-10 pt-4 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
        <div>
          <PhotoPlat plat={p} priority sizes="(min-width: 1024px) 55vw, 100vw" className="aspect-[4/3] rounded-[28px]" />
          {p.credit && (
            <p className="mt-2 text-[0.8rem] text-taupe">
              Photo : {p.credit.auteur}, {p.credit.licence}.{" "}
              <a href={p.credit.source} className="underline" rel="noopener noreferrer" target="_blank">
                Source
              </a>
            </p>
          )}
        </div>

        <div className="lg:pt-4">
          <h1 className="text-[clamp(2.6rem,6vw,4.2rem)] font-extrabold leading-[0.95] tracking-tight [font-variation-settings:'wdth'_78]">{p.nom}</h1>
          <p className="mt-4 font-data text-[1.05rem] chiffres">{prix(p.prix)}</p>
          {!p.disponible && <p className="mt-3 font-semibold text-bissap">Pas disponible aujourd&apos;hui.</p>}
          <p className="mt-5 max-w-[50ch] text-[1.08rem] leading-relaxed">{p.description}</p>

          <div className="mt-8 rounded-[24px] bg-papier p-6">
            {n ? (
              <>
                <p className="flex items-baseline gap-3">
                  <span className="text-[3rem] font-extrabold leading-none chiffres">{note(n.moyenne)}</span>
                  <span className="text-taupe">
                    sur 5, d&apos;après {n.nombre} client{n.nombre > 1 ? "s" : ""} servi{n.nombre > 1 ? "s" : ""} ici
                  </span>
                </p>
                {criteres.length > 0 && (
                  <dl className="mt-6 space-y-3">
                    {criteres.map(({ c, moyenne, nombre }) => (
                      <div key={c} className="grid grid-cols-[9.5rem_1fr_2.5rem] items-center gap-3 text-[0.92rem]">
                        <dt>{LIBELLES_CRITERES[c]}</dt>
                        <dd className="h-2 overflow-hidden rounded-full bg-filet/60" aria-hidden>
                          <span className="block h-full rounded-full bg-resto" style={{ width: `${(moyenne / 5) * 100}%` }} />
                        </dd>
                        <dd className="text-right font-semibold chiffres">
                          {note(moyenne)}
                          <span className="sr-only">
                            {" "}
                            sur 5, {nombre} note{nombre > 1 ? "s" : ""}
                          </span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </>
            ) : (
              <>
                <NoteVerifiee n={undefined} className="text-[1.05rem]" />
                <p className="mt-2 text-[0.95rem] text-taupe">Personne ne l&apos;a encore noté. La première note viendra d&apos;un client servi ici.</p>
              </>
            )}
          </div>
        </div>
      </div>

      {derniers.length > 0 && (
        <section aria-labelledby="titre-retours" className="mt-16">
          <h2 id="titre-retours" className="text-[clamp(1.8rem,4vw,2.5rem)] font-extrabold tracking-tight [font-variation-settings:'wdth'_82]">
            Ce qu&apos;en disent les clients
          </h2>
          <ul className="mt-6 grid gap-x-10 gap-y-8 md:grid-cols-2">
            {derniers.map((x, i) => (
              <li key={x.id} className="border-t border-encre/15 pt-5">
                <p className="text-[1.05rem] leading-relaxed">« {x.commentaire} »</p>
                <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-[0.9rem] text-taupe">
                  <span className="font-semibold text-encre">{auteurs[i] ?? "Client"}</span>
                  <span>{ilYa(x.creeLe, maintenant)}</span>
                  {x.note !== null && <span className="chiffres">{x.note}/5</span>}
                  <BadgeVisiteVerifiee />
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {voisins.length > 0 && (
        <section aria-labelledby="titre-voisins" className="mt-16">
          <h2 id="titre-voisins" className="text-[1.5rem] font-extrabold tracking-tight [font-variation-settings:'wdth'_86]">
            Dans la même partie du menu
          </h2>
          <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {voisins.map((v) => (
              <li key={v.id}>
                <Link href={`/r/${slug}/menu/${v.slug}`} className="group flex items-center gap-4 rounded-[20px] bg-papier p-3 transition-colors hover:bg-papier/60">
                  <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[14px] bg-filet/50">
                    {v.photo && <Image src={v.photo} alt="" fill sizes="64px" quality={60} className="object-cover" />}
                  </span>
                  <span>
                    <span className="block font-semibold group-hover:underline">{v.nom}</span>
                    <span className="font-data text-[0.8rem] text-taupe chiffres">{prix(v.prix)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </ContenuPage>
  );
}
