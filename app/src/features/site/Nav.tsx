"use client";

import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useEtat, useMaintenant } from "@/magasin/magasin";
import { cn } from "@/ui/cn";
import { IconAssiette, IconBulle, IconCroix, IconItineraire, IconLoupe, IconMenu, IconPhoto, IconProfil, IconTicket } from "@/ui/icons";
import { bouton } from "./base";
import { Progression } from "./Progression";
import { etatOuverture, lienItineraire, lienWhatsApp } from "./format";
import { RUBRIQUES, RUBRIQUES_SALLE, type Rubriques } from "./rubriques";

const RESSORT = { type: "spring", stiffness: 520, damping: 42, mass: 0.8 } as const;
const ICONES = [IconBulle, IconPhoto, IconAssiette, IconItineraire];
const COULEURS = ["bg-jaune text-nuit", "bg-nuit text-white", "bg-orange text-nuit", "bg-bleu text-white"];
const icone = (i: number) => { const Icone = ICONES[i]; return <Icone size={30} strokeWidth={1.6} className="shrink-0" />; };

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

  // Blanc partout ; sur les photos plein écran de Story Time, il se fond dans le bleu nuit.
  const sombre = chemin.startsWith("/story");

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
      <Progression />
      <a href="#contenu" className="sr-only z-[90] rounded-full bg-jaune px-5 py-3 font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Aller au contenu</a>
      <header data-cache={cache && !menu} style={{ viewTransitionName: "en-tete" }} className={cn("fixed inset-x-0 top-0 z-50 transition-[transform,background-color,color] duration-500 ease-sortie data-[cache=true]:-translate-y-full focus-within:translate-y-0!", sombre ? "bg-nuit text-white" : "bg-white text-nuit")}>
        <div className="mx-auto flex h-16 max-w-[96rem] items-center justify-between gap-4 pr-2.5 pl-5 lg:px-10">
          <Link href={accueil} className="flex min-h-11 min-w-0 items-center gap-2.5 no-underline">
            <span aria-hidden className="size-3.5 shrink-0 rounded-full bg-orange" />
            <span className="truncate text-[1.15rem] font-medium tracking-tight [font-variation-settings:'wdth'_116]">{salle ? restaurant.nom : "TablePulse"}</span>
          </Link>
          <NavBureau rubriques={rubriques} actif={actif} reduit={reduit} />
          <div className="flex shrink-0 items-center lg:gap-1.5">
            <Link href={recherche} aria-label="Chercher un repas" className="grid size-11 place-items-center rounded-full transition-colors hover:bg-current/10"><IconLoupe size={21} strokeWidth={1.7} /></Link>
            <Link href="/compte" aria-label={session.clientId ? "Mon compte" : "Se connecter"} aria-current={chemin.startsWith("/compte") ? "page" : undefined} className={cn("grid size-11 place-items-center rounded-full transition-colors hover:bg-current/10", (session.clientId || chemin.startsWith("/compte")) && (sombre ? "text-jaune" : "text-bleu"))}><IconProfil size={22} strokeWidth={1.7} /></Link>
            <Link href="/avis" className={cn(bouton, "ml-3 min-h-11 bg-jaune px-5 text-nuit transition-colors hover:bg-orange max-lg:hidden")}>Donner mon avis</Link>
            <button ref={boutonMenu} type="button" onClick={() => setMenu(true)} aria-expanded={menu} aria-haspopup="dialog" aria-label="Ouvrir le menu" className="grid size-11 cursor-pointer place-items-center rounded-full lg:hidden"><IconMenu size={24} strokeWidth={1.7} /></button>
          </div>
        </div>
      </header>

      <Dock rubriques={rubriques} actif={actif} avis={chemin === "/avis"} />
      <AnimatePresence>{menu && <Menu rubriques={rubriques} salle={salle} actif={actif} reduit={reduit} onFermer={() => { setMenu(false); boutonMenu.current?.focus(); }} />}</AnimatePresence>
    </>
  );
}

/** Ordinateur : un seul trait jaune, qui glisse vers la rubrique regardée puis revient. */
function NavBureau({ rubriques, actif, reduit }: { rubriques: Rubriques; actif: number; reduit: boolean }) {
  const [survol, setSurvol] = useState<number | null>(null);
  const cible = survol ?? actif;
  return (
    <nav aria-label="Rubriques" className="hidden lg:block" onPointerLeave={() => setSurvol(null)}>
      <ul className="flex items-center gap-9">
        {rubriques.map((r, i) => (
          <li key={r.href} className="relative">
            <Link href={r.href} aria-current={i === actif ? "page" : undefined} onPointerEnter={() => setSurvol(i)} className="flex h-12 items-center no-underline">{r.libelle}</Link>
            {i === cible && <motion.span layoutId="nav-trait" transition={reduit ? { duration: 0 } : RESSORT} className="absolute inset-x-0 bottom-1.5 h-0.75 rounded-full bg-orange" />}
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Téléphone : une barre posée au bord de l'écran, l'avis au centre comme une assiette jaune. */
function Dock({ rubriques, actif, avis }: { rubriques: Rubriques; actif: number; avis: boolean }) {
  const lien = (i: number) => {
    const r = rubriques[i], Icone = ICONES[i];
    return (
      <li key={r.href} className="flex-1">
        <Link href={r.href} aria-current={i === actif ? "page" : undefined} className="relative flex h-16 flex-col items-center justify-center gap-1 text-[0.78rem] text-taupe no-underline aria-[current]:font-medium aria-[current]:text-nuit transition-transform duration-200 active:scale-92">
          {i === actif && <motion.span layoutId="dock-trait" transition={RESSORT} className="absolute inset-x-4 top-0 h-0.75 rounded-full bg-orange" />}
          <Icone size={21} strokeWidth={1.7} />
          {r.court}
        </Link>
      </li>
    );
  };
  return (
    <nav aria-label="Raccourcis" style={{ viewTransitionName: "dock" }} className="fixed inset-x-0 bottom-0 z-40 border-t border-filet bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto flex max-w-lg items-center px-2">
        {lien(0)}
        {lien(1)}
        <li className="px-2">
          <Link href="/avis" aria-label="Donner mon avis" aria-current={avis ? "page" : undefined} className="grid size-13 place-items-center rounded-full bg-jaune text-nuit transition-transform duration-200 ease-sortie active:scale-88"><IconTicket size={24} strokeWidth={1.7} /></Link>
        </li>
        {lien(2)}
        {lien(3)}
      </ul>
    </nav>
  );
}

/** Menu du téléphone : un rideau descend, chaque rubrique a sa couleur. <dialog> natif : focus gardé, Échap ferme. */
function Menu({ rubriques, salle, actif, reduit, onFermer }: { rubriques: Rubriques; salle?: boolean; actif: number; reduit: boolean; onFermer: () => void }) {
  const { restaurant } = useEtat();
  const ouverture = etatOuverture(restaurant.horaires, useMaintenant());
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const ferme = reduit ? { opacity: 0 } : { clipPath: "inset(0% 0% 100% 0%)" };
  return (
    <motion.dialog
      ref={ref}
      aria-label="Menu"
      onCancel={(ev) => { ev.preventDefault(); onFermer(); }}
      initial={ferme}
      animate={reduit ? { opacity: 1 } : { clipPath: "inset(0% 0% 0% 0%)" }}
      exit={ferme}
      transition={{ duration: reduit ? 0.15 : 0.6, ease: [0.32, 0.72, 0, 1] }}
      className="fixed inset-0 m-0 flex h-dvh max-h-none w-full max-w-none flex-col overflow-y-auto bg-nuit p-0 text-white"
    >
      <div className="flex h-16 shrink-0 items-center justify-between pr-2.5 pl-5">
        <span>{salle ? ouverture.texte : "TablePulse"}</span>
        <button type="button" onClick={onFermer} aria-label="Fermer le menu" className="grid size-11 cursor-pointer place-items-center rounded-full"><IconCroix size={24} strokeWidth={1.7} /></button>
      </div>
      <ul className="flex flex-1 flex-col">
        {rubriques.map((r, i) => (
          <li key={r.href} className="relative min-h-20 flex-1 overflow-hidden">
            <Link href={r.href} onClick={onFermer} aria-current={i === actif ? "page" : undefined} className={cn("absolute inset-0 flex items-center gap-4 px-5 no-underline -outline-offset-4", COULEURS[i])}>
              {icone(i)}
              <span><span className={cn("block text-[1.5rem] leading-tight font-medium", i === actif && "underline")}>{r.libelle}</span><span className="block leading-snug">{r.phrase}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid gap-2.5 px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <Link href="/avis" onClick={onFermer} className={cn(bouton, "bg-jaune text-nuit")}>Donner mon avis</Link>
        <Link href="/compte" onClick={onFermer} className={cn(bouton, "border border-white/60")}>Mon compte et mes points</Link>
        {salle && <div className="grid grid-cols-2 gap-2.5">
          <a href={lienWhatsApp(restaurant)} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-white text-nuit")}>WhatsApp</a>
          <a href={lienItineraire(restaurant)} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-white text-nuit")}>Itinéraire</a>
        </div>}
      </div>
    </motion.dialog>
  );
}
