"use client";

import Link from "next/link";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { action, Disque, Photo } from "@/features/site/base";
import { prix } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { IconFleche } from "@/ui/icons";
import type { RestaurantCarte } from "./CarteRestaurant";

/** Premier écran : on passe de table en table du pouce. Le défilement est celui du navigateur, sans calcul. */
export function Tables({ restaurants }: { restaurants: RestaurantCarte[] }) {
  const piste = useRef<HTMLUListElement>(null);
  const [vue, setVue] = useState(0);
  useEffect(() => {
    const ul = piste.current!;
    const oeil = new IntersectionObserver((l) => l.forEach((e) => e.isIntersecting && setVue([...ul.children].indexOf(e.target))), { root: ul, threshold: 0.6 });
    [...ul.children].forEach((li) => oeil.observe(li));
    return () => oeil.disconnect();
  }, []);
  const aller = (i: number) => {
    const li = piste.current?.children[i] as HTMLElement | undefined;
    if (li) piste.current!.scrollTo({ left: li.offsetLeft, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <section aria-label="On va où ?" className="relative isolate h-svh min-h-150 bg-nuit text-white">
      <h1 className="titre-pub pointer-events-none absolute inset-x-0 top-22 z-10 mx-5 max-w-[19ch] text-[clamp(1.75rem,7.6vw,2.4rem)] leading-[1.08] lg:top-30 lg:mx-14 lg:text-[2.9rem]">Les tables du Burkina, racontées par ceux qui y ont mangé</h1>
      <ul ref={piste} tabIndex={0} aria-label="Restaurants" className="flex h-full snap-x snap-mandatory gap-0.5 overflow-x-auto overscroll-x-contain [scrollbar-width:none]">
        {restaurants.map((r, i) => (
          <li key={r.id} className={cn("relative h-full shrink-0 snap-start overflow-hidden", restaurants.length > 1 ? "w-[91%] lg:w-[80%]" : "w-full")}>
            <Link href={`/r/${r.slug}`} prefetch className="group absolute inset-0 block no-underline -outline-offset-8">
              <ViewTransition name={`resto-${r.slug}`} share="morph" default="none">
                <span className="absolute inset-0 overflow-hidden bg-nuit">{r.photo && <span className="glisse absolute inset-0"><Photo src={r.photo} alt="" sizes="100vw" priority={i === 0} /></span>}<span aria-hidden className="absolute inset-0 bg-linear-to-t from-nuit from-5% via-nuit/10 via-58% to-nuit/70" /></span>
              </ViewTransition>
              <span className="absolute inset-x-5 bottom-38 block lg:inset-x-14 lg:bottom-26">
                <span className="titre-pub block max-w-[12ch] text-[clamp(2.5rem,11.5vw,6rem)] leading-[1]">{r.nom}</span>
                <span className="mt-4 block text-[1.02rem] leading-relaxed">{r.quartier}, {r.ville}<br />{r.ouverture.texte}{r.prix && <>, à partir de {prix(r.prix.min)}</>}</span>
                <span className={cn(action, "mt-6 bg-white text-nuit")}>Voir la table<Disque /></span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {restaurants.length > 1 && (
        <div className="absolute inset-x-5 bottom-22 z-10 flex items-center gap-2 lg:inset-x-14 lg:bottom-8 lg:gap-4">
          {restaurants.map((r, i) => (
            <button key={r.id} type="button" onClick={() => aller(i)} aria-label={`Montrer ${r.nom}`} aria-current={i === vue} className="group flex h-11 max-w-60 flex-1 cursor-pointer items-center">
              <span className="block h-0.5 w-full overflow-hidden bg-white/35"><span className="block h-full origin-left scale-x-0 bg-jaune transition-transform duration-700 ease-sortie group-aria-current:scale-x-100" /></span>
            </button>
          ))}
          <span className="ml-auto hidden gap-2 lg:flex">
            {[-1, 1].map((s) => <button key={s} type="button" disabled={!restaurants[vue + s]} onClick={() => aller(vue + s)} aria-label={s < 0 ? "Table précédente" : "Table suivante"} className="grid size-13 cursor-pointer place-items-center rounded-full border border-white/60 transition-colors hover:bg-jaune hover:text-nuit disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-white"><IconFleche size={20} strokeWidth={1.8} className={s < 0 ? "rotate-180" : ""} /></button>)}
          </span>
        </div>
      )}
    </section>
  );
}
