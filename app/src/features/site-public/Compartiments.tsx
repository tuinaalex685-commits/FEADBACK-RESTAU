"use client";

import { motion } from "motion/react";
import { Children, useId, useState, type ReactNode } from "react";
import { cn } from "@/ui/cn";
import { IconLoupe } from "@/ui/icons";

/** Demande à l'en-tête d'ouvrir la recherche de plat (il possède la fenêtre de recherche). */
export const EVENEMENT_RECHERCHE = "tp:recherche";

export function BoutonRecherche({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(EVENEMENT_RECHERCHE))}
      className={cn(
        "flex min-h-14 w-full items-center gap-3 rounded-full bg-papier px-5 text-left text-taupe ring-1 ring-filet transition-shadow hover:ring-encre focus-visible:ring-encre",
        className,
      )}
    >
      <IconLoupe size={20} className="text-encre" />
      <span className="flex-1">Chercher un plat et lire ce qu&apos;on en dit</span>
    </button>
  );
}

/**
 * Montre les `pas` premiers éléments, puis « Voir plus » : la page reste légère sur un petit téléphone.
 * Le bouton est rendu HORS de la liste (une liste ne doit contenir que des éléments de liste).
 */
export function ListeDepliable({ children, pas = 10, libelle, element: Element = "div", className }: { children: ReactNode; pas?: number; libelle: string; element?: "div" | "ul"; className?: string }) {
  const tous = Children.toArray(children);
  const [n, setN] = useState(pas);
  const reste = tous.length - n;
  return (
    <>
      <Element className={className}>{tous.slice(0, n)}</Element>
      {reste > 0 && (
        <button
          type="button"
          onClick={() => setN((x) => x + pas)}
          className="mt-2 inline-flex min-h-11 items-center rounded-full px-1 text-[0.92rem] font-semibold underline decoration-resto decoration-2 underline-offset-4"
        >
          Voir {Math.min(pas, reste)} {libelle} de plus
        </button>
      )}
    </>
  );
}

/**
 * Les deux compartiments de l'accueil. Téléphone : onglets façon TikTok (un trait glisse sous l'onglet actif).
 * Bureau (lg) : les deux colonnes côte à côte, Story Time collée pendant la lecture des commentaires.
 */
export function Compartiments({
  commentaires,
  story,
  nbCommentaires,
  nbPhotos,
}: {
  commentaires: ReactNode;
  story: ReactNode;
  nbCommentaires: number;
  nbPhotos: number;
}) {
  const [onglet, setOnglet] = useState<"commentaires" | "story">("commentaires");
  const id = useId();
  const onglets = [
    { cle: "commentaires" as const, titre: "Commentaires", nombre: nbCommentaires },
    { cle: "story" as const, titre: "Story Time", nombre: nbPhotos },
  ];

  return (
    <div>
      <div role="tablist" aria-label="Ce que disent les clients" className="sticky top-[6.4rem] z-20 -mx-5 flex bg-farine/92 px-5 backdrop-blur-md sm:-mx-8 sm:px-8 lg:hidden">
        {onglets.map((o) => (
          <button
            key={o.cle}
            role="tab"
            id={`${id}-${o.cle}`}
            aria-selected={onglet === o.cle}
            aria-controls={`${id}-panneau-${o.cle}`}
            onClick={() => setOnglet(o.cle)}
            className={cn("relative flex min-h-12 flex-1 items-center justify-center gap-2 font-bold transition-colors", onglet === o.cle ? "text-encre" : "text-taupe")}
          >
            {o.titre}
            <span className="text-[0.82rem] font-semibold text-taupe chiffres">{o.nombre}</span>
            {onglet === o.cle && <motion.span layoutId={`${id}-trait`} className="absolute inset-x-6 bottom-0 h-[3px] rounded-full bg-encre" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
          </button>
        ))}
      </div>

      <div className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
        <section
          id={`${id}-panneau-commentaires`}
          role="tabpanel"
          aria-labelledby={`${id}-commentaires`}
          className={cn("min-w-0 lg:block", onglet === "commentaires" ? "block" : "hidden")}
        >
          <h2 className="hidden text-[1.6rem] font-extrabold tracking-tight [font-variation-settings:'wdth'_84] lg:flex lg:items-baseline lg:gap-3">
            Commentaires <span className="text-[1rem] font-semibold text-taupe chiffres">{nbCommentaires}</span>
          </h2>
          {commentaires}
        </section>
        <section id={`${id}-panneau-story`} role="tabpanel" aria-labelledby={`${id}-story`} className={cn("min-w-0 lg:block", onglet === "story" ? "block" : "hidden")}>
          <div className="lg:sticky lg:top-28">
            <h2 className="hidden text-[1.6rem] font-extrabold tracking-tight [font-variation-settings:'wdth'_84] lg:flex lg:items-baseline lg:gap-3">
              Story Time <span className="text-[1rem] font-semibold text-taupe chiffres">{nbPhotos}</span>
            </h2>
            {story}
          </div>
        </section>
      </div>
    </div>
  );
}
