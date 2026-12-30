"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/ui/cn";
import { IconCoche } from "@/ui/icons";

/** Le fil d'un parcours guidé : une pastille par étape, reliées par un trait qui se remplit. On revient en touchant une étape. */
export function Etapes({ noms, etape, atteinte = etape, onAller, className }: { noms: string[]; etape: number; atteinte?: number; onAller: (n: number) => void; className?: string }) {
  const reduit = useReducedMotion();
  return (
    <ol aria-label="Étapes" className={cn("flex items-center gap-2.5", className)}>
      {noms.map((nom, i) => (
        <li key={nom} aria-current={i === etape ? "step" : undefined} className="flex items-center gap-2.5 not-last:flex-1">
          <button type="button" disabled={i > atteinte} onClick={() => onAller(i)} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full text-[0.95rem] font-medium disabled:cursor-default">
            <span className={cn("chiffres grid size-8 shrink-0 place-items-center rounded-full border-2 border-nuit text-[0.88rem] font-semibold transition-colors duration-300", i <= etape ? "bg-nuit text-white" : "text-nuit")}>{i < etape ? <IconCoche size={16} strokeWidth={2.8} /> : i + 1}</span>
            <span className={cn("whitespace-nowrap", i !== etape && "max-sm:sr-only")}>{nom}</span>
          </button>
          {i < noms.length - 1 && <span aria-hidden className="relative h-0.5 min-w-3 flex-1 overflow-hidden rounded-full bg-nuit/20"><motion.span className="absolute inset-0 origin-left bg-nuit" initial={false} animate={{ scaleX: i < etape ? 1 : 0 }} transition={{ duration: reduit ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }} /></span>}
        </li>
      ))}
    </ol>
  );
}

/** Titre d'une étape. S'il arrive après un geste (`suivre`), il prend le focus : au clavier et au lecteur d'écran, on continue depuis là. */
export function TitreEtape({ suivre, niveau: H, className, children }: { suivre: boolean; niveau: "h2" | "h3"; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const alArrivee = useRef(suivre);
  useEffect(() => { if (alArrivee.current) ref.current?.focus({ preventScroll: true }); }, []);
  return <H ref={ref} tabIndex={-1} className={cn("outline-none", className)}>{children}</H>;
}
