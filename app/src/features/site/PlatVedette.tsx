"use client";

import { useRef, useState, type ReactNode } from "react";
import { Scene3D } from "@/scenes/Scene3D";
import type { ApiPlat } from "@/scenes/plat";

const charger = () => import("@/scenes/plat");

/** Le poulet braisé en 3D : premier écran de l'accueil et de sa propre fiche. */
export function PlatVedette({ avant, children }: { avant?: string; children: ReactNode }) {
  const api = useRef<ApiPlat>(null);
  const [prete, setPrete] = useState(false);
  return (
    <section aria-labelledby="vedette" className="relative isolate h-svh min-h-155 overflow-clip bg-bleu text-white">
      <h1 id="vedette" className="titre-pub absolute inset-x-0 top-[13svh] text-center text-[23vw] leading-[0.8] lg:top-[14svh] lg:text-[14vw]">
        {avant && <span className="sr-only">{avant} </span>}
        Poulet <br className="lg:hidden" />
        braisé
      </h1>
      <Scene3D charger={charger} onPrete={(a) => { api.current = a; setPrete(!!a); }} repli={{ large: "/3d/repli/plat-large.webp", haut: "/3d/repli/plat-haut.webp" }} className="cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 px-5 pb-31 text-center lg:flex-row lg:items-end lg:justify-between lg:px-14 lg:pb-12 lg:text-left">
        {children}
        {prete && <button type="button" onClick={() => api.current?.rejouer()} className="sr-only focus:not-sr-only">Revoir l’animation</button>}
      </div>
    </section>
  );
}
