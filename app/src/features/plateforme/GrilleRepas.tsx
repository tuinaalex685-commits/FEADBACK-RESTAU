"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { Enseigne } from "@/donnees/lire";
import { Photo } from "@/features/site/base";
import { prix } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { IconCroix } from "@/ui/icons";
import { Defile, type Vue } from "./Defile";
import { RepasVise } from "./RepasVise";

export type RepasTuile = { id: string; slug: string; nom: string; description: string; prix: number; photo: string | null; disponible: boolean; aime: { bons: number; nombre: number } | null; categorie?: string; restaurant: Pick<Enseigne, "slug" | "nom" | "photo"> };

const montant = (p: RepasTuile) => (p.disponible ? prix(p.prix) : "Pas aujourd’hui");
const enVue = (p: RepasTuile, chez: boolean): Vue => ({
  id: `plat-${p.id}`, photo: p.photo, alt: `${p.nom}, ${p.restaurant.nom}`,
  auteur: { nom: p.restaurant.nom, photo: p.restaurant.photo, href: `/r/${p.restaurant.slug}` },
  titre: p.nom, prix: montant(p), texte: [p.description, p.aime?.nombre ? `Aimé par ${p.aime.bons} clients sur ${p.aime.nombre}.` : ""].filter(Boolean).join(" "),
  lien: chez ? { href: `/r/${p.restaurant.slug}#plat-${p.slug}`, texte: "Voir le menu du restaurant" } : { href: `/r/${p.restaurant.slug}/${p.slug}`, texte: "Tout sur ce repas" },
  avis: `/r/${p.restaurant.slug}/${p.slug}`, partage: `/r/${p.restaurant.slug}/${p.slug}`,
});

/**
 * Les repas en grille serrée. Toucher une photo l'ouvre en plein écran, et on passe aux suivantes en glissant.
 * Sans JavaScript, ou avec un clic du milieu, chaque photo reste un lien vers la page du repas.
 */
export function GrilleRepas({ groupes, chez = false, className }: { groupes: { id?: string; nom?: string; repas: RepasTuile[] }[]; chez?: boolean; className?: string }) {
  const [ouvert, setOuvert] = useState<number | null>(null);
  const [choix, setChoix] = useState<string>();
  const vus = groupes.flatMap((g) => (choix === undefined || g.id === choix ? g.repas : []));
  const photos = vus.filter((p) => p.photo), ecrits = vus.filter((p) => !p.photo);
  const ouvrir = (e: MouseEvent, p: RepasTuile) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    // Une entrée d'historique : le bouton Retour du téléphone referme la photo, pas la page.
    window.history.pushState(null, "", "#voir");
    setOuvert(photos.indexOf(p));
  };
  useEffect(() => {
    const retour = () => setOuvert(null);
    window.addEventListener("popstate", retour);
    return () => window.removeEventListener("popstate", retour);
  }, []);
  return (
    <>
      {!chez && <RepasVise />}
      {groupes.length > 1 && (
        <div role="group" aria-label="Catégories" className="mb-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] lg:px-0">
          {[undefined, ...groupes].map((g) => <button key={g?.id ?? "tout"} type="button" aria-pressed={choix === g?.id} onClick={() => setChoix(g?.id)} className="min-h-11 shrink-0 cursor-pointer rounded-full bg-azur px-4 font-medium transition-colors aria-pressed:bg-nuit aria-pressed:text-white">{g?.nom ?? "Tout"}</button>)}
        </div>
      )}
      {photos.length > 0 && <ul className={cn("grid", className)}>
        {photos.map((p) => (
          <li key={p.id} id={chez ? undefined : `plat-${p.slug}`} className="group relative aspect-[3/4] scroll-mt-20 overflow-hidden rounded-[4px] bg-nuit text-white data-vise:ring-4 data-vise:ring-jaune data-vise:ring-inset">
            <Photo src={p.photo!} alt="" sizes="(min-width: 1024px) 250px, 50vw" className={cn("transition-transform duration-700 ease-sortie group-hover:scale-105", !p.disponible && "grayscale")} /><span aria-hidden className="absolute inset-0 bg-linear-to-t from-nuit/95 via-nuit/35 via-45% to-nuit/0 to-70%" />
            <div className="absolute inset-x-0 bottom-0 p-2.5 lg:p-3.5">
              <h3 className="text-[0.88rem] leading-tight font-medium tracking-normal text-pretty lg:text-[1rem]"><Link href={`/r/${p.restaurant.slug}/${p.slug}`} onClick={(e) => ouvrir(e, p)} className="no-underline -outline-offset-4 after:absolute after:inset-0">{p.nom}</Link></h3>
              {chez && <p className="mt-0.5 truncate text-[0.8rem]">{p.restaurant.nom}</p>}
              <p className={cn("chiffres mt-0.5 text-[0.88rem] font-semibold lg:text-[0.95rem]", p.disponible && "text-jaune")}>{montant(p)}</p>
            </div>
          </li>
        ))}
      </ul>}
      {/* Sans photo, un repas se lit comme sur une carte. Une case vide ferait croire à une image cassée. */}
      {ecrits.length > 0 && <ul className={cn("gap-x-12 px-4 lg:columns-2 lg:px-0", photos.length > 0 && "mt-5")}>
        {ecrits.map((p) => (
          <li key={p.id} id={chez ? undefined : `plat-${p.slug}`} className="break-inside-avoid scroll-mt-20 border-b border-nuit/20 data-vise:bg-jaune">
            <Link href={`/r/${p.restaurant.slug}/${p.slug}`} className="flex min-h-14 items-baseline justify-between gap-5 py-3 no-underline hover:underline">
              <span className="min-w-0"><h3 className="text-[1.05rem] leading-tight font-medium tracking-normal">{p.nom}</h3>{chez && <span className="block text-[0.92rem]">{p.restaurant.nom}</span>}</span>
              <span className="chiffres shrink-0 font-semibold">{montant(p)}</span>
            </Link>
          </li>
        ))}
      </ul>}
      {ouvert !== null && <PleinEcran vues={photos.map((p) => enVue(p, chez))} depart={ouvert} />}
    </>
  );
}

function PleinEcran({ vues, depart }: { vues: Vue[]; depart: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const fermer = () => window.history.back();
  return (
    <dialog ref={ref} aria-label="Repas en plein écran" onCancel={(e) => { e.preventDefault(); fermer(); }} className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none animate-page overflow-hidden bg-nuit p-0 text-white">
      <Defile vues={vues} depart={depart} etiquette="Repas" className="h-full" />
      <button type="button" onClick={fermer} aria-label="Fermer" className="absolute top-3 left-3 grid size-12 cursor-pointer place-items-center rounded-full bg-nuit/55 text-white lg:top-6 lg:left-8 lg:bg-white/15 lg:hover:bg-white/30"><IconCroix size={24} /></button>
    </dialog>
  );
}
