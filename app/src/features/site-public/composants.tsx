import Image from "next/image";
import Link from "next/link";
import { ViewTransition, type ReactNode } from "react";
import type { Avis, Critere, Plat } from "@/domain/types";
import type { NoteDePlat } from "@/domain/indicateurs";
import { cn } from "@/ui/cn";
import { IconAssiette, IconCoche, IconEtoile } from "@/ui/icons";
import { note, prix } from "./format";

/** Contenu d'une page : entre et sort avec la transition douce, l'en-tête ne bouge pas. */
export function ContenuPage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <ViewTransition enter="page-entree" exit="page-sortie" default="none">
      <main id="contenu" className={className}>
        {children}
      </main>
    </ViewTransition>
  );
}

/** La photo d'un plat porte le même nom de transition partout : elle se transforme d'une page à l'autre. */
export function PhotoPlat({ plat, sizes, className, priority }: { plat: Plat; sizes: string; className?: string; priority?: boolean }) {
  return (
    <ViewTransition name={`plat-${plat.restaurantId}-${plat.slug}`} share="morph" default="none">
      <div className={cn("relative overflow-hidden bg-filet/50", className)}>
        {plat.photo ? (
          <Image src={plat.photo} alt={plat.nom} fill sizes={sizes} quality={70} priority={priority} className="object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center text-taupe">
            <IconAssiette size={32} />
            <span className="sr-only">Pas encore de photo pour {plat.nom}</span>
          </div>
        )}
      </div>
    </ViewTransition>
  );
}

/** Note issue des seuls avis vérifiés. Sans note, on le dit plutôt que d'afficher zéro (D-10). */
export function NoteVerifiee({ n, className, clair }: { n: NoteDePlat | undefined; className?: string; clair?: boolean }) {
  if (!n) return <span className={cn("text-[0.85rem]", clair ? "text-papier/70" : "text-taupe", className)}>Pas encore noté</span>;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[0.9rem]", className)}>
      <IconEtoile plein size={16} className="text-resto" />
      <span className="font-semibold chiffres">{note(n.moyenne)}</span>
      <span className={clair ? "text-papier/70" : "text-taupe"}>
        ({n.nombre} avis vérifié{n.nombre > 1 ? "s" : ""})
      </span>
    </span>
  );
}

export function BadgeVisiteVerifiee({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-feuille-pale px-2.5 py-1 text-[0.78rem] font-semibold text-feuille", className)}>
      <IconCoche size={14} />
      Visite vérifiée
    </span>
  );
}

export const LIBELLES_CRITERES: Record<Critere, string> = {
  gout: "Goût",
  presentation: "Présentation",
  quantite: "Quantité",
  temperature: "Température",
  fraicheur: "Fraîcheur",
  rapportQualitePrix: "Rapport qualité-prix",
};

function Etoiles({ n, label }: { n: number; label: string }) {
  return (
    <span role="img" aria-label={label} className="inline-flex gap-0.5 text-resto">
      {[1, 2, 3, 4, 5].map((i) => (
        <IconEtoile key={i} plein={i <= n} size={15} className={i <= n ? "" : "text-filet"} />
      ))}
    </span>
  );
}

/** Un avis public. Les notes restent séparées (D-04) : plats, service et accueil ne sont jamais fusionnés. */
export function CarteAvis({ avis, auteur, quand, plats, slug }: { avis: Avis; auteur: string; quand: string; plats: Plat[]; slug: string }) {
  const notesDePlats = avis.notesPlats.map((n) => ({ n, plat: plats.find((p) => p.id === n.platId) })).filter((x) => x.plat);
  return (
    <article className="flex flex-col gap-4 border-t border-encre/15 pt-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold">
          {auteur}
          <span className="ml-2 font-normal text-taupe">{quand}</span>
        </p>
        <BadgeVisiteVerifiee />
      </header>
      {avis.commentaire && <p className="max-w-[62ch] text-[1.05rem] leading-relaxed">« {avis.commentaire} »</p>}
      {notesDePlats.length > 0 && (
        <ul className="flex flex-col gap-2">
          {notesDePlats.map(({ n, plat }) => (
            <li key={n.platId} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.95rem]">
              <Link href={`/r/${slug}/menu/${plat!.slug}`} className="font-medium underline decoration-filet underline-offset-4 hover:decoration-resto">
                {plat!.nom}
              </Link>
              {n.note !== null ? <Etoiles n={n.note} label={`${n.note} sur 5`} /> : <span className="text-taupe">commentaire sans note</span>}
              {n.commentaire && <span className="w-full text-taupe">{n.commentaire}</span>}
            </li>
          ))}
        </ul>
      )}
      {(avis.noteService !== null || avis.noteAccueil !== null) && (
        <p className="flex flex-wrap gap-x-5 gap-y-1 text-[0.9rem] text-taupe">
          {avis.noteService !== null && <span>Service {avis.noteService}/5</span>}
          {avis.noteAccueil !== null && <span>Accueil {avis.noteAccueil}/5</span>}
          {avis.recommande === true && <span className="text-feuille">Recommande la maison</span>}
        </p>
      )}
    </article>
  );
}

export function CartePlat({ slug, plat, n, categorie }: { slug: string; plat: Plat; n: NoteDePlat | undefined; categorie?: string }) {
  return (
    <Link href={`/r/${slug}/menu/${plat.slug}`} className="group block rounded-[24px] focus-visible:outline-offset-4">
      <PhotoPlat plat={plat} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw" className="aspect-[4/3] rounded-[24px]" />
      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          {categorie && <p className="text-[0.85rem] text-taupe">{categorie}</p>}
          <h3 className="text-[1.45rem] decoration-resto decoration-2 underline-offset-4 group-hover:underline">{plat.nom}</h3>
        </div>
        <p className="shrink-0 pt-1 font-data text-[0.9rem] chiffres">{prix(plat.prix)}</p>
      </div>
      <NoteVerifiee n={n} className="mt-2" />
    </Link>
  );
}
