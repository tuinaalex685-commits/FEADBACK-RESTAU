"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { cn } from "@/ui/cn";
import { niveau3D, type Niveau } from "./capacite";
import type { SceneMontee } from "./moteur";

type Props<Api extends object> = {
  /** Import dynamique, défini hors du composant : three.js n'est téléchargé qu'à l'approche de la scène. */
  charger: () => Promise<{ monter: (hote: HTMLElement, niveau: Exclude<Niveau, "aucun">) => Promise<SceneMontee<Api>> }>;
  /** Reçoit la scène quand elle est prête, puis `null` quand elle s'arrête. */
  onPrete: (api: Api | null) => void;
  /** Image fixe montrée avant la scène, et à sa place sur les appareils modestes ou sans animation. */
  repli?: { large: string; haut: string };
  className?: string;
};

export function Scene3D<Api extends object>({ charger, onPrete, repli, className }: Props<Api>) {
  const hote = useRef<HTMLDivElement>(null);
  const [vivante, setVivante] = useState(false);
  const annoncer = useEffectEvent((api: Api | null) => {
    onPrete(api);
    setVivante(api !== null);
  });

  useEffect(() => {
    const el = hote.current;
    const niveau = niveau3D();
    if (!el || niveau === "aucun") return;
    let scene: SceneMontee<Api> | null = null;
    let tour = 0;
    const arreter = () => {
      tour++;
      if (!scene) return;
      scene.arreter();
      scene = null;
      annoncer(null);
    };
    const demarrer = async () => {
      const moi = ++tour;
      try {
        const lot = await charger();
        if (moi !== tour) return;
        const s = await lot.monter(el, niveau);
        if (moi !== tour) {
          s.arreter();
          return;
        }
        scene = s;
        annoncer(s);
      } catch (e) {
        // L'image fixe reste en place : la page n'a pas besoin de la scène pour fonctionner.
        console.warn("Scène 3D indisponible", e);
      }
    };
    // Montée une seule fois, à l'approche. Hors de l'écran elle se met en pause : la reconstruire à chaque passage ferait saccader le défilement.
    const io = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return;
      io.disconnect();
      void demarrer();
    }, { rootMargin: "60% 0px" });
    io.observe(el);
    return () => {
      io.disconnect();
      arreter();
    };
  }, [charger]);

  return (
    <div ref={hote} className={cn("absolute inset-0 touch-pan-y", className)} data-scene={vivante ? "vivante" : "fixe"}>
      {repli && (
        <picture className={cn("transition-opacity duration-300", vivante && "opacity-0")}>
          <source media="(max-aspect-ratio: 1/1)" srcSet={repli.haut} />
          <img src={repli.large} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" decoding="async" />
        </picture>
      )}
    </div>
  );
}
