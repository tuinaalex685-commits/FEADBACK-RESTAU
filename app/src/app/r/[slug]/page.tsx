import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { donnees } from "@/data";
import { noteMoyenne, notesParPlat, platParId, platsMieuxNotes } from "@/domain/indicateurs";
import { CarteAvis, CartePlat, ContenuPage } from "@/features/site-public/composants";
import { cleTheme, ilYa, note } from "@/features/site-public/format";
import { IconEtoile, IconFleche } from "@/ui/icons";

export default async function AccueilRestaurant({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await donnees.restaurant(slug);
  if (!r) notFound();

  const [plats, categories, avis, story] = await Promise.all([
    donnees.plats(slug),
    donnees.categories(slug),
    donnees.avis(slug, { publicSeulement: true }),
    donnees.story(slug, { publicSeulement: true }),
  ]);
  const maintenant = donnees.maintenant();
  const globale = noteMoyenne(avis, "globale");
  const meilleurs = platsMieuxNotes(avis, 3);
  const notes = new Map(notesParPlat(avis).map((n) => [n.platId, n]));
  const recents = [...avis].filter((a) => a.commentaire).sort((a, b) => b.creeLe.localeCompare(a.creeLe)).slice(0, 3);
  const auteurs = await Promise.all(recents.map((a) => donnees.nomPublic(a.clientId)));
  const photos = [...story].sort((a, b) => b.creeLe.localeCompare(a.creeLe)).slice(0, 5);
  const cle = cleTheme(r);

  return (
    <ContenuPage>
      {/* Premier écran : le nom en très grand, la note vérifiée, et l'assiette qui flotte. */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-8 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:pt-14">
        <div>
          <p className="text-[0.95rem] text-taupe">
            {r.quartier}, {r.ville}
          </p>
          <h1 className="mt-3 text-[clamp(3rem,10vw,6.4rem)] font-extrabold leading-[0.9] tracking-tight [font-variation-settings:'wdth'_76]">
            {r.nom}
          </h1>
          <p className="mt-6 max-w-[34ch] font-accent text-[clamp(1.25rem,2.4vw,1.6rem)] leading-snug">{r.accroche}</p>
          <p className="mt-4 max-w-[52ch] text-taupe">{r.description}</p>

          {globale.disponible && (
            <p className="mt-7 inline-flex items-center gap-3 rounded-full bg-papier px-4 py-2 shadow-[0_1px_0_rgba(20,20,20,0.08)]">
              <IconEtoile plein size={18} className="text-resto" />
              <span className="text-[1.15rem] font-bold chiffres">{note(globale.valeur.moyenne)}</span>
              <span className="text-[0.92rem] text-taupe">sur {globale.valeur.nombre} avis vérifiés</span>
            </p>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={`/r/${slug}/menu`}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-resto px-6 font-semibold text-sur-resto transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
            >
              Voir le menu
              <IconFleche size={18} />
            </Link>
            <Link href={`/r/${slug}/avis`} className="inline-flex min-h-12 items-center rounded-full border border-encre/20 px-6 font-semibold transition-colors hover:border-encre">
              Lire les avis
            </Link>
          </div>
        </div>

        <div className="relative mx-auto aspect-square w-full max-w-[520px]">
          <div aria-hidden className="absolute inset-[12%] rounded-full bg-resto/20 blur-3xl" />
          <Image
            src={`/demo/3d/hero-${cle}.webp`}
            alt={`Une assiette de la maison, aux couleurs de ${r.nom}`}
            fill
            priority
            sizes="(min-width: 1024px) 520px, 90vw"
            className="flotte object-contain"
          />
        </div>
      </section>

      {/* Les plats que les clients notent le mieux : uniquement à partir de 3 notes (SEUILS). */}
      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="max-w-[18ch] text-[clamp(2rem,4.5vw,3rem)] font-extrabold leading-[1] tracking-tight [font-variation-settings:'wdth'_82]">
            Ce que les clients notent le mieux
          </h2>
          <Link href={`/r/${slug}/menu`} className="font-semibold underline decoration-resto decoration-2 underline-offset-4">
            Tout le menu
          </Link>
        </div>
        {meilleurs.disponible ? (
          <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {meilleurs.valeur.map((n) => {
              const plat = platParId(plats, n.platId);
              if (!plat) return null;
              return <CartePlat key={plat.id} slug={slug} plat={plat} n={notes.get(plat.id)} categorie={categories.find((c) => c.id === plat.categorieId)?.nom} />;
            })}
          </div>
        ) : (
          <p className="mt-6 text-taupe">{meilleurs.raison}</p>
        )}
      </section>

      {/* Derniers avis : chacun vient d'un repas servi et confirmé. */}
      {recents.length > 0 && (
        <section className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 className="text-[clamp(2rem,4.5vw,3rem)] font-extrabold leading-[1] tracking-tight [font-variation-settings:'wdth'_82]">Les derniers passages</h2>
            <p className="mt-4 max-w-[36ch] text-taupe">
              On ne peut laisser un avis qu&apos;après un repas servi ici : le serveur confirme la table, le client reçoit son ticket.
            </p>
            <Link href={`/r/${slug}/avis`} className="mt-6 inline-block font-semibold underline decoration-resto decoration-2 underline-offset-4">
              Tous les avis
            </Link>
          </div>
          <div className="flex flex-col gap-8">
            {recents.map((a, i) => (
              <CarteAvis key={a.id} avis={a} auteur={auteurs[i] ?? "Client"} quand={ilYa(a.creeLe, maintenant)} plats={plats} slug={slug} />
            ))}
          </div>
        </section>
      )}

      {/* Aperçu Story Time : les photos prises sur place. */}
      {photos.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-[clamp(2rem,4.5vw,3rem)] font-extrabold leading-[1] tracking-tight [font-variation-settings:'wdth'_82]">Pris sur place</h2>
            <Link href={`/r/${slug}/story`} className="font-semibold underline decoration-resto decoration-2 underline-offset-4">
              Voir Story Time
            </Link>
          </div>
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((s, i) => {
              const plat = s.platId ? platParId(plats, s.platId) : null;
              return (
                <li key={s.id} className={i === 0 ? "col-span-2 sm:col-span-1 sm:row-span-2" : ""}>
                  <figure className="group relative h-full overflow-hidden rounded-[20px]">
                    <div className={`relative ${i === 0 ? "aspect-square sm:aspect-auto sm:h-full" : "aspect-square"}`}>
                      <Image src={s.photo} alt={s.legende} fill sizes="(min-width: 640px) 33vw, 50vw" quality={65} className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                    </div>
                    {plat && (
                      <figcaption className="absolute inset-x-2 bottom-2 rounded-full bg-papier/92 px-3 py-1.5 text-[0.82rem] font-medium backdrop-blur-sm">{plat.nom}</figcaption>
                    )}
                  </figure>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </ContenuPage>
  );
}
