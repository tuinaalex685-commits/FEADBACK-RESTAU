"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { popularitePlats } from "@/domain/indicateurs";
import type { Plat } from "@/domain/types";
import { useEtat, useMaintenant } from "@/magasin/magasin";
import { cn } from "@/ui/cn";
import { IconFleche } from "@/ui/icons";
import { bouton, cadre, Photo } from "./base";
import { Commentaire } from "./Commentaire";
import { etatOuverture, lienItineraire, lienWhatsApp, pluriel } from "./format";
import { commentaires, moments } from "./lecture";
import { PlatVedette } from "./PlatVedette";
import { proportions } from "@/demo/gens";

const grand = "titre-pub text-[clamp(2.9rem,12vw,7.5rem)] leading-[0.88]";

export function Accueil() {
  const e = useEtat();
  const { restaurant } = e;
  const pop = popularitePlats(e.avis, e.story);
  const aimes = pop.disponible ? pop.valeur.flatMap((v) => { const p = e.plats.find((x) => x.id === v.platId && x.photo); return p ? [{ plat: p, n: v.commentaires }] : []; }).slice(0, 5) : [];
  const avis = commentaires(e);
  const enTete = avis.slice(0, 40).sort((a, b) => b.avis.likes.length - a.avis.likes.length).filter((c, i, l) => !c.photos[0] || l.findIndex((x) => x.photos[0] === c.photos[0]) === i).slice(0, 3);
  const gens = moments(e);
  const ouverture = etatOuverture(restaurant.horaires, useMaintenant());
  return (
    <>
      <PlatVedette avant={`${restaurant.nom},`}>
        <p className="max-w-[26ch] text-xl leading-snug font-semibold">{restaurant.accroche}</p>
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5">
          <Link href="/commentaires" className={cn(bouton, "bg-jaune text-nuit")}>Lire les commentaires</Link>
          <Link href="/repas" className={cn(bouton, "bg-white text-nuit max-lg:hidden")}>Voir les repas</Link>
        </div>
      </PlatVedette>

      <section className={cn(cadre, "py-18 lg:py-28")}>
        <h2 className={grand}>Ce que la salle redemande</h2>
        {aimes.length > 0 && <LesPlusAimes plats={aimes} />}
      </section>

      <section className="bg-jaune py-18 lg:py-28">
        <div className={cn(cadre, "grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]")}>
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className={grand}>Ça parle à table</h2>
            <p className="mt-5 max-w-[34ch] text-xl leading-snug font-semibold">Impossible d’écrire ici sans avoir mangé : chaque avis part du QR d’un ticket servi en salle.</p>
            <Link href="/commentaires" className={cn(bouton, "mt-7 bg-nuit text-white")}>Lire les {pluriel(avis.length, "commentaire")}</Link>
          </div>
          <div className="grid gap-3">
            {enTete.map((c) => <div key={c.avis.id} className="rounded-[1.75rem] bg-white px-4 sm:px-6"><Commentaire c={c} signalable={false} /></div>)}
          </div>
        </div>
      </section>

      <section className="overflow-clip bg-nuit py-18 text-white lg:py-28">
        <div className={cn(cadre, "flex flex-wrap items-end justify-between gap-6")}>
          <h2 className={grand}>#StoryTime</h2>
          <Link href="/story" className={cn(bouton, "bg-white text-nuit")}>Entrer dans Story Time</Link>
        </div>
        <ul aria-label="Dernières photos des clients" className="mt-9 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] lg:scroll-px-[max(2rem,calc((100vw-68rem)/2))] lg:gap-4 lg:px-[max(2rem,calc((100vw-68rem)/2))]">
          {gens.slice(0, 9).map((m) => (
            <li key={m.story.id} className="snap-start">
              <Link href={`/story/${m.story.id}`} className="group block no-underline">
                <span className="relative block h-88 overflow-hidden rounded-[1.75rem] bg-bleu lg:h-115" style={{ aspectRatio: proportions(m.story.photos[0]) }}>
                  <Photo src={m.story.photos[0]} alt={`${m.nom} : ${m.story.legende}`} sizes="(min-width: 1024px) 690px, 530px" className="transition-transform duration-700 ease-sortie group-hover:scale-[1.04]" />
                </span>
                <span className="mt-3 block font-extrabold">{m.nom}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-orange py-18 text-nuit lg:py-28">
        <div className={cn(cadre, "grid items-end gap-8 lg:grid-cols-[1fr_auto]")}>
          <div>
            <h2 className={grand}>{ouverture.ouvert ? "On vous garde une table ?" : "À très vite à table"}</h2>
            <p className="mt-5 text-xl leading-snug font-semibold">{ouverture.texte}<br />{restaurant.adresse}</p>
          </div>
          <div className="flex flex-wrap gap-2.5 lg:flex-col">
            <a href={lienWhatsApp(restaurant)} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-nuit text-white")}>Écrire sur WhatsApp</a>
            <a href={lienItineraire(restaurant)} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-white text-nuit")}>Venir au restaurant</a>
          </div>
        </div>
      </section>
    </>
  );
}

/** Liste éditoriale : la grande photo suit le plat survolé ; sur téléphone, chaque plat garde sa photo. */
function LesPlusAimes({ plats }: { plats: { plat: Plat; n: number }[] }) {
  const [i, setI] = useState(0);
  const reduit = useReducedMotion();
  const vu = plats[Math.min(i, plats.length - 1)].plat;
  return (
    <div className="mt-10 grid gap-x-14 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <ol className="divide-y-2 divide-nuit border-y-2 border-nuit">
        {plats.map(({ plat, n }, k) => (
          <li key={plat.id}>
            <Link href={`/repas/${plat.slug}`} onPointerEnter={() => setI(k)} onFocus={() => setI(k)} className="group flex items-center gap-4 py-3.5 no-underline lg:py-5">
              <span className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-azur lg:hidden"><Photo src={plat.photo!} alt="" sizes="80px" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[1.45rem] leading-[1.05] font-extrabold tracking-tight transition-transform duration-300 ease-sortie [font-variation-settings:'wdth'_84] lg:text-[2.5rem] lg:group-hover:translate-x-3">{plat.nom}</span>
                <span className="mt-1 block text-taupe lg:transition-transform lg:duration-300 lg:ease-sortie lg:group-hover:translate-x-3">{pluriel(n, "commentaire")}</span>
              </span>
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-jaune transition-transform duration-300 ease-sortie group-hover:-rotate-45"><IconFleche size={22} strokeWidth={2.2} /></span>
            </Link>
          </li>
        ))}
      </ol>
      <div aria-hidden className="relative hidden overflow-hidden rounded-bloc bg-azur lg:block">
        <AnimatePresence initial={false}>
          <motion.div key={vu.id} className="absolute inset-0" initial={reduit ? { opacity: 0 } : { clipPath: "inset(100% 0 0 0)" }} animate={reduit ? { opacity: 1 } : { clipPath: "inset(0% 0 0 0)" }} exit={{ opacity: 1, transition: { duration: 0.5 } }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
            <Photo src={vu.photo!} alt="" sizes="420px" />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
