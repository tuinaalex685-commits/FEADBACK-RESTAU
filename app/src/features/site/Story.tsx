"use client";

import Link from "next/link";
import { proportions } from "@/demo/gens";
import { useEtat, useMaintenant } from "@/magasin/magasin";
import { cn } from "@/ui/cn";
import { bouton, cadre, Photo, Titre } from "./base";
import { Coeur } from "./Coeur";
import { ilYa, pluriel } from "./format";
import { moments } from "./lecture";

export function Story() {
  const e = useEtat();
  const maintenant = useMaintenant();
  const liste = moments(e);
  return (
    <div className="bg-nuit text-white">
      <Titre photo="/demo/gens/6210508.jpg" phrase={`${pluriel(liste.length, "photo prise", "photos prises")} à nos tables, par ceux qui y étaient.`}>#StoryTime</Titre>
      <div className={cn(cadre, "flex flex-wrap items-center justify-between gap-4 pt-10")}>
        <p className="max-w-[34ch] text-xl font-normal">Vous y étiez aussi ? Ajoutez votre photo.</p>
        <Link href="/compte/photo" className={cn(bouton, "bg-jaune text-nuit")}>Publier une photo</Link>
      </div>
      <section aria-label="Photos des clients" className={cn(cadre, "pt-10 pb-20")}>
        <div className="gap-4 sm:columns-2 lg:columns-3 lg:gap-5">
          {liste.map((m, i) => (
            <article key={m.story.id} className="revele mb-8 break-inside-avoid">
              <Link href={`/salle/story/${m.story.id}`} className="group block no-underline">
                <span className="relative block overflow-hidden rounded-bloc bg-bleu" style={{ aspectRatio: Math.max(0.8, proportions(m.story.photos[0])) }}>
                  <Photo src={m.story.photos[0]} alt={`Photo de ${m.nom}`} sizes="(min-width: 1024px) 350px, (min-width: 640px) 48vw, 92vw" priority={i === 0} className="transition-transform duration-700 ease-sortie group-hover:scale-[1.04]" />
                </span>
                <span className="mt-3 block text-[1.3rem] leading-tight font-semibold tracking-tight [font-variation-settings:'wdth'_108]">{m.story.legende}</span>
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
