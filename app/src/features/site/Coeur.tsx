"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { basculerCoeur, idVisiteur } from "@/magasin/actions";
import { useEtat } from "@/magasin/magasin";
import { cn } from "@/ui/cn";
import { IconCoeur } from "@/ui/icons";

/** « J'aime » ouvert à tous, avec ou sans compte. Sans effet sur les points ni sur le classement des clients. */
export function Coeur({ type, id, likes, libelle, vertical, clair, className }: { type: "avis" | "story"; id: string; likes: string[]; libelle: string; vertical?: boolean; clair?: boolean; className?: string }) {
  const e = useEtat();
  const aime = likes.includes(idVisiteur(e));
  const reduit = useReducedMotion();
  return (
    <button
      type="button"
      onClick={() => void basculerCoeur(type, id)}
      aria-pressed={aime}
      aria-label={`Aimer ${libelle}, ${likes.length} j’aime`}
      className={cn("inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform active:scale-90", vertical ? "flex-col gap-0.5" : "gap-1.5 px-2", clair ? "text-white" : "text-nuit", className)}
    >
      <span className="relative grid place-items-center">
        <AnimatePresence initial={false}>
          {aime && !reduit && (
            <motion.span key="gerbe" aria-hidden className="pointer-events-none absolute inset-0" initial="debut" animate="fin" exit={{ opacity: 0 }}>
              {Array.from({ length: 6 }, (_, i) => (
                <motion.span
                  key={i}
                  className="absolute top-1/2 left-1/2 size-1.5 rounded-full bg-coeur"
                  variants={{
                    debut: { x: "-50%", y: "-50%", scale: 0 },
                    fin: { x: `calc(-50% + ${Math.round(Math.cos((i / 6) * 6.283) * 17)}px)`, y: `calc(-50% + ${Math.round(Math.sin((i / 6) * 6.283) * 17)}px)`, scale: [0, 1, 0] },
                  }}
                  transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
                />
              ))}
            </motion.span>
          )}
        </AnimatePresence>
        <IconCoeur plein={aime} size={vertical ? 26 : 22} strokeWidth={2} className={cn("transition-transform duration-300 ease-sortie", aime && "scale-110", aime && (clair ? "text-[#ff5c72]" : "text-coeur"))} />
      </span>
      <span className="chiffres text-[0.85rem] font-medium">{likes.length}</span>
    </button>
  );
}
