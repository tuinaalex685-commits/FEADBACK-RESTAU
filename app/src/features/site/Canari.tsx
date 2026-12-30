"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/ui/cn";
import { action, Disque } from "./base";

/** Le canari ne s'ouvre que lorsque des points ou un cadeau arrivent vraiment. */
export function Canari({ gain, phrase, children }: { gain: string; phrase: string; children: ReactNode }) {
  const [ouvert, setOuvert] = useState(false);
  const titre = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (ouvert) titre.current?.focus({ preventScroll: true }); }, [ouvert]);
  return (
    <section className={cn("relative isolate flex h-svh min-h-155 flex-col items-center justify-center gap-9 overflow-clip px-5 text-center", ouvert ? "bg-jaune text-nuit" : "bg-nuit text-white")}>
      {/* Le jaune part du bouton et remplit l'écran, comme sur tous les boutons du site. */}
      <span aria-hidden className={cn("absolute top-1/2 left-1/2 -z-10 size-[150vmax] -translate-1/2 rounded-full bg-jaune transition-transform duration-900 ease-sortie", ouvert ? "scale-100" : "scale-0")} />
      <h1 ref={titre} tabIndex={-1} key={ouvert ? "gain" : "titre"} className={cn("titre-pub max-w-[14ch] text-[clamp(2rem,8vw,3.25rem)] leading-[1.05] outline-none", ouvert && "gagne")}>{ouvert ? gain : "Il y a quelque chose pour vous"}</h1>
      {ouvert ? <><p className="max-w-[30ch] text-xl">{phrase}</p><div className="flex flex-wrap items-center justify-center gap-3">{children}</div></>
        : <button type="button" onClick={() => setOuvert(true)} className={cn(action, "bg-white text-nuit")}>Ouvrir le canari<Disque /></button>}
    </section>
  );
}
