"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Avatar, bouton } from "@/features/site/base";
import { cn } from "@/ui/cn";
import { IconAssiette, IconBulle, IconMaison, IconPersonnes, IconReglages, IconTicket } from "@/ui/icons";
import { Pastille } from "./base";
import type { Espace } from "./type";

const R = "/mon-restaurant";
const PARTIES = [
  { href: R, nom: "Accueil", Icone: IconMaison, dans: [R] },
  { href: `${R}/menu`, nom: "Menu", Icone: IconAssiette, dans: [`${R}/menu`] },
  { href: `${R}/avis`, nom: "Avis", Icone: IconBulle, dans: [`${R}/avis`, `${R}/messages`] },
  { href: `${R}/clients`, nom: "Clients", Icone: IconPersonnes, dans: [`${R}/clients`, `${R}/cadeaux`] },
];

/** Le cadre de l'espace : une colonne à gauche sur ordinateur, une barre en bas sur téléphone, le ticket au centre. */
export function Cadre({ e, children }: { e: Espace; children: ReactNode }) {
  const chemin = usePathname(), alertes = e.a_repondre + e.messages;
  const lien = ({ href, nom, Icone, dans }: (typeof PARTIES)[number]) => (
    <li key={href} className="flex-1 lg:flex-none">
      <Link href={href} aria-current={dans.includes(chemin) ? "page" : undefined} className="relative flex h-16 flex-col items-center justify-center gap-1 text-[0.8rem] text-taupe no-underline transition-colors aria-[current]:font-medium aria-[current]:text-nuit lg:h-12 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-full lg:px-4 lg:text-[1.05rem] lg:text-white lg:hover:bg-white/12 lg:aria-[current]:bg-jaune">
        <Icone size={22} strokeWidth={1.7} />{nom}
        {nom === "Avis" && alertes > 0 && <Pastille n={alertes} className="absolute top-1.5 left-1/2 ml-1 lg:static lg:ml-auto" />}
      </Link>
    </li>
  );
  return (
    <div className="min-h-svh text-nuit lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <a href="#contenu" className="sr-only z-[90] rounded-full bg-jaune px-5 py-3 font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Aller au contenu</a>
      <aside className="bg-nuit text-white lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:p-4">
        <div className="flex h-16 items-center gap-3 px-5 lg:h-auto lg:px-2 lg:pt-3 lg:pb-7">
          <Link href={R} className="flex min-w-0 flex-1 items-center gap-3 no-underline"><Avatar nom={e.nom} src={e.photo} taille="size-10" fond="bg-jaune text-nuit" /><span className="truncate text-[1.1rem] font-medium">{e.nom}</span></Link>
          <Link href={`${R}/reglages`} aria-label="Réglages" aria-current={chemin === `${R}/reglages` ? "page" : undefined} className="-mr-2 grid size-11 place-items-center rounded-full aria-[current]:text-jaune lg:hidden"><IconReglages size={24} /></Link>
        </div>
        <nav aria-label="Espace du restaurant" className="fixed inset-x-0 bottom-0 z-40 border-t border-filet bg-white pb-[env(safe-area-inset-bottom)] lg:static lg:flex lg:flex-1 lg:flex-col lg:border-0 lg:bg-transparent">
          <ul className="mx-auto flex max-w-lg items-center px-2 lg:mx-0 lg:grid lg:gap-1 lg:px-0">
            {PARTIES.slice(0, 2).map(lien)}
            <li className="px-2 lg:hidden"><Link href="/equipe" aria-label="Créer un ticket" className="grid size-13 place-items-center rounded-full bg-jaune text-nuit transition-transform active:scale-90"><IconTicket size={24} strokeWidth={1.7} /></Link></li>
            {PARTIES.slice(2).map(lien)}
            <li className="hidden lg:block"><Link href={`${R}/reglages`} aria-current={chemin === `${R}/reglages` ? "page" : undefined} className="flex h-12 items-center gap-3 rounded-full px-4 text-[1.05rem] no-underline hover:bg-white/12 aria-[current]:bg-jaune aria-[current]:text-nuit"><IconReglages size={22} />Réglages</Link></li>
          </ul>
          <Link href="/equipe" className={cn(bouton, "mt-auto bg-jaune text-nuit max-lg:hidden")}><IconTicket size={21} />Créer un ticket</Link>
        </nav>
      </aside>
      <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-5xl px-5 pt-7 pb-28 outline-none lg:px-10 lg:pt-10 lg:pb-16">{children}</main>
    </div>
  );
}
