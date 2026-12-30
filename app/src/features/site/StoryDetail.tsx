"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { proportions } from "@/demo/gens";
import { useEtat, useMaintenant } from "@/magasin/magasin";
import { cn } from "@/ui/cn";
import { IconFleche } from "@/ui/icons";
import { Avatar, bouton, cadre, Photo, VisiteVerifiee } from "./base";
import { Coeur } from "./Coeur";
import { NomAuteur } from "./Commentaire";
import { ilYa } from "./format";
import { moments } from "./lecture";
import { Signaler } from "./Signaler";

export function StoryDetail({ id }: { id: string }) {
  const e = useEtat();
  const maintenant = useMaintenant();
  const reduit = useReducedMotion();
  const liste = moments(e);
  const i = liste.findIndex((m) => m.story.id === id);
  if (i < 0)
    return (
      <div className="grid min-h-svh place-content-center gap-6 bg-nuit px-5 text-center text-white">
        <h1 className="titre-pub text-5xl">Cette photo n’est plus en ligne</h1>
        <Link href="/salle/story" className={cn(bouton, "mx-auto bg-jaune text-nuit")}>Revenir à Story Time</Link>
      </div>
    );
  const m = liste[i];
  const avant = liste[(i - 1 + liste.length) % liste.length], apres = liste[(i + 1) % liste.length];
  return (
    <div className="min-h-svh bg-nuit text-white">
      <div className={cn(cadre, "grid gap-x-14 gap-y-8 pt-24 pb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:pt-32")}>
        <div className="grid gap-3">
          {m.story.photos.map((src, k) => (
            <span key={src} className="relative mx-auto block max-h-[74svh] w-full overflow-hidden rounded-bloc bg-bleu" style={{ aspectRatio: proportions(src) }}>
              <Photo src={src} alt={`Photo de ${m.nom} : ${m.story.legende}`} sizes="(min-width: 1024px) 540px, 92vw" priority={k === 0} />
            </span>
          ))}
        </div>
        <div>
          <h1 aria-label={m.story.legende} className="titre-pub text-[clamp(2.7rem,10.5vw,5.2rem)] leading-[0.94]">
            {m.story.legende.split(" ").map((mot, k) => (
              <span key={k} aria-hidden className="mr-[0.22em] -mb-[0.16em] inline-block overflow-clip pb-[0.16em] align-top">
                <motion.span className="inline-block" initial={reduit ? false : { y: "108%" }} animate={{ y: 0 }} transition={{ delay: 0.12 + k * 0.055, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>{mot}</motion.span>
              </span>
            ))}
          </h1>
          <div className="mt-8 flex items-center gap-3">
            <Avatar nom={m.nom} src={m.auteur?.avatar} taille="size-13" />
            <p className="flex-1 leading-snug">
              <NomAuteur auteur={m.auteur} nom={m.nom} className="text-lg font-extrabold" />
              <span className="flex flex-wrap gap-x-2.5 text-[0.92rem]"><VisiteVerifiee clair /> {ilYa(m.story.creeLe, maintenant)}</span>
            </p>
            <Coeur type="story" id={m.story.id} likes={m.story.likes} libelle={`la photo de ${m.nom}`} vertical clair />
          </div>
          {m.plat && <Link href={`/salle/repas/${m.plat.slug}`} className={cn(bouton, "mt-7 bg-jaune py-2 leading-tight text-nuit")}>À table ce jour-là : {m.plat.nom}</Link>}
          <div className="mt-8 flex items-center justify-between border-t border-white/25 pt-4">
            <Signaler type="story" id={m.story.id} clair />
            <div className="flex gap-2">
              <Link href={`/salle/story/${avant.story.id}`} replace aria-label="Photo précédente" className="grid size-13 place-items-center rounded-full bg-white text-nuit"><IconFleche size={22} className="rotate-180" /></Link>
              <Link href={`/salle/story/${apres.story.id}`} replace aria-label="Photo suivante" className="grid size-13 place-items-center rounded-full bg-white text-nuit"><IconFleche size={22} /></Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
