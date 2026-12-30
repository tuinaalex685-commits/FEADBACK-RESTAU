"use client";

import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useEtat, useMaintenant } from "@/magasin/magasin";
import { cn } from "@/ui/cn";
import { IconAssiette, IconBulle, IconCroix, IconFleche, IconItineraire, IconLoupe, IconMenu, IconPhoto, IconProfil, IconTicket } from "@/ui/icons";
import { etatOuverture, initiales, lienItineraire, lienWhatsApp } from "./format";
import { RUBRIQUES, RUBRIQUES_SALLE, type Rubriques } from "./rubriques";

const RESSORT = { type: "spring", stiffness: 520, damping: 42, mass: 0.8 } as const;
const ICONES = [IconBulle, IconPhoto, IconAssiette, IconItineraire];
const prechargerPassage = () => void import("@/scenes/passage");

/** `salle` : la navigation d'un seul restaurant ; sinon celle de la plateforme. */
export function Nav({ salle }: { salle?: boolean }) {
  const rubriques = salle ? RUBRIQUES_SALLE : RUBRIQUES;
  const accueil = salle ? "/salle" : "/";
  const recherche = `${rubriques[2].href}?chercher`;
  const { restaurant, session } = useEtat();
  const chemin = usePathname();
  const router = useRouter();
  const reduit = !!useReducedMotion();
  const actif = rubriques.findIndex((r) => chemin.startsWith(r.href) || (r.href === "/restaurants" && chemin.startsWith("/r/")));

  // L'en-tête se range quand on descend et revient dès qu'on remonte.
  const { scrollY } = useScroll();
  const [cache, setCache] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => {
    const avant = scrollY.getPrevious() ?? 0;
    if (y < 160 || y < avant - 4) setCache(false);
    else if (y > avant + 6) setCache(true);
  });

  const [menu, setMenu] = useState(false);
  const boutonMenu = useRef<HTMLButtonElement>(null);
  const [vu, setVu] = useState(chemin);
  if (vu !== chemin) {
    setVu(chemin);
    setMenu(false);
    setCache(false);
  }

  useEffect(() => {
    const touche = (ev: KeyboardEvent) => {
      if (ev.key.toLowerCase() === "k" && (ev.metaKey || ev.ctrlKey)) {
        ev.preventDefault();
        router.push(recherche);
      }
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [router, recherche]);

  return (
    <>
      <a href="#contenu" className="sr-only z-[90] rounded-full bg-jaune px-5 py-3 font-bold focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Aller au contenu</a>
      <header data-cache={cache && !menu} className="fixed inset-x-0 top-0 z-50 px-3 pt-3 transition-transform duration-500 ease-sortie data-[cache=true]:-translate-y-[130%] focus-within:translate-y-0!">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 rounded-full bg-white pr-1.5 pl-1.5 text-nuit shadow-flottant lg:h-16 lg:pr-2 lg:pl-2">
          <Link href={accueil} className="flex min-w-0 items-center gap-2.5 rounded-full pr-3 no-underline">
            <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-jaune font-extrabold tracking-tight lg:size-12">{salle ? initiales(restaurant.nom) : "TP"}</span>
            <span className="truncate text-[1.02rem] leading-tight font-extrabold tracking-tight [font-variation-settings:'wdth'_84]">{salle ? restaurant.nom : "TablePulse"}</span>
          </Link>
          <NavBureau rubriques={rubriques} actif={actif} reduit={reduit} />
          <div className="flex shrink-0 items-center gap-1">
            <Link href={recherche} aria-label="Chercher un repas" className="grid size-11 place-items-center rounded-full transition-colors hover:bg-azur"><IconLoupe size={21} strokeWidth={2.1} /></Link>
            <Link href="/compte" aria-label={session.clientId ? "Mon compte" : "Se connecter"} aria-current={chemin.startsWith("/compte") ? "page" : undefined} className={cn("grid size-11 place-items-center rounded-full transition-colors hover:bg-azur", (session.clientId || chemin.startsWith("/compte")) && "bg-jaune hover:bg-jaune")}><IconProfil size={22} strokeWidth={2.1} /></Link>
            <Link href="/avis" className="hidden h-12 items-center rounded-full bg-bleu px-5 font-extrabold text-white no-underline transition-transform active:scale-95 lg:inline-flex">Donner mon avis</Link>
            <button ref={boutonMenu} type="button" onClick={() => setMenu(true)} aria-expanded={menu} aria-haspopup="dialog" aria-label="Ouvrir le menu" className="grid size-11 cursor-pointer place-items-center rounded-full bg-nuit text-white active:scale-95 lg:hidden"><IconMenu size={20} strokeWidth={2.1} /></button>
          </div>
        </div>
      </header>

      <Dock rubriques={rubriques} actif={actif} avis={chemin === "/avis"} />
      <AnimatePresence>{menu && <Menu rubriques={rubriques} salle={salle} actif={actif} reduit={reduit} onFermer={() => { setMenu(false); boutonMenu.current?.focus(); }} />}</AnimatePresence>
    </>
  );
}

/** Ordinateur : la pastille jaune glisse vers la page ouverte, une pastille claire suit la souris. */
function NavBureau({ rubriques, actif, reduit }: { rubriques: Rubriques; actif: number; reduit: boolean }) {
  const [survol, setSurvol] = useState<number | null>(null);
  const t = reduit ? { duration: 0 } : RESSORT;
  return (
    <nav aria-label="Rubriques" className="hidden lg:block" onPointerLeave={() => setSurvol(null)}>
      <ul className="flex items-center">
        {rubriques.map((r, i) => (
          <li key={r.href} className="relative">
            {survol === i && i !== actif && <motion.span layoutId="nav-survol" transition={t} className="absolute inset-0 rounded-full bg-azur" />}
            {i === actif && <motion.span layoutId="nav-actif" transition={t} className="absolute inset-0 rounded-full bg-jaune" />}
            <Link
              href={r.href}
              aria-current={i === actif ? "page" : undefined}
              onPointerEnter={() => { setSurvol(i); if (r.href.endsWith("/story")) prechargerPassage(); }}
              className="relative flex h-12 items-center rounded-full px-5 font-bold no-underline"
            >
              {r.libelle}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Téléphone : tout sous le pouce, l'action principale au centre. */
function Dock({ rubriques, actif, avis }: { rubriques: Rubriques; actif: number; avis: boolean }) {
  const lien = (i: number) => {
    const r = rubriques[i], Icone = ICONES[i];
    return (
      <li key={r.href} className="flex-1">
        <Link href={r.href} aria-current={i === actif ? "page" : undefined} onPointerDown={r.href.endsWith("/story") ? prechargerPassage : undefined} className="relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-full text-[0.78rem] font-bold text-white no-underline">
          {i === actif && <motion.span layoutId="dock-actif" transition={RESSORT} className="absolute inset-0 rounded-full bg-white/18" />}
          <Icone size={21} strokeWidth={2} className="relative" />
          <span className="relative">{r.court}</span>
        </Link>
      </li>
    );
  };
  return (
    <nav aria-label="Raccourcis" className="pointer-events-none fixed inset-x-3 bottom-0 z-40 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <ul className="pointer-events-auto mx-auto flex max-w-md items-center rounded-full bg-nuit p-1.5 shadow-flottant">
        {lien(0)}
        {lien(1)}
        <li className="px-1">
          <Link href="/avis" aria-label="Donner mon avis" aria-current={avis ? "page" : undefined} className="-mt-6 grid size-16 place-items-center rounded-full bg-jaune text-nuit shadow-flottant ring-4 ring-nuit transition-transform active:scale-90"><IconTicket size={27} strokeWidth={2} /></Link>
        </li>
        {lien(2)}
        {lien(3)}
      </ul>
    </nav>
  );
}

/** Menu du téléphone : s'ouvre en cercle depuis le bouton. <dialog> natif : focus gardé, Échap ferme. */
function Menu({ rubriques, salle, actif, reduit, onFermer }: { rubriques: Rubriques; salle?: boolean; actif: number; reduit: boolean; onFermer: () => void }) {
  const { restaurant } = useEtat();
  const ouverture = etatOuverture(restaurant.horaires, useMaintenant());
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const origine = "calc(100% - 2.6rem) 2.5rem";
  return (
    <motion.dialog
      ref={ref}
      aria-label="Menu"
      onCancel={(ev) => { ev.preventDefault(); onFermer(); }}
      initial={reduit ? { opacity: 0 } : { clipPath: `circle(0% at ${origine})` }}
      animate={reduit ? { opacity: 1 } : { clipPath: `circle(150% at ${origine})` }}
      exit={reduit ? { opacity: 0 } : { clipPath: `circle(0% at ${origine})` }}
      transition={{ duration: reduit ? 0.15 : 0.55, ease: [0.65, 0, 0.15, 1] }}
      className="fixed inset-0 m-0 flex h-dvh max-h-none w-full max-w-none flex-col overflow-y-auto bg-bleu p-0 text-white"
    >
      <div className="flex h-20 shrink-0 items-center justify-between px-5">
        <span className="font-extrabold">{salle ? ouverture.texte : "TablePulse"}</span>
        <button type="button" onClick={onFermer} aria-label="Fermer le menu" className="grid size-11 cursor-pointer place-items-center rounded-full bg-white text-nuit"><IconCroix size={20} strokeWidth={2.2} /></button>
      </div>
      <ul className="flex-1 px-5 pt-2">
        {rubriques.map((r, i) => (
          <motion.li key={r.href} initial={{ opacity: 0, y: reduit ? 0 : 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduit ? 0 : 0.18 + i * 0.05, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
            <Link href={r.href} onClick={onFermer} aria-current={i === actif ? "page" : undefined} className="flex items-center justify-between gap-4 py-3.5 no-underline">
              <span>
                <span className={cn("titre-pub block text-[2.7rem] leading-none", i === actif && "text-jaune")}>{r.libelle}</span>
                <span className="mt-1 block text-[1rem] font-medium">{r.phrase}</span>
              </span>
              <IconFleche size={26} className="shrink-0" />
            </Link>
          </motion.li>
        ))}
      </ul>
      <div className="grid gap-3 px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <Link href="/compte" onClick={onFermer} className="grid min-h-13 place-items-center rounded-full bg-nuit text-lg font-extrabold text-white no-underline">Mon compte et mes points</Link>
        <Link href="/avis" onClick={onFermer} className="grid min-h-14 place-items-center rounded-full bg-jaune text-lg font-extrabold text-nuit no-underline">Donner mon avis</Link>
        {salle && <div className="grid grid-cols-2 gap-3 text-center font-bold">
          <a href={lienWhatsApp(restaurant)} target="_blank" rel="noopener noreferrer" className="grid min-h-13 place-items-center rounded-full bg-white text-nuit no-underline">WhatsApp</a>
          <a href={lienItineraire(restaurant)} target="_blank" rel="noopener noreferrer" className="grid min-h-13 place-items-center rounded-full bg-white text-nuit no-underline">Itinéraire</a>
        </div>}
      </div>
    </motion.dialog>
  );
}
