"use client";

import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/ui/cn";
import { IconCroix, IconFleche, IconItineraire, IconLoupe, IconMenu, IconProfil, IconWhatsApp } from "@/ui/icons";
import { bloquerDefilement } from "./DefilementDoux";
import { RecherchePlats, type PlatRecherche } from "./RecherchePlats";
import { EVENEMENT_RECHERCHE } from "./Compartiments";
import { hrefRubrique, imageRubrique, RUBRIQUES } from "./rubriques";

export type InfosNav = {
  slug: string;
  nom: string;
  quartier: string;
  whatsapp: string;
  adresse: string;
  itineraire: string;
  cleTheme: string;
};

const RESSORT = { type: "spring", stiffness: 520, damping: 42, mass: 0.8 } as const;
const SORTIE = [0.16, 1, 0.3, 1] as const;

function Monogramme({ nom }: { nom: string }) {
  const lettres = nom
    .replace(/^(Le|La|Les|L')\s+/i, "")
    .split(/\s+/)
    .filter((m) => m.length > 2)
    .slice(0, 2)
    .map((m) => m[0])
    .join("");
  return (
    <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-resto font-extrabold tracking-tight text-sur-resto [font-variation-settings:'wdth'_80]">
      {lettres}
    </span>
  );
}

export function NavRestaurant({ infos, plats }: { infos: InfosNav; plats: PlatRecherche[] }) {
  const segment = useSelectedLayoutSegment();
  const actif = RUBRIQUES.findIndex((r) => r.segment === segment);
  const reduit = useReducedMotion();

  // En-tête : se range quand on descend, revient dès qu'on remonte, se condense après le haut de page.
  const { scrollY } = useScroll();
  const [cache, setCache] = useState(false);
  const [condense, setCondense] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => {
    const avant = scrollY.getPrevious() ?? 0;
    setCondense(y > 24);
    if (y < 160 || y < avant - 4) setCache(false);
    else if (y > avant + 6) setCache(true);
  });

  const [menu, setMenu] = useState(false);
  const [recherche, setRecherche] = useState(false);
  const boutonMenu = useRef<HTMLButtonElement>(null);
  const [origine, setOrigine] = useState("92% 3%");

  const ouvrirMenu = () => {
    const r = boutonMenu.current?.getBoundingClientRect();
    if (r) setOrigine(`${r.left + r.width / 2}px ${r.top + r.height / 2}px`);
    setMenu(true);
  };
  const fermerMenu = useCallback(() => {
    setMenu(false);
    boutonMenu.current?.focus();
  }, []);

  useEffect(() => bloquerDefilement(menu), [menu]);
  // Changement de page : on referme le menu pendant le rendu (pas d'effet, pas de rendu en trop).
  const [segmentVu, setSegmentVu] = useState(segment);
  if (segmentVu !== segment) {
    setSegmentVu(segment);
    setMenu(false);
  }

  // Raccourcis clavier : ⌘K / Ctrl+K ou « / » ouvrent la recherche de plat.
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      const saisie = (e.target as HTMLElement)?.closest("input, textarea, [contenteditable]");
      if ((e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !saisie)) {
        e.preventDefault();
        setRecherche(true);
      }
      if (e.key === "Escape" && menu) fermerMenu();
    };
    const demande = () => setRecherche(true);
    window.addEventListener("keydown", touche);
    window.addEventListener(EVENEMENT_RECHERCHE, demande);
    return () => {
      window.removeEventListener("keydown", touche);
      window.removeEventListener(EVENEMENT_RECHERCHE, demande);
    };
  }, [menu, fermerMenu]);

  const whatsapp = `https://wa.me/${infos.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Bonjour ${infos.nom}, `)}`;

  return (
    <>
      {/* Progression de lecture : fil de l'accent du restaurant, piloté par le défilement natif. */}
      <div aria-hidden className="progression-lecture fixed inset-x-0 top-0 z-[70] h-[3px] bg-resto" />

      <header
        data-cache={cache && !menu}
        style={{ viewTransitionName: "en-tete-resto" }}
        className="fixed inset-x-0 top-0 z-50 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] data-[cache=true]:-translate-y-[3.75rem] lg:pt-3 lg:data-[cache=true]:-translate-y-[130%]"
      >
        <div
          className={cn(
            "mx-auto flex h-[3.75rem] max-w-6xl items-center justify-between gap-3 px-4 transition-[background-color,box-shadow,border-radius] duration-300 sm:px-6 lg:h-16 lg:rounded-full lg:pl-3 lg:pr-2",
            condense ? "bg-farine/85 shadow-[0_12px_32px_-22px_rgb(20_20_20/0.5)] backdrop-blur-md" : "bg-farine/0",
          )}
        >
          <Link href={hrefRubrique(infos.slug, null)} className="group flex min-w-0 items-center gap-2.5 rounded-full pr-2">
            <Monogramme nom={infos.nom} />
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-extrabold tracking-tight [font-variation-settings:'wdth'_80]">{infos.nom}</span>
              <span className="block truncate text-[0.8rem] text-taupe">{infos.quartier}, Ouagadougou</span>
            </span>
          </Link>

          <NavBureau slug={infos.slug} cleTheme={infos.cleTheme} actif={actif} reduit={!!reduit} />

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRecherche(true)}
              className="flex h-11 items-center gap-2 rounded-full px-3 text-[0.92rem] text-taupe ring-1 ring-filet transition-colors hover:text-encre hover:ring-encre lg:pr-2"
            >
              <IconLoupe size={19} />
              <span className="sr-only lg:not-sr-only">Chercher un plat</span>
              <kbd className="hidden rounded-md bg-papier px-1.5 py-0.5 font-data text-[0.7rem] text-taupe ring-1 ring-filet lg:inline">Ctrl K</kbd>
            </button>
            <Link href="/compte" className="hidden h-11 items-center gap-2 rounded-full bg-encre px-4 text-[0.92rem] font-semibold text-papier transition-transform active:scale-[0.97] lg:inline-flex">
              <IconProfil size={18} />
              Mon espace
            </Link>
            <button
              ref={boutonMenu}
              type="button"
              onClick={ouvrirMenu}
              aria-expanded={menu}
              aria-controls="menu-plein-ecran"
              className="grid h-11 w-11 place-items-center rounded-full bg-encre text-papier active:scale-95 lg:hidden"
            >
              <IconMenu size={20} />
              <span className="sr-only">Ouvrir le menu</span>
            </button>
          </div>
        </div>

        <RailMobile slug={infos.slug} actif={actif} condense={condense} />
      </header>

      <BarreActions itineraire={infos.itineraire} whatsapp={whatsapp} />

      <AnimatePresence>
        {menu && <MenuPleinEcran infos={infos} actif={actif} whatsapp={whatsapp} origine={origine} reduit={!!reduit} onFermer={fermerMenu} />}
      </AnimatePresence>

      <RecherchePlats slug={infos.slug} plats={plats} ouvert={recherche} onFermer={() => setRecherche(false)} />
    </>
  );
}

/**
 * Bureau : pilule centrale. La pastille noire suit la page active ; une pastille claire suit le survol ;
 * sous la pilule, une carte d'aperçu glisse d'onglet en onglet avec l'illustration 3D de la rubrique.
 */
function NavBureau({ slug, cleTheme, actif, reduit }: { slug: string; cleTheme: string; actif: number; reduit: boolean }) {
  const [survol, setSurvol] = useState<number | null>(null);
  const [apercu, setApercu] = useState<number | null>(null);
  // Position de la carte et sens du glissement : mesurés au survol, jamais pendant le rendu.
  const [x, setX] = useState(0);
  const [sens, setSens] = useState(0);
  const onglets = useRef<(HTMLLIElement | null)[]>([]);
  const minuteur = useRef<ReturnType<typeof setTimeout>>(undefined);

  const montrer = (i: number) => {
    const li = onglets.current[i];
    if (li) setX(li.offsetLeft + li.offsetWidth / 2 - 152);
    setSens(apercu === null ? 0 : Math.sign(i - apercu));
    setApercu(i);
  };
  const entrer = (i: number) => {
    clearTimeout(minuteur.current);
    setSurvol(i);
    // Petit délai à la première entrée : un passage rapide de la souris n'ouvre pas la carte.
    if (apercu === null) minuteur.current = setTimeout(() => montrer(i), 140);
    else montrer(i);
  };
  const sortir = () => {
    clearTimeout(minuteur.current);
    setSurvol(null);
    minuteur.current = setTimeout(() => setApercu(null), 160);
  };

  const rubrique = apercu !== null ? RUBRIQUES[apercu] : null;

  return (
    <nav aria-label="Rubriques du restaurant" className="relative hidden lg:block" onPointerLeave={sortir}>
      <ul className="relative flex items-center gap-0.5 rounded-full bg-papier/80 p-1 ring-1 ring-filet backdrop-blur">
        {RUBRIQUES.map((r, i) => {
          const estActif = i === actif;
          return (
            <li key={r.libelle} ref={(el) => { onglets.current[i] = el; }} className="relative">
              {estActif && <motion.span layoutId="resto-actif" transition={reduit ? { duration: 0 } : RESSORT} className="absolute inset-0 rounded-full bg-encre" />}
              {survol === i && !estActif && (
                <motion.span layoutId="resto-survol" transition={reduit ? { duration: 0 } : RESSORT} className="absolute inset-0 rounded-full bg-encre/[0.07]" />
              )}
              <Link
                href={hrefRubrique(slug, r.segment)}
                aria-current={estActif ? "page" : undefined}
                onPointerEnter={() => entrer(i)}
                onFocus={() => entrer(i)}
                onBlur={sortir}
                className={cn("relative block rounded-full px-4 py-2 text-[0.92rem] font-medium transition-colors duration-200", estActif ? "text-papier" : "text-encre")}
              >
                {r.libelle}
              </Link>
            </li>
          );
        })}
      </ul>

      <AnimatePresence>
        {rubrique && apercu !== null && (
          <motion.div
            aria-hidden
            initial={{ opacity: 0, y: -6, scale: 0.96, filter: "blur(4px)", x }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)", x }}
            exit={{ opacity: 0, y: -6, scale: 0.97, filter: "blur(4px)", transition: { duration: 0.16 } }}
            transition={reduit ? { duration: 0 } : { ...RESSORT, opacity: { duration: 0.2 }, filter: { duration: 0.25 } }}
            className="pointer-events-none absolute left-0 top-[calc(100%+0.6rem)] w-[19rem] origin-top overflow-hidden rounded-[22px] bg-papier p-2 shadow-flottant ring-1 ring-filet/70"
          >
            <AnimatePresence mode="popLayout" initial={false} custom={sens}>
              <motion.div
                key={rubrique.libelle}
                custom={sens}
                initial={{ opacity: 0, x: sens * 36 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: sens * -36 }}
                transition={{ duration: reduit ? 0 : 0.32, ease: SORTIE }}
                className="flex items-center gap-3"
              >
                <span className="relative h-[5.5rem] w-[5.5rem] shrink-0 rounded-2xl bg-farine">
                  <Image src={imageRubrique(cleTheme, rubrique)} alt="" fill sizes="88px" className="object-contain p-1 drop-shadow-[0_10px_12px_rgb(20_20_20/0.18)]" />
                </span>
                <span className="min-w-0 pr-2">
                  <span className="flex items-center gap-1.5 font-extrabold tracking-tight [font-variation-settings:'wdth'_80]">
                    {rubrique.libelle}
                    <IconFleche size={16} className="text-resto-texte" />
                  </span>
                  <span className="mt-0.5 block text-[0.86rem] leading-snug text-taupe">{rubrique.phrase}</span>
                </span>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

/** Téléphone et tablette : pastilles collées en haut (D-27), la page active glisse et reste visible. */
function RailMobile({ slug, actif, condense }: { slug: string; actif: number; condense: boolean }) {
  const liste = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = liste.current?.children[actif] as HTMLElement | undefined;
    el?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [actif]);

  return (
    <nav aria-label="Rubriques du restaurant" className={cn("transition-colors duration-300 lg:hidden", condense ? "bg-farine/85 backdrop-blur-md" : "")}>
      <ul ref={liste} className="mx-auto flex max-w-6xl gap-1.5 overflow-x-auto px-4 pb-2.5 pt-0.5 [scrollbar-width:none] sm:px-6">
        {RUBRIQUES.map((r, i) => (
          <li key={r.libelle} className="relative shrink-0">
            {i === actif && <motion.span layoutId="resto-actif-mobile" transition={RESSORT} className="absolute inset-0 rounded-full bg-encre" />}
            <Link
              href={hrefRubrique(slug, r.segment)}
              aria-current={i === actif ? "page" : undefined}
              className={cn(
                "relative block whitespace-nowrap rounded-full px-4 py-2 text-[0.9rem] font-medium ring-1 transition-colors",
                i === actif ? "text-papier ring-transparent" : "bg-papier/70 text-encre ring-filet",
              )}
            >
              {r.libelle}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Barre au pouce (téléphone) : uniquement des actions (D-27). WhatsApp au centre, à l'accent du restaurant. */
function BarreActions({ itineraire, whatsapp }: { itineraire: string; whatsapp: string }) {
  const lien = "flex flex-1 flex-col items-center gap-0.5 rounded-full py-2 text-[0.72rem] font-medium text-papier/80 transition-colors active:text-papier";
  return (
    <nav aria-label="Actions rapides" className="fixed inset-x-3 bottom-0 z-50 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <ul className="mx-auto flex max-w-md items-center rounded-full bg-encre/95 p-1.5 shadow-flottant backdrop-blur">
        <li className="flex flex-1">
          <a href={itineraire} target="_blank" rel="noopener noreferrer" className={lien}>
            <IconItineraire size={20} />
            Itinéraire
          </a>
        </li>
        <li>
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="mx-1 flex h-14 items-center gap-2 rounded-full bg-resto px-5 font-semibold text-sur-resto transition-transform active:scale-95"
          >
            <IconWhatsApp size={22} />
            Écrire
          </a>
        </li>
        <li className="flex flex-1">
          <Link href="/compte" className={lien}>
            <IconProfil size={20} />
            Mon espace
          </Link>
        </li>
      </ul>
    </nav>
  );
}

/** Menu plein écran : s'ouvre en cercle depuis le bouton, les rubriques arrivent une à une avec leur 3D. */
function MenuPleinEcran({
  infos,
  actif,
  whatsapp,
  origine,
  reduit,
  onFermer,
}: {
  infos: InfosNav;
  actif: number;
  whatsapp: string;
  origine: string;
  reduit: boolean;
  onFermer: () => void;
}) {
  const premier = useRef<HTMLAnchorElement>(null);
  useEffect(() => premier.current?.focus(), []);

  return (
    <motion.div
      id="menu-plein-ecran"
      role="dialog"
      aria-modal="true"
      aria-label={`Menu de ${infos.nom}`}
      initial={reduit ? { opacity: 0 } : { clipPath: `circle(0px at ${origine})` }}
      animate={reduit ? { opacity: 1 } : { clipPath: `circle(160vmax at ${origine})` }}
      exit={reduit ? { opacity: 0 } : { clipPath: `circle(0px at ${origine})` }}
      transition={{ duration: reduit ? 0.15 : 0.6, ease: [0.65, 0, 0.15, 1] }}
      className="fixed inset-0 z-[80] flex flex-col overflow-y-auto bg-encre text-papier lg:hidden"
    >
      <div className="flex h-[3.75rem] items-center justify-between px-4 sm:px-6">
        <span className="font-extrabold tracking-tight [font-variation-settings:'wdth'_80]">{infos.nom}</span>
        <button type="button" onClick={onFermer} className="grid h-11 w-11 place-items-center rounded-full bg-papier/10 active:scale-95">
          <IconCroix size={20} />
          <span className="sr-only">Fermer le menu</span>
        </button>
      </div>

      <nav aria-label="Rubriques" className="flex-1 px-4 pt-4 sm:px-6">
        <ul>
          {RUBRIQUES.map((r, i) => (
            <motion.li
              key={r.libelle}
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduit ? 0 : 0.2 + i * 0.055, duration: 0.5, ease: SORTIE }}
              className="border-b border-papier/10"
            >
              <Link
                ref={i === 0 ? premier : undefined}
                href={hrefRubrique(infos.slug, r.segment)}
                aria-current={i === actif ? "page" : undefined}
                onClick={onFermer}
                className="group flex items-center gap-4 py-3.5"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-3 text-[2.15rem] font-extrabold leading-none tracking-tight [font-variation-settings:'wdth'_78]">
                    {r.libelle}
                    {i === actif && <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-resto" />}
                  </span>
                  <span className="mt-1.5 block text-[0.9rem] text-papier/60">{r.phrase}</span>
                </span>
                <motion.span
                  initial={{ opacity: 0, rotate: -12, scale: 0.7 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  transition={{ delay: reduit ? 0 : 0.3 + i * 0.055, type: "spring", stiffness: 260, damping: 18 }}
                  className="relative h-16 w-16 shrink-0"
                >
                  <Image src={imageRubrique(infos.cleTheme, r)} alt="" fill sizes="64px" className="object-contain" />
                </motion.span>
              </Link>
            </motion.li>
          ))}
        </ul>
      </nav>

      <div className="space-y-1 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 text-[0.95rem] text-papier/70 sm:px-6">
        <p>{infos.adresse}</p>
        <div className="flex flex-wrap gap-2 pt-3">
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-resto px-5 font-semibold text-sur-resto">
            <IconWhatsApp size={20} /> Écrire sur WhatsApp
          </a>
          <Link href="/compte" onClick={onFermer} className="inline-flex h-12 items-center gap-2 rounded-full px-5 font-semibold text-papier ring-1 ring-papier/25">
            <IconProfil size={19} /> Mon espace
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
