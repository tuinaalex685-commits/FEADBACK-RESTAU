"use client";

import { useRef, useState, type ReactNode } from "react";
import { niveau3D } from "@/scenes/capacite";
import type { ApiRecompense } from "@/scenes/recompense";
import { Scene3D } from "@/scenes/Scene3D";
import { cn } from "@/ui/cn";
import { bouton } from "./base";

const charger = () => import("@/scenes/recompense");

/** Le canari ne s'ouvre que lorsque des points ou un cadeau arrivent vraiment. */
export function Canari({ gain, phrase, children }: { gain: string; phrase: string; children: ReactNode }) {
  const api = useRef<ApiRecompense>(null);
  const [etat, setEtat] = useState<"ferme" | "voulu" | "ouvre" | "gagne" | "fini">("ferme");
  const lancer = (a: ApiRecompense) => {
    setEtat("ouvre");
    a.ouvrir({ gagne: () => setEtat("gagne"), fini: () => setEtat("fini") });
  };
  const gagne = etat === "gagne" || etat === "fini";
  return (
    <section className="relative isolate h-svh min-h-155 overflow-clip bg-bleu text-white">
      <Scene3D
        charger={charger}
        repli={{ large: "/3d/repli/cadeau-large.webp", haut: "/3d/repli/cadeau-haut.webp" }}
        onPrete={(a) => {
          api.current = a;
          if (a && etat === "voulu") lancer(a);
        }}
      />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between px-5 pt-24 pb-10 text-center lg:items-start lg:justify-center lg:gap-8 lg:px-14 lg:text-left">
        <div aria-live="polite" className="lg:max-w-[40vw]">
          <h1 key={gagne ? "gain" : "titre"} className={cn("titre-pub text-[14vw] leading-[0.88] transition-opacity duration-300 lg:text-[7.4vw]", gagne && "gagne", etat === "ouvre" && "opacity-0 lg:opacity-100")}>{gagne ? gain : "Il y a quelque chose pour vous"}</h1>
          {gagne && <p className="mx-auto mt-4 max-w-[30ch] text-xl font-semibold lg:mx-0">{phrase}</p>}
        </div>
        {etat === "fini" ? (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">{children}</div>
        ) : (
          <button type="button" disabled={etat !== "ferme"} onClick={() => (api.current ? lancer(api.current) : setEtat(niveau3D() === "aucun" ? "fini" : "voulu"))} className={cn(bouton, "pointer-events-auto bg-nuit text-white transition-opacity lg:bg-jaune lg:text-nuit", etat !== "ferme" && "opacity-0!")}>Ouvrir le canari</button>
        )}
      </div>
    </section>
  );
}
