"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/ui/cn";

/** Les onglets d'un profil. L'adresse (#avis, #plat-…) ouvre le bon ; tout le contenu reste dans la page, lisible par les moteurs. */
export function Onglets({ onglets }: { onglets: { id: string; nom: string; icone: ReactNode; contenu: ReactNode }[] }) {
  const [vu, setVu] = useState(onglets[0].id);
  const liste = useRef<HTMLDivElement>(null);
  const reduit = useReducedMotion();
  const ids = onglets.map((o) => o.id).join(" ");
  useEffect(() => {
    const suivre = () => {
      const cible = location.hash.slice(1), id = cible.startsWith("plat-") ? "menu" : cible;
      if (!ids.split(" ").includes(id)) return;
      setVu(id);
      requestAnimationFrame(() => document.getElementById(cible)?.scrollIntoView({ block: id === cible ? "start" : "center" }));
    };
    suivre();
    window.addEventListener("hashchange", suivre);
    return () => window.removeEventListener("hashchange", suivre);
  }, [ids]);
  const touche = (e: KeyboardEvent) => {
    const sens = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!sens) return;
    const n = (onglets.findIndex((o) => o.id === vu) + sens + onglets.length) % onglets.length;
    setVu(onglets[n].id);
    liste.current?.querySelectorAll<HTMLElement>("[role=tab]")[n].focus();
  };
  return (
    <>
      <div className="sticky top-0 z-30 border-b border-filet bg-white">
        <div ref={liste} role="tablist" aria-label="Rubriques du restaurant" onKeyDown={touche} className="mx-auto flex max-w-5xl lg:px-10">
          {onglets.map((o) => (
            <button key={o.id} type="button" role="tab" id={`o-${o.id}`} aria-controls={o.id} aria-selected={vu === o.id} tabIndex={vu === o.id ? 0 : -1} onClick={() => setVu(o.id)} className="relative flex h-14 flex-1 cursor-pointer items-center justify-center gap-2 text-[0.95rem] font-medium text-taupe -outline-offset-4 transition-colors aria-selected:text-nuit">
              {o.icone}<span>{o.nom}</span>
              {vu === o.id && <motion.span layoutId="onglet" aria-hidden transition={reduit ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 42 }} className="absolute inset-x-3 -bottom-px h-0.75 rounded-full bg-orange" />}
            </button>
          ))}
        </div>
      </div>
      {onglets.map((o) => <div key={o.id} id={o.id} role="tabpanel" aria-labelledby={`o-${o.id}`} hidden={vu !== o.id} className={cn("scroll-mt-14 outline-none", vu === o.id && "animate-page")}>{o.contenu}</div>)}
    </>
  );
}
