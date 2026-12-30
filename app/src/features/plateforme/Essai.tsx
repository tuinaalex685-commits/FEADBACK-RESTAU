"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { APPRECIATIONS } from "@/domain/appreciations";
import { action, bouton, cadre, Disque, Photo, VisiteVerifiee } from "@/features/site/base";
import { cn } from "@/ui/cn";
import { IconCoche } from "@/ui/icons";
import { Etapes, TitreEtape } from "./Etapes";

export type EssaiPlat = { nom: string; photo: string };
const NOMS = ["Le ticket", "Le scan", "Votre mot"];
const TEXTES = [
  ["Demandez votre ticket", "À la fin du repas, le serveur vous montre un QR sur son écran, ou vous l’imprime. Il connaît les plats que vous avez eus."],
  ["Visez le QR", "Ouvrez l’appareil photo de votre téléphone. La page s’ouvre toute seule, il n’y a rien à installer."],
  ["Dites un mot", "Choisissez un mot pour ce plat. C’est un essai : rien n’est publié."],
  ["Voilà, c’est tout", "En vrai, votre avis paraît sur la page du restaurant. Il peut vous répondre, il ne peut rien effacer."],
];
const FONDS = ["bg-jaune", "bg-orange", "bg-azur", "bg-bleu"];
const E = [0.16, 1, 0.3, 1] as const;

const Qr = ({ qr, className }: { qr: { d: string; size: number }; className?: string }) => <svg viewBox={`-1 -1 ${qr.size + 2} ${qr.size + 2}`} shapeRendering="crispEdges" aria-hidden className={cn("bg-white text-nuit", className)}><path d={qr.d} fill="currentColor" /></svg>;

/** Donner son avis, essayé pour de faux : la personne fait les trois gestes avant de les faire au restaurant. */
export function Essai({ plat, qr }: { plat: EssaiPlat; qr: { d: string; size: number } }) {
  const [n, setN] = useState(0);
  const [mot, setMot] = useState<string | null>(null);
  const reduit = !!useReducedMotion();
  const [bouge, setBouge] = useState(false);
  const aller = (x: number) => { setBouge(true); if (x < 2) setMot(null); setN(x); };
  const entre = reduit ? {} : { initial: { opacity: 0, x: 28 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -28, transition: { duration: 0.14 } }, transition: { duration: 0.38, ease: E } };
  return (
    <section aria-label="Essayer en trois gestes" className={cn(cadre, "grid items-center gap-x-14 gap-y-8 pt-24 pb-12 lg:min-h-[34rem] lg:grid-cols-2 lg:pt-28 lg:pb-16")}>
      <div className="min-w-0">
        <h1 className="titre-pub text-[clamp(2rem,8vw,3.25rem)] leading-[1.05]">Votre avis en trois gestes</h1>
        <p className="mt-3 max-w-[44ch] text-lg leading-snug">Seuls ceux qui ont mangé peuvent écrire. Essayez, ça prend moins de temps que l’addition.</p>
        <Etapes noms={NOMS} etape={n} onAller={aller} className="mt-6 max-w-lg" />
        <div className="mt-5 lg:min-h-50">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={n} {...entre}>
              <TitreEtape niveau="h2" suivre={bouge} className="text-[1.5rem]">{TEXTES[n][0]}</TitreEtape>
              <p className="mt-2 max-w-[44ch]">{TEXTES[n][1]}</p>
              {n === 2 && (
                <fieldset className="mt-4">
                  <legend className="sr-only">Un mot pour : {plat.nom}</legend>
                  <div className="flex flex-wrap gap-2">{APPRECIATIONS.map((a) => <button key={a.note} type="button" onClick={() => { setMot(a.mot); setTimeout(() => setN((x) => (x === 2 ? 3 : x)), reduit ? 0 : 650); }} aria-pressed={mot === a.mot} className="min-h-12 cursor-pointer rounded-full border-2 border-nuit px-4 font-medium transition-[background-color,scale] duration-200 hover:bg-jaune active:scale-94 aria-pressed:bg-jaune">{a.mot}</button>)}</div>
                </fieldset>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                {n < 2 && <button type="button" onClick={() => aller(n + 1)} className={cn(action, "bg-nuit text-white")}>{["J’ai mon ticket", "C’est scanné"][n]}<Disque /></button>}
                {n === 3 && <><Link href="/restaurants" className={cn(action, "bg-nuit text-white")}>Choisir un restaurant<Disque /></Link><button type="button" onClick={() => aller(0)} className={cn(bouton, "border-2 border-nuit")}>Refaire l’essai</button></>}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div aria-hidden className={cn("relative grid h-88 place-items-center overflow-hidden rounded-[22px] transition-colors duration-700 lg:h-[27rem]", FONDS[n])}>
        <AnimatePresence mode="wait" initial={false}>
          {n === 0 && (
            <motion.div key="ticket" exit={reduit ? {} : { y: -40, opacity: 0, transition: { duration: 0.2 } }} className="w-58 drop-shadow-[0_18px_22px_rgb(10_31_102/0.25)]">
              <div className="perfore animate-impression bg-white px-5 pt-8 pb-7">
                <p className="border-b border-dashed border-nuit/40 pb-2.5 font-semibold">Table 12</p>
                <p className="border-b border-dashed border-nuit/40 py-2.5 text-[0.95rem] leading-tight">1 {plat.nom}</p>
                <Qr qr={qr} className="mx-auto mt-4 size-30" />
                <p className="mt-2 text-center text-[0.85rem]">Scannez pour donner votre avis</p>
              </div>
            </motion.div>
          )}
          {n === 1 && (
            <motion.div key="scan" initial={reduit ? false : { y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={reduit ? {} : { scale: 1.12, opacity: 0, transition: { duration: 0.22 } }} transition={{ duration: 0.6, ease: E }} className="relative grid h-76 w-40 place-items-center overflow-hidden rounded-[26px] border-6 border-nuit bg-[#13286f] lg:h-88 lg:w-46">
              <span className="relative block p-3"><Qr qr={qr} className="size-26" />
                {["top-0 left-0 border-t-4 border-l-4", "top-0 right-0 border-t-4 border-r-4", "bottom-0 left-0 border-b-4 border-l-4", "right-0 bottom-0 border-r-4 border-b-4"].map((c) => <span key={c} className={cn("absolute size-6 border-jaune", c)} />)}
                {!reduit && <motion.span className="absolute inset-x-1 top-1 h-1 rounded-full bg-jaune" initial={{ y: 0 }} animate={{ y: [0, 116, 0, 116] }} transition={{ duration: 2.4, delay: 0.5, ease: "easeInOut" }} />}
              </span>
              <motion.span initial={reduit ? false : { y: 60 }} animate={{ y: 0 }} transition={{ delay: 2.1, duration: 0.5, ease: E }} className="absolute inset-x-2.5 bottom-3 rounded-full bg-white py-2 text-center text-[0.82rem] font-semibold">Ouvrir la page</motion.span>
            </motion.div>
          )}
          {n >= 2 && (
            <motion.div key="mot" initial={reduit ? false : { y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: E }} className="w-68 overflow-hidden rounded-[18px] bg-white shadow-ticket">
              <span className="relative block h-40 lg:h-50"><Photo src={plat.photo} alt="" sizes="280px" /></span>
              <span className="block p-4">
                <span className="block font-semibold">{plat.nom}</span>
                <span className="mt-2 flex min-h-10 items-center">
                  {mot ? <motion.span key={mot} initial={reduit ? false : { scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 24 }} className="inline-flex items-center gap-1.5 rounded-full bg-jaune px-4 py-1.5 font-semibold">{mot}{n === 3 && <IconCoche size={17} strokeWidth={2.8} />}</motion.span> : <span className="h-9 w-32 rounded-full border-2 border-dashed border-nuit/35" />}
                </span>
                {n === 3 && <motion.span initial={reduit ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="mt-2 block text-[0.9rem]"><VisiteVerifiee /></motion.span>}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
