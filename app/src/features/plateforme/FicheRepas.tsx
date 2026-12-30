import Link from "next/link";
import { ViewTransition } from "react";
import type { AvisPublic, PlatMenu, Profil } from "@/donnees/lire";
import { action, bouton, cadre, Disque, Photo } from "@/features/site/base";
import { lienWhatsApp, prix } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { CarteAvis } from "./CarteAvis";

const grand = "titre-pub text-[clamp(2.2rem,8.5vw,4.2rem)] leading-[1.02]";

/** Un repas : son prix, où le manger, ce qu'en disent ceux qui l'ont mangé. */
export function FicheRepas({ r, p, voisins, categorie, avis, titreAvis, maintenant }: { r: Profil; p: PlatMenu; voisins: PlatMenu[]; categorie: string; avis: AvisPublic[]; titreAvis: string; maintenant: string }) {
  const chez = `/r/${r.slug}`;
  return (
    <>
      <header className={cn("bg-nuit text-white", p.photo && "lg:grid lg:min-h-svh lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]")}>
        {p.photo && (
          <ViewTransition name={`plat-${r.slug}-${p.slug}`} share="morph" default="none">
            <span className={cn("relative block h-[62svh] overflow-hidden bg-nuit lg:h-auto", !p.disponible && "grayscale")}><Photo src={p.photo} alt={`${p.nom}, ${r.nom}`} sizes="(min-width: 1024px) 60vw, 100vw" priority /></span>
          </ViewTransition>
        )}
        <ViewTransition enter="mots" default="none">
          <div className={cn("flex flex-col justify-end px-5 pb-14 lg:px-14 lg:pb-16", p.photo ? "pt-9 lg:pt-32" : cn(cadre, "pt-32 lg:pt-44"))}>
            <h1 className="titre-pub text-[clamp(2.3rem,9.5vw,4rem)] leading-[1.02] break-words">{p.nom}</h1>
            <p className="chiffres mt-5 text-[1.7rem] leading-none text-jaune lg:text-[2.1rem]">{prix(p.prix)}</p>
            {!p.disponible && <p className="mt-3 text-lg">Pas aujourd’hui</p>}
            {p.description && <p className="mt-6 max-w-[40ch] text-lg leading-relaxed">{p.description}</p>}
            {p.aime && p.aime.nombre > 0 && <p className="mt-3">Aimé par {p.aime.bons} {p.aime.nombre > 1 ? "clients" : "client"} sur {p.aime.nombre}</p>}
            <p className="mt-6"><Link href={chez} className="inline-flex min-h-11 items-center underline">{r.nom}</Link>, {r.quartier && `${r.quartier}, `}{r.ville}</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link href={`${chez}#menu`} className={cn(action, "bg-white text-nuit")}>Voir tout le menu<Disque /></Link>
              {r.whatsapp && <a href={lienWhatsApp({ whatsapp: r.whatsapp, nom: r.nom })} target="_blank" rel="noopener noreferrer" className={cn(bouton, "border border-white/70 text-white")}>Écrire sur WhatsApp</a>}
            </div>
            {p.photo && p.credit && <p className="mt-8 text-[0.85rem]">Photo : <a href={p.credit.source} target="_blank" rel="noopener noreferrer">{p.credit.auteur}</a>, {p.credit.licence}</p>}
          </div>
        </ViewTransition>
      </header>

      {avis.length > 0 && (
        <section aria-labelledby="t-avis" className="bg-jaune py-14 lg:py-20">
          <div className={cn(cadre, "grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]")}>
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 id="t-avis" className={grand}>{titreAvis}</h2>
              <p className="mt-5 max-w-[34ch] text-xl leading-snug font-normal">Écrits par des clients à qui ce repas a été servi en salle.</p>
              <Link href={`${chez}/avis`} className={cn(bouton, "mt-7 bg-nuit text-white")}>Tous les avis du restaurant</Link>
            </div>
            <ul className="divide-y divide-nuit/25 border-y border-nuit/25">{avis.map((a) => <li key={a.id}><CarteAvis a={a} maintenant={maintenant} /></li>)}</ul>
          </div>
        </section>
      )}

      {voisins.length > 0 && (
        <section aria-labelledby="t-voisins" className={cn(cadre, "py-14 lg:py-20")}>
          <h2 id="t-voisins" className={grand}>Au menu aussi</h2>
          <p className="mt-4 text-lg text-taupe">{categorie}, chez {r.nom}</p>
          <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-8">
            {voisins.map((v) => (
              <li key={v.id} className={cn(!v.photo && "border-t border-filet pt-4")}><Link href={`${chez}/${v.slug}`} className="group block no-underline">
                {v.photo && <ViewTransition name={`plat-${r.slug}-${v.slug}`} share="morph" default="none"><span className="relative mb-4 block aspect-[4/5] overflow-hidden rounded-bloc bg-azur"><Photo src={v.photo} alt="" sizes="(min-width: 1024px) 25vw, 50vw" className="transition-transform duration-1200 ease-sortie group-hover:scale-[1.04]" /></span></ViewTransition>}
                <span className="block text-[1.1rem] leading-tight font-medium">{v.nom}</span>
                <span className="chiffres mt-1.5 block">{v.disponible ? prix(v.prix) : "Pas aujourd’hui"}</span>
              </Link></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
