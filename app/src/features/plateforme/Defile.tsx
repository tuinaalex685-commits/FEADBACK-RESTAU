"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Avatar, Photo } from "@/features/site/base";
import { cn } from "@/ui/cn";
import { IconBulle, IconCoeur, IconFleche, IconPartager } from "@/ui/icons";
import { useAime } from "./aimes";

/** Une page du défilement : la photo d'un client, ou un repas. */
export type Vue = {
  id: string; photo: string | null; alt: string; portrait?: boolean;
  auteur: { nom: string; photo: string | null; href?: string };
  quand?: ReactNode; titre: string; prix?: string; texte?: string;
  lien: { href: string; texte: string }; avis: string; partage: string;
};

const useAvantPeinture = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Défilement vertical, une photo par écran. C'est celui du navigateur : aucun calcul pendant le geste. */
export function Defile({ vues, depart = 0, etiquette, suite, className }: { vues: Vue[]; depart?: number; etiquette: string; suite?: ReactNode; className?: string }) {
  const piste = useRef<HTMLUListElement>(null);
  const reduit = useReducedMotion();
  useAvantPeinture(() => {
    const ul = piste.current!;
    if (depart) ul.scrollTop = depart * ul.clientHeight;
  }, [depart]);
  const aller = (sens: number) => {
    const ul = piste.current!;
    ul.scrollTo({ top: (Math.round(ul.scrollTop / ul.clientHeight) + sens) * ul.clientHeight, behavior: reduit ? "auto" : "smooth" });
  };
  const touche = (e: KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    aller(e.key === "ArrowDown" ? 1 : -1);
  };
  return (
    <div className={cn("relative bg-nuit text-white", className)}>
      <ul ref={piste} tabIndex={0} aria-label={etiquette} onKeyDown={touche} className="h-full snap-y snap-mandatory overflow-y-auto -outline-offset-4 [scrollbar-width:none]">
        {vues.map((v, i) => <Page key={v.id} v={v} premiere={i === depart} />)}
        {suite && <li className="grid h-full snap-start place-items-center px-6 text-center">{suite}</li>}
      </ul>
      {vues.length > 1 && (
        <div className="absolute top-1/2 right-10 hidden -translate-y-1/2 gap-3 lg:grid">
          {[-1, 1].map((s) => <button key={s} type="button" onClick={() => aller(s)} aria-label={s < 0 ? "Photo précédente" : "Photo suivante"} className="grid size-12 cursor-pointer place-items-center rounded-full bg-white/15 transition-colors hover:bg-jaune hover:text-nuit"><IconFleche size={20} strokeWidth={2} className={s < 0 ? "-rotate-90" : "rotate-90"} /></button>)}
        </div>
      )}
    </div>
  );
}

const FONDS = ["bg-orange text-nuit", "bg-bleu text-white", "bg-jaune text-nuit"];
const rond = "grid size-12 cursor-pointer place-items-center rounded-full bg-nuit/45 transition-[transform,background-color] duration-200 active:scale-88 lg:bg-white/15 lg:hover:bg-white/30";

function Page({ v, premiere }: { v: Vue; premiere: boolean }) {
  const [aime, aimer] = useAime(v.id);
  const [gerbe, setGerbe] = useState(0);
  const [copie, setCopie] = useState(false);
  const dernier = useRef(0);
  const reduit = useReducedMotion();
  // Deux touches rapprochées sur la photo : « j'aime », comme on en a l'habitude.
  const toucher = (t: number) => {
    if (t - dernier.current < 320) { aimer(true); setGerbe((n) => n + 1); dernier.current = 0; } else dernier.current = t;
  };
  const partager = async () => {
    const url = new URL(v.partage, location.origin).href;
    try {
      if (navigator.share) await navigator.share({ title: v.titre, url });
      else { await navigator.clipboard.writeText(url); setCopie(true); setTimeout(() => setCopie(false), 2000); }
    } catch { /* partage refermé par la personne */ }
  };
  const fond = FONDS[v.titre.length % 3];
  return (
    <li id={`v-${v.id}`} className="relative flex h-full snap-start snap-always items-end justify-center overflow-hidden lg:gap-5 lg:py-5">
      <div onClick={(e) => toucher(e.timeStamp)} className="relative isolate h-full w-full touch-manipulation overflow-hidden bg-nuit select-none lg:aspect-[3/4] lg:w-auto lg:rounded-[14px]">
        {v.photo ? (
          <>
            {!v.portrait && <span aria-hidden className="absolute -inset-10 -z-10 opacity-55 blur-2xl"><Photo src={v.photo} alt="" sizes="48px" /></span>}
            <span className={cn("absolute overflow-hidden", v.portrait ? "inset-0" : "inset-x-0 top-[46%] aspect-[4/5] max-h-full -translate-y-1/2")}><Photo src={v.photo} alt={v.alt} sizes="(min-width: 1024px) 480px, 100vw" priority={premiere} /></span>
            <span aria-hidden className="absolute inset-0 bg-linear-to-t from-nuit from-4% via-nuit/45 via-26% to-nuit/0 to-55%" />
          </>
        ) : <span aria-hidden className={cn("absolute inset-0 grid place-items-center px-8 pb-40 text-center text-[2.4rem] leading-tight font-medium tracking-tight", fond)}>{v.titre}</span>}
        {!v.photo && <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-nuit via-nuit/80 to-nuit/0" />}

        <div className="absolute inset-x-0 bottom-0 pr-20 pb-6 pl-4 lg:pr-5 lg:pl-5">
          <p className="font-semibold">{v.auteur.nom}{v.quand && <span className="font-normal opacity-85">, {v.quand}</span>}</p>
          <p className="mt-1 text-[1.15rem] leading-snug font-medium">{v.titre}</p>
          {v.prix && <p className="chiffres mt-1 text-[1.15rem] font-semibold text-jaune">{v.prix}</p>}
          {v.texte && <p className="mt-1 line-clamp-2 text-[0.95rem] leading-snug">{v.texte}</p>}
          <Link href={v.lien.href} onClick={(e) => e.stopPropagation()} className="mt-3 inline-flex min-h-11 max-w-full items-center gap-2 rounded-full bg-white py-1 pr-4 pl-4 text-[0.95rem] font-medium text-nuit no-underline transition-colors hover:bg-jaune"><span className="truncate">{v.lien.texte}</span><IconFleche size={16} strokeWidth={2} className="shrink-0" /></Link>
        </div>
        <AnimatePresence>{gerbe > 0 && !reduit && <motion.span key={gerbe} aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center text-[#ff5c72]" initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.15, 1, 1.3] }} transition={{ duration: 0.8, times: [0, 0.25, 0.6, 1] }}><IconCoeur plein size={130} /></motion.span>}</AnimatePresence>
      </div>

      <div className="absolute right-2.5 bottom-7 grid justify-items-center gap-3.5 text-[0.78rem] lg:static lg:pb-2">
        {v.auteur.href
          ? <Link href={v.auteur.href} aria-label={`Voir ${v.auteur.nom}`} className="rounded-full ring-2 ring-white"><Avatar nom={v.auteur.nom} src={v.auteur.photo} taille="size-12" /></Link>
          : <span className="rounded-full ring-2 ring-white"><Avatar nom={v.auteur.nom} src={v.auteur.photo} taille="size-12" /></span>}
        <button type="button" onClick={() => { aimer(!aime); if (!aime) setGerbe((n) => n + 1); }} aria-pressed={aime} aria-label={`J’aime : ${v.titre}`} className="grid cursor-pointer justify-items-center gap-1">
          <span className={rond}><IconCoeur plein size={27} className={cn("transition-[color,scale] duration-300 ease-sortie", aime ? "scale-110 text-[#ff5c72]" : "text-white")} /></span><span aria-hidden>{aime ? "Aimé" : "J’aime"}</span>
        </button>
        <Link href={v.avis} className="grid justify-items-center gap-1 no-underline"><span className={rond}><IconBulle size={24} /></span>Avis</Link>
        <button type="button" onClick={() => void partager()} className="grid cursor-pointer justify-items-center gap-1"><span className={rond}><IconPartager size={25} /></span><span role="status">{copie ? "Copié" : "Partager"}</span></button>
      </div>
    </li>
  );
}
