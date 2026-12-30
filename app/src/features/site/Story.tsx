"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { proportions } from "@/demo/gens";
import { useEtat, useMaintenant, usePret } from "@/magasin/magasin";
import { niveau3D } from "@/scenes/capacite";
import type { ApiPassage } from "@/scenes/passage";
import { Scene3D } from "@/scenes/Scene3D";
import { cn } from "@/ui/cn";
import { bouton, cadre, Photo } from "./base";
import { Coeur } from "./Coeur";
import { ilYa, pluriel } from "./format";
import { moments } from "./lecture";

const charger = () => import("@/scenes/passage");
const PATIENCE_MS = 2500;
let dejaPasse = false;

export function Story() {
  const e = useEtat();
  const maintenant = useMaintenant();
  const liste = moments(e);
  return (
    <div className="bg-nuit text-white">
      <Entree phrase={`${pluriel(liste.length, "photo prise", "photos prises")} à nos tables, par ceux qui y étaient.`} />
      <div className={cn(cadre, "flex flex-wrap items-center justify-between gap-4 pt-10")}>
        <p className="max-w-[34ch] text-xl font-semibold">Vous y étiez aussi ? Ajoutez votre photo.</p>
        <Link href="/compte/photo" className={cn(bouton, "bg-jaune text-nuit")}>Publier une photo</Link>
      </div>
      <section aria-label="Photos des clients" className={cn(cadre, "pt-10 pb-20")}>
        <div className="gap-4 sm:columns-2 lg:columns-3 lg:gap-5">
          {liste.map((m, i) => (
            <article key={m.story.id} className="revele mb-8 break-inside-avoid">
              <Link href={`/salle/story/${m.story.id}`} className="group block no-underline">
                <span className="relative block overflow-hidden rounded-[1.75rem] bg-bleu" style={{ aspectRatio: Math.max(0.8, proportions(m.story.photos[0])) }}>
                  <Photo src={m.story.photos[0]} alt={`Photo de ${m.nom}`} sizes="(min-width: 1024px) 350px, (min-width: 640px) 48vw, 92vw" priority={i === 0} className="transition-transform duration-700 ease-sortie group-hover:scale-[1.04]" />
                </span>
                <span className="mt-3 block text-[1.3rem] leading-tight font-extrabold tracking-tight [font-variation-settings:'wdth'_86]">{m.story.legende}</span>
              </Link>
              <div className="mt-1 flex items-center justify-between gap-3">
                <p className="text-[0.95rem]"><strong>{m.nom}</strong> <span className="text-white/80">{ilYa(m.story.creeLe, maintenant)}</span></p>
                <Coeur type="story" id={m.story.id} likes={m.story.likes} libelle={`la photo de ${m.nom}`} clair />
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

/**
 * En venant d'une autre page, on plonge dans l'assiette pour arriver ici, une fois par visite.
 * Lien direct, appareil modeste ou réseau lent : la galerie s'ouvre tout de suite, sans attente.
 */
export function Entree({ phrase }: { phrase: string }) {
  const pret = usePret();
  // `pret` vaut false pendant l'hydratation d'un lien direct, true si l'on navigue dans le site.
  const [phase, setPhase] = useState<"attente" | "plongee" | "arrive" | "fixe">(() => (pret && !dejaPasse && niveau3D() !== "aucun" ? "attente" : "fixe"));
  const api = useRef<ApiPassage>(null);
  useEffect(() => {
    if (phase !== "attente") return;
    const t = setTimeout(() => setPhase("fixe"), PATIENCE_MS);
    return () => clearTimeout(t);
  }, [phase]);
  const auJaune = phase === "attente" || phase === "plongee";
  const monde = auJaune ? "commentaires" : "story";
  return (
    <header className={cn("relative isolate h-svh min-h-155 overflow-clip", auJaune ? "bg-jaune" : "bg-nuit")}>
      {phase === "fixe" ? (
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet="/3d/repli/story-haut.webp" />
          <img src="/3d/repli/story-large.webp" alt="" className="absolute inset-0 size-full object-cover" />
        </picture>
      ) : (
        <Scene3D
          charger={charger}
          repli={{ large: `/3d/repli/${monde}-large.webp`, haut: `/3d/repli/${monde}-haut.webp` }}
          onPrete={(a) => {
            api.current = a;
            if (!a) return;
            dejaPasse = true;
            setPhase("plongee");
            requestAnimationFrame(() => api.current?.aller("story", () => setPhase("arrive")));
          }}
        />
      )}
      <div className={cn("pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center", auJaune ? "opacity-0" : "transition-opacity duration-500")}>
        <h1 className="titre-pub text-[15.5vw] leading-[0.86] lg:text-[10vw]">#StoryTime</h1>
        <p className="mt-4 text-xl font-semibold">{phrase}</p>
      </div>
    </header>
  );
}
