import Link from "next/link";
import type { AvisPublic, PlatMenu, Profil } from "@/donnees/lire";
import { action, Avatar, bouton, cadre, Disque, grand, Photo, titrePage } from "@/features/site/base";
import { lienWhatsApp, prix } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { CarteAvis } from "./CarteAvis";
import { GrilleRepas } from "./GrilleRepas";

/** Un repas : son prix, où le manger, ce qu'en disent ceux qui l'ont mangé. */
export function FicheRepas({ r, p, voisins, categorie, avis, titreAvis, maintenant }: { r: Profil; p: PlatMenu; voisins: PlatMenu[]; categorie: string; avis: AvisPublic[]; titreAvis: string; maintenant: string }) {
  const chez = `/r/${r.slug}`;
  return (
    <>
      <header className="bg-orange text-nuit">
        <div className={cn(cadre, "grid items-center gap-x-14 gap-y-6 pt-20 pb-9 lg:pt-24 lg:pb-12", p.photo && "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]")}>
          {p.photo && <span className={cn("relative block aspect-[5/4] overflow-hidden rounded-[18px] bg-nuit max-lg:-mx-1 lg:aspect-square lg:max-h-[min(62svh,30rem)] lg:w-full", !p.disponible && "grayscale")}><Photo src={p.photo} alt={`${p.nom}, ${r.nom}`} sizes="(min-width: 1024px) 45vw, 100vw" priority /></span>}
          <div className="min-w-0">
            <h1 className={cn(titrePage, "break-words")}>{p.nom}</h1>
            <p className="chiffres mt-3 text-[1.6rem] leading-none font-semibold">{prix(p.prix)}</p>
            {!p.disponible && <p className="mt-2 text-lg">Pas aujourd’hui</p>}
            {p.description && <p className="mt-4 max-w-[44ch] text-[1.08rem] leading-relaxed">{p.description}</p>}
            {p.aime && p.aime.nombre > 0 && <p className="mt-2 font-medium">Aimé par {p.aime.bons} {p.aime.nombre > 1 ? "clients" : "client"} sur {p.aime.nombre}</p>}
            <p className="mt-4 flex items-center gap-3"><Avatar nom={r.nom} src={r.photo} taille="size-11" /><span><Link href={chez} className="inline-flex min-h-11 items-center font-medium underline">{r.nom}</Link>, {r.quartier && `${r.quartier}, `}{r.ville}</span></p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link href={`${chez}#menu`} className={cn(action, "bg-nuit text-white")}>Voir tout le menu<Disque /></Link>
              {r.whatsapp && <a href={lienWhatsApp({ whatsapp: r.whatsapp, nom: r.nom })} target="_blank" rel="noopener noreferrer" className={cn(bouton, "border-2 border-nuit")}>Écrire sur WhatsApp</a>}
            </div>
            {p.photo && p.credit && <p className="mt-5 text-[0.85rem]">Photo : <a href={p.credit.source} target="_blank" rel="noopener noreferrer">{p.credit.auteur}</a>, {p.credit.licence}</p>}
          </div>
        </div>
      </header>

      {avis.length > 0 && (
        <section aria-labelledby="t-avis" className="bg-jaune py-11 lg:py-14">
          <div className={cn(cadre, "grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]")}>
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 id="t-avis" className={grand}>{titreAvis}</h2>
              <p className="mt-3 max-w-[38ch]">Écrits par des clients à qui ce repas a été servi en salle.</p>
              <Link href={`${chez}/avis`} className={cn(bouton, "mt-5 bg-nuit text-white")}>Tous les avis du restaurant</Link>
            </div>
            <ul className="divide-y divide-filet rounded-[18px] bg-white px-4 lg:px-6">{avis.map((a) => <li key={a.id}><CarteAvis a={a} maintenant={maintenant} /></li>)}</ul>
          </div>
        </section>
      )}

      {voisins.length > 0 && (
        <section aria-labelledby="t-voisins" className={cn(cadre, "py-11 lg:py-14")}>
          <h2 id="t-voisins" className={grand}>Au menu aussi</h2>
          <p className="mt-2 text-taupe">{categorie}, chez {r.nom}</p>
          <GrilleRepas groupes={[{ repas: voisins.map((v) => ({ ...v, restaurant: { slug: r.slug, nom: r.nom, photo: r.photo } })) }]} className="mt-6 grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-5 lg:gap-2.5" />
        </section>
      )}
    </>
  );
}
