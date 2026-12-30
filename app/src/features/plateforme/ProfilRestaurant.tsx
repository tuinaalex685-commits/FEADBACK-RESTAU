import Link from "next/link";
import { ViewTransition } from "react";
import { AVIS_MIN, pourcent } from "@/domain/structure";
import { slugVille } from "@/domain/villes";
import type { PlatMenu, Profil } from "@/donnees/lire";
import { action, bouton, cadre, Disque, Photo } from "@/features/site/base";
import { etatOuverture, heure, lienItineraire, lienWhatsApp, nomJour, pluriel, prix, telephoneLisible } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { BandeStory } from "./BandeStory";
import { CarteAvis } from "./CarteAvis";
import type { RestaurantCarte } from "./CarteRestaurant";
import { RepasVise } from "./RepasVise";
import { Reperes } from "./Reperes";

const grand = "titre-pub text-[clamp(2.3rem,9vw,4.5rem)] leading-[1.02]";

/** Profil public : la photo, le menu par catégorie avec ses prix (D-33), les avis, comment venir, puis la table suivante. */
export function ProfilRestaurant({ r, suivant, maintenant }: { r: Profil; suivant?: RestaurantCarte; maintenant: string }) {
  const ouverture = etatOuverture(r.horaires, maintenant);
  const whatsapp = r.whatsapp && lienWhatsApp({ whatsapp: r.whatsapp, nom: r.nom });
  const itineraire = r.lat !== null && r.lng !== null ? lienItineraire({ coordonnees: { lat: r.lat, lng: r.lng } }) : null;
  const reperes = [...r.menu.map((c) => [`c-${c.id}`, c.nom]), r.avis.length && ["avis", "Avis"], r.stories.length && ["story", "Story Time"], ["venir", "Venir"]].filter((x): x is [string, string] => !!x);
  const montants = r.menu.flatMap((c) => c.plats).map((p) => p.prix);
  const credits = r.menu.flatMap((c) => c.plats).filter((p) => p.credit);
  return (
    <>
      <RepasVise />
      <header className="relative isolate flex min-h-[92svh] flex-col justify-end overflow-clip bg-nuit text-white">
        <ViewTransition name={`resto-${r.slug}`} share="morph" default="none">
          <span className="absolute inset-0 -z-20 overflow-hidden bg-nuit">{r.photo && <span className="recule absolute inset-0"><Photo src={r.photo} alt={`${r.nom}, ${r.ville}`} sizes="100vw" priority /></span>}<span aria-hidden className="absolute inset-0 bg-linear-to-t from-nuit via-nuit/10 via-65% to-nuit/10" /></span>
        </ViewTransition>
        <ViewTransition enter="mots" default="none">
          <div className={cn(cadre, "grid items-end gap-x-14 gap-y-7 pt-32 pb-28 lg:grid-cols-[minmax(0,1fr)_auto] lg:pb-16")}>
            <div>
              <h1 className="titre-pub max-w-[12ch] text-[clamp(2.7rem,12vw,6rem)] leading-[1] break-words">{r.nom}</h1>
              <p className="mt-5 max-w-[34ch] text-xl leading-snug">{r.accroche}</p>
              <p className="mt-3">{r.quartier}, <Link href={`/restaurants/${slugVille(r.ville)}`}>{r.ville}</Link>. {ouverture.texte}.</p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <a href="#menu" className={cn(action, "bg-white text-nuit")}>Voir le menu<Disque /></a>
              {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={cn(bouton, "border border-white/70 text-white")}>Écrire sur WhatsApp</a>}
            </div>
          </div>
        </ViewTransition>
      </header>

      <Reperes liste={reperes} />

      <section id="menu" aria-labelledby="t-menu" className={cn(cadre, "scroll-mt-14 py-16 lg:py-28")}>
        <h2 id="t-menu" className={grand}>Le menu</h2>
        {montants.length > 0 && <p className="mt-4 text-lg text-taupe">{pluriel(montants.length, "repas", "repas")}, de {prix(Math.min(...montants))} à {prix(Math.max(...montants))}</p>}
        {r.menu.length === 0 && <p className="mt-6 text-xl">Le restaurant prépare son menu. Revenez bientôt.</p>}
        {r.menu.map((c) => {
          const enPhoto = c.plats.filter((p) => p.photo), enLigne = c.plats.filter((p) => !p.photo);
          return (
            <section key={c.id} id={`c-${c.id}`} aria-label={c.nom} className="scroll-mt-14 pt-14 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-x-14 lg:pt-24">
              <h3 className="mb-7 text-[1.7rem] lg:sticky lg:top-24 lg:self-start">{c.nom}</h3>
              <div>
                {enPhoto.length > 0 && <ul className="grid grid-cols-2 gap-x-4 gap-y-10 lg:gap-x-8 lg:gap-y-16">{enPhoto.map((p, i) => <PlatPhoto key={p.id} p={p} chez={r.slug} large={i === 0 && enPhoto.length % 2 === 1} />)}</ul>}
                {enLigne.length > 0 && <ul className={cn("divide-y divide-filet border-y border-filet", enPhoto.length > 0 && "mt-12")}>{enLigne.map((p) => <PlatLigne key={p.id} p={p} chez={r.slug} />)}</ul>}
              </div>
            </section>
          );
        })}
      </section>

      {r.recompenses.length > 0 && (
        <section aria-labelledby="t-fidelite" className="bg-azur py-16 lg:py-24">
          <div className={cn(cadre, "grid gap-x-16 gap-y-8 lg:grid-cols-2")}>
            <div>
              <h2 id="t-fidelite" className={grand}>Revenir, ça compte</h2>
              <p className="mt-5 max-w-[36ch] text-xl leading-snug font-normal">Chaque repas vérifié rapporte {pluriel(r.points_par_visite, "point")} ici, quel que soit votre avis.</p>
            </div>
            <ul className="divide-y divide-nuit/25 border-y border-nuit/25 lg:self-end">
              {r.recompenses.map((x) => (
                <li key={x.id} className="flex items-baseline justify-between gap-5 py-4">
                  <span><span className="block text-[1.35rem] leading-tight font-semibold">{x.nom}</span><span className="block">{x.description}</span></span>
                  <span className="chiffres shrink-0 text-lg font-semibold">{pluriel(x.points, "point")}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {r.avis.length > 0 && (
        <section id="avis" aria-labelledby="t-avis" className="scroll-mt-14 bg-jaune py-16 lg:py-28">
          <div className={cn(cadre, "grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]")}>
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 id="t-avis" className={grand}>Ça parle à table</h2>
              <p className="mt-5 max-w-[34ch] text-xl leading-snug font-normal">Chaque avis part du QR d’un ticket servi en salle. Le restaurant peut répondre, il ne peut rien effacer.</p>
              {r.recommandation.nombre >= AVIS_MIN && <p className="mt-3 text-xl font-semibold">Recommandé par {r.recommandation.oui} clients sur {r.recommandation.nombre} ({pourcent(r.recommandation)} %)</p>}
              <Link href={`/r/${r.slug}/avis`} className={cn(bouton, "mt-7 bg-nuit text-white")}>Lire tous les avis ({r.nbAvis})</Link>
            </div>
            <ul className="divide-y divide-nuit/25 border-y border-nuit/25">
              {r.avis.map((a) => <li key={a.id}><CarteAvis a={a} maintenant={maintenant} /></li>)}
            </ul>
          </div>
        </section>
      )}

      {r.stories.length > 0 && (
        <section id="story" aria-labelledby="t-story" className="scroll-mt-14 overflow-clip bg-nuit py-14 text-white lg:py-20">
          <h2 id="t-story" className={cn(cadre, grand)}>#StoryTime</h2>
          <BandeStory stories={r.stories} />
        </section>
      )}

      <section id="venir" aria-labelledby="t-venir" className={cn(cadre, "grid scroll-mt-14 gap-x-16 gap-y-10 py-14 lg:grid-cols-2 lg:py-20")}>
        <div>
          <h2 id="t-venir" className={grand}>Venir</h2>
          <p className="mt-5 max-w-[44ch] text-lg">{r.description}</p>
          <p className="mt-5 text-xl leading-snug font-normal">{r.adresse}</p>
          {r.telephone && <a href={`tel:${r.telephone}`} className="mt-1 inline-flex min-h-11 items-center text-lg">{telephoneLisible(r.telephone)}</a>}
          {itineraire && <p className="mt-5"><a href={itineraire} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-nuit text-white")}>Ouvrir l’itinéraire</a></p>}
        </div>
        <dl aria-label="Horaires">
          {[1, 2, 3, 4, 5, 6, 0].map((j) => {
            const h = r.horaires.find((x) => x.jour === j);
            return (
              <div key={j} className={cn("flex min-h-12 items-center justify-between px-4 text-lg", j === new Date(maintenant).getUTCDay() && "rounded-bloc bg-nuit font-medium text-white")}>
                <dt className="first-letter:uppercase">{nomJour(j)}</dt>
                <dd className="chiffres">{!h || "ferme" in h ? "Fermé" : `${heure(h.ouverture)} à ${heure(h.fermeture)}`}</dd>
              </div>
            );
          })}
        </dl>
        {credits.length > 0 && (
          <details className="text-[0.92rem] text-taupe lg:col-span-2">
            <summary className="inline-flex min-h-11 cursor-pointer items-center underline">Crédits des photos</summary>
            <ul className="mt-2 grid gap-1">{credits.map((p) => <li key={p.id}>{p.nom} : <a href={p.credit!.source} target="_blank" rel="noopener noreferrer">{p.credit!.auteur}</a>, {p.credit!.licence}</li>)}</ul>
          </details>
        )}
      </section>

      {suivant && (
        <Link href={`/r/${suivant.slug}`} prefetch className="group relative isolate flex min-h-[72svh] flex-col justify-end overflow-clip bg-nuit text-white no-underline -outline-offset-8">
          <ViewTransition name={`resto-${suivant.slug}`} share="morph" default="none">
            <span className="absolute inset-0 -z-20 overflow-hidden bg-nuit">{suivant.photo && <Photo src={suivant.photo} alt="" sizes="100vw" className="transition-transform duration-1200 ease-sortie group-hover:scale-[1.04]" />}<span aria-hidden className="absolute inset-0 bg-linear-to-t from-nuit via-nuit/15 via-65% to-nuit/10" /></span>
          </ViewTransition>
          <span className={cn(cadre, "block pb-12 lg:pb-20")}>
            <span className="titre-pub block max-w-[14ch] text-[clamp(2.3rem,10vw,5rem)] leading-[1]">{suivant.nom}</span>
            <span className="mt-3 block">{suivant.quartier}, {suivant.ville}</span>
            <span className={cn(action, "mt-6 bg-white text-nuit")}>Passer à cette table<Disque /></span>
          </span>
        </Link>
      )}
    </>
  );
}

/** Un repas en photo. Le prix se lit toujours au même endroit, sous le nom. */
function PlatPhoto({ p, chez, large }: { p: PlatMenu; chez: string; large: boolean }) {
  return (
    <li id={`plat-${p.slug}`} className={cn("group relative scroll-mt-24 rounded-bloc transition-[background-color,box-shadow] duration-500 data-vise:bg-jaune data-vise:shadow-[0_0_0_10px_var(--color-jaune)] [&[data-vise]_p]:text-nuit", large && "col-span-2")}>
      <ViewTransition name={`plat-${chez}-${p.slug}`} share="morph" default="none">
        <span className={cn("relative block overflow-hidden rounded-bloc bg-azur", large ? "aspect-[4/3] lg:aspect-[16/9]" : "aspect-[4/5]", !p.disponible && "grayscale")}><Photo src={p.photo!} alt="" sizes={large ? "(min-width: 1024px) 60vw, 100vw" : "(min-width: 1024px) 30vw, 50vw"} className="transition-transform duration-1200 ease-sortie group-hover:scale-[1.04]" /></span>
      </ViewTransition>
      <h4 className="mt-4 text-[1.1rem] leading-tight lg:text-[1.45rem]"><Link href={`/r/${chez}/${p.slug}`} className="no-underline after:absolute after:inset-0">{p.nom}</Link></h4>
      <p className="chiffres mt-1.5 font-medium lg:text-[1.1rem]">{p.disponible ? prix(p.prix) : "Pas aujourd’hui"}</p>
      <p className={cn("mt-1.5 text-[0.95rem] leading-snug text-taupe", !large && "max-lg:hidden")}>{p.description}</p>
      {p.aime && p.aime.nombre > 0 && <p className="mt-1.5 text-[0.9rem] text-taupe">Aimé par {p.aime.bons} clients sur {p.aime.nombre}</p>}
    </li>
  );
}

function PlatLigne({ p, chez }: { p: PlatMenu; chez: string }) {
  return (
    <li id={`plat-${p.slug}`} className={cn("group relative flex scroll-mt-24 items-baseline justify-between gap-6 py-5 transition-colors data-vise:bg-jaune data-vise:px-4 [&[data-vise]_p]:text-nuit", !p.disponible && "text-taupe")}>
      <div className="min-w-0">
        <h4 className="text-[1.15rem] leading-tight lg:text-[1.35rem]"><Link href={`/r/${chez}/${p.slug}`} className="no-underline group-hover:underline after:absolute after:inset-0">{p.nom}</Link></h4>
        <p className="mt-1 leading-snug text-taupe">{p.description}</p>
        {p.aime && p.aime.nombre > 0 && <p className="mt-1 text-[0.9rem] text-taupe">Aimé par {p.aime.bons} clients sur {p.aime.nombre}</p>}
      </div>
      <p className="chiffres shrink-0 font-medium lg:text-[1.1rem]">{p.disponible ? prix(p.prix) : "Pas aujourd’hui"}</p>
    </li>
  );
}
