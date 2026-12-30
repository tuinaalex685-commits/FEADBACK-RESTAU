"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { IconFleche } from "@/ui/icons";
import { Photo } from "./base";

export type LigneRepas = { href: string; nom: string; sous: string; photo: string };

/** Liste éditoriale : la grande photo suit le plat survolé ; sur téléphone, chaque plat garde sa photo. */
export function ListeRepas({ repas }: { repas: LigneRepas[] }) {
  const [i, setI] = useState(0);
  const reduit = useReducedMotion();
  const vu = repas[Math.min(i, repas.length - 1)];
  return (
    <div className="mt-10 grid gap-x-14 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <ol className="divide-y-2 divide-nuit border-y-2 border-nuit">
        {repas.map((r, k) => (
          <li key={r.href}>
            <Link href={r.href} onPointerEnter={() => setI(k)} onFocus={() => setI(k)} className="group flex items-center gap-4 py-3.5 no-underline lg:py-5">
              <span className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-azur lg:hidden"><Photo src={r.photo} alt="" sizes="80px" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[1.45rem] leading-[1.05] font-extrabold tracking-tight transition-transform duration-300 ease-sortie [font-variation-settings:'wdth'_84] lg:text-[2.5rem] lg:group-hover:translate-x-3">{r.nom}</span>
                <span className="mt-1 block text-taupe lg:transition-transform lg:duration-300 lg:ease-sortie lg:group-hover:translate-x-3">{r.sous}</span>
              </span>
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-jaune transition-transform duration-300 ease-sortie group-hover:-rotate-45"><IconFleche size={22} strokeWidth={2.2} /></span>
            </Link>
          </li>
        ))}
      </ol>
      <div aria-hidden className="relative hidden overflow-hidden rounded-bloc bg-azur lg:block">
        <AnimatePresence initial={false}>
          <motion.div key={vu.href} className="absolute inset-0" initial={reduit ? { opacity: 0 } : { clipPath: "inset(100% 0 0 0)" }} animate={reduit ? { opacity: 1 } : { clipPath: "inset(0% 0 0 0)" }} exit={{ opacity: 1, transition: { duration: 0.5 } }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
            <Photo src={vu.photo} alt="" sizes="420px" />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
