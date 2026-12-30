import Link from "next/link";
import type { AvisPublic, PlatMenu, Profil } from "@/donnees/lire";
import { bouton, cadre, Photo } from "@/features/site/base";
import { lienWhatsApp, prix } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { CarteAvis } from "./CarteAvis";

const grand = "titre-pub text-[clamp(2.5rem,9vw,5rem)] leading-[0.92]";

/** Un repas : son prix, où le manger, ce qu'en disent ceux qui l'ont mangé. */
export function FicheRepas({ r, p, voisins, categorie, avis, titreAvis, maintenant }: { r: Profil; p: PlatMenu; voisins: PlatMenu[]; categorie: string; avis: AvisPublic[]; titreAvis: string; maintenant: string }) {
  const chez = `/r/${r.slug}`;
  return (
    <>
      <header className="bg-orange text-nuit">
        <div className={cn(cadre, "grid items-center gap-x-14 gap-y-8 pt-24 pb-12 lg:pt-36 lg:pb-18", p.photo && "lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]")}>
          <div>
            <p className="text-lg font-bold"><Link href={chez} className="inline-flex min-h-11 items-center underline">{r.nom}</Link>, {r.quartier && `${r.quartier}, `}{r.ville}</p>
            <h1 className="titre-pub mt-3 text-[clamp(2.7rem,11vw,5.8rem)] leading-[0.88] break-words">{p.nom}</h1>
            <p className="chiffres mt-6 text-[clamp(2rem,7vw,3rem)] leading-none font-extrabold">{prix(p.prix)}</p>
            {!p.disponible && <p className="mt-3 text-lg font-extrabold">Pas aujourd’hui</p>}
            {p.description && <p className="mt-5 max-w-[40ch] text-xl leading-snug font-semibold">{p.description}</p>}
            {p.aime && p.aime.nombre > 0 && <p className="mt-3 text-lg font-semibold">Aimé par {p.aime.bons} {p.aime.nombre > 1 ? "clients" : "client"} sur {p.aime.nombre}</p>}
            <div className="mt-7 flex flex-wrap gap-2.5">
              <Link href={`${chez}#menu`} className={cn(bouton, "bg-nuit text-white")}>Voir tout le menu</Link>
              {r.whatsapp && <a href={lienWhatsApp({ whatsapp: r.whatsapp, nom: r.nom })} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-white text-nuit")}>Écrire sur WhatsApp</a>}
            </div>
          </div>
          {p.photo && <figure className="max-lg:order-first">
            <span className="relative block aspect-[4/3] overflow-hidden rounded-bloc bg-nuit"><Photo src={p.photo} alt={`${p.nom}, ${r.nom}`} sizes="(min-width: 1024px) 490px, 92vw" priority /></span>
            {p.credit && <figcaption className="mt-2 text-[0.85rem]">Photo : <a href={p.credit.source} target="_blank" rel="noopener noreferrer">{p.credit.auteur}</a>, {p.credit.licence}</figcaption>}
          </figure>}
        </div>
      </header>

      {avis.length > 0 && (
        <section aria-labelledby="t-avis" className="bg-jaune py-14 lg:py-20">
          <div className={cn(cadre, "grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]")}>
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 id="t-avis" className={grand}>{titreAvis}</h2>
              <p className="mt-5 max-w-[34ch] text-xl leading-snug font-semibold">Écrits par des clients à qui ce repas a été servi en salle.</p>
              <Link href={`${chez}/avis`} className={cn(bouton, "mt-7 bg-nuit text-white")}>Tous les avis du restaurant</Link>
            </div>
            <ul className="grid gap-3">{avis.map((a) => <li key={a.id} className="rounded-[1.75rem] bg-white px-4 sm:px-6"><CarteAvis a={a} maintenant={maintenant} /></li>)}</ul>
          </div>
        </section>
      )}

      {voisins.length > 0 && (
        <section aria-labelledby="t-voisins" className={cn(cadre, "py-14 lg:py-20")}>
          <h2 id="t-voisins" className={grand}>Au menu aussi</h2>
          <p className="mt-4 text-xl font-semibold">{categorie}, chez {r.nom}</p>
          <ul className="mt-8 divide-y divide-filet border-y border-filet">
            {voisins.map((v) => (
              <li key={v.id}><Link href={`${chez}/${v.slug}`} className="flex min-h-14 items-baseline justify-between gap-6 py-4 no-underline transition-colors hover:bg-azur">
                <span className="text-[1.3rem] leading-tight font-extrabold">{v.nom}</span>
                <span className="chiffres shrink-0 text-lg font-extrabold">{v.disponible ? prix(v.prix) : "Pas aujourd’hui"}</span>
              </Link></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
