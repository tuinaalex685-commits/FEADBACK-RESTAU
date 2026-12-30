"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar, Photo } from "@/features/site/base";
import { cn } from "@/ui/cn";
import { IconLecture, IconPause } from "@/ui/icons";

export type PlatVitrine = { href: string; nom: string; prix: string; photo: string; chez: string; avis?: { nom: string; avatar: string | null; texte: string } };
const E = [0.16, 1, 0.3, 1] as const;

/** Un plat, puis son prix, puis ce qu'on en dit : la promesse du site jouée devant le visiteur, avec de vrais avis. */
export function Vitrine({ plats }: { plats: PlatVitrine[] }) {
  const [i, setI] = useState(0);
  const [marche, setMarche] = useState(true);
  const reduit = !!useReducedMotion();
  const p = plats[i];
  useEffect(() => {
    if (!marche || reduit || plats.length < 2) return;
    const t = setInterval(() => { if (!document.hidden) setI((n) => (n + 1) % plats.length); }, 5000);
    return () => clearInterval(t);
  }, [marche, reduit, plats.length]);
  const vient = (delay: number, de: object) => (reduit ? {} : { initial: { opacity: 0, ...de }, animate: { opacity: 1, x: 0, y: 0, scale: 1 }, exit: { opacity: 0, transition: { duration: 0.15 } }, transition: { duration: 0.55, delay, ease: E } });
  return (
    <div className="relative mx-auto grid w-full max-w-104 grid-cols-[minmax(0,1fr)_auto] gap-3 lg:max-w-116">
      <Link href={p.href} className="group relative block aspect-[5/4] overflow-hidden rounded-[18px] bg-nuit text-white no-underline lg:aspect-square lg:max-h-[24rem]">
        <AnimatePresence initial={false}>
          <motion.span key={p.href} className="absolute inset-0" initial={reduit ? false : { clipPath: "inset(100% 0% 0% 0%)" }} animate={{ clipPath: "inset(0% 0% 0% 0%)" }} exit={{ opacity: 0.99, transition: { duration: 0.8 } }} transition={{ duration: reduit ? 0 : 0.8, ease: [0.65, 0, 0.15, 1] }}>
            <Photo src={p.photo} alt="" sizes="(min-width: 1024px) 420px, 80vw" priority={i === 0} />
            <span className="absolute inset-0 bg-linear-to-t from-nuit/90 via-nuit/10 via-50% to-nuit/0" />
          </motion.span>
        </AnimatePresence>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={p.href} className="absolute inset-x-4 bottom-4 block lg:bottom-14">
            <motion.span {...vient(0.35, { y: 14 })} className="block text-[1.2rem] leading-tight font-semibold">{p.nom}</motion.span>
            <motion.span {...vient(0.42, { y: 14 })} className="block text-[0.95rem]">{p.chez}</motion.span>
          </motion.span>
        </AnimatePresence>
      </Link>
      <div className="flex flex-col justify-center gap-2.5">
        {plats.map((x, n) => <button key={x.href} type="button" onClick={() => { setI(n); setMarche(false); }} aria-label={`Montrer ${x.nom}`} aria-pressed={n === i} className="relative size-13 cursor-pointer overflow-hidden rounded-full border-3 border-white transition-[border-color,scale] duration-300 aria-pressed:scale-110 aria-pressed:border-nuit"><Photo src={x.photo} alt="" sizes="52px" /></button>)}
        {plats.length > 1 && <button type="button" onClick={() => setMarche(!marche)} aria-label={marche ? "Arrêter le défilement" : "Relancer le défilement"} className="mx-auto grid size-11 cursor-pointer motion-reduce:hidden place-items-center rounded-full"><span className="grid size-8 place-items-center rounded-full bg-nuit text-white">{marche ? <IconPause size={16} /> : <IconLecture size={16} />}</span></button>}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={p.href} {...vient(0.5, { x: -16 })} className="chiffres pointer-events-none absolute top-4 -left-2 rounded-r-full rounded-l-[4px] bg-orange py-2 pr-4 pl-3.5 font-semibold text-nuit lg:-left-5">{p.prix}</motion.span>
      </AnimatePresence>
      <div className="col-span-2 min-h-23 lg:-mt-12 lg:ml-[-1.25rem] lg:pr-24">
        <AnimatePresence mode="wait" initial={false}>
          {p.avis && <motion.figure key={p.href} {...vient(0.75, { y: 18, scale: 0.94 })} className="relative flex origin-top-left gap-3 rounded-[4px_18px_18px_18px] bg-white p-3.5 text-nuit shadow-ticket">
            <Avatar nom={p.avis.nom} src={p.avis.avatar} taille="size-10" />
            <span className="min-w-0"><figcaption className="text-[0.88rem] font-semibold">{p.avis.nom}</figcaption><blockquote className={cn("line-clamp-3 text-[0.98rem] leading-snug")}>{p.avis.texte}</blockquote></span>
          </motion.figure>}
        </AnimatePresence>
      </div>
    </div>
  );
}
