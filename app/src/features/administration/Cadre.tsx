"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Pastille } from "@/features/espace/base";
import { IconAlerte, IconAssiette, IconMaison, IconTicket } from "@/ui/icons";
import type { Attentes } from "./type";

const A = "/administration";
const PARTIES = [
  { href: A, nom: "Accueil", Icone: IconMaison },
  { href: `${A}/restaurants`, nom: "Restaurants", Icone: IconAssiette, compte: "a_activer" },
  { href: `${A}/avis`, nom: "Signalés", Icone: IconAlerte, compte: "signalements" },
  { href: `${A}/argent`, nom: "Argent", Icone: IconTicket },
] as const;

/** Même cadre que l'espace du restaurant : colonne à gauche sur ordinateur, barre en bas sur téléphone. */
export function Cadre({ attentes, children }: { attentes: Attentes; children: ReactNode }) {
  const chemin = usePathname();
  return (
    <div className="min-h-svh text-nuit lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <a href="#contenu" className="sr-only z-[90] rounded-full bg-jaune px-5 py-3 font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Aller au contenu</a>
      <aside className="bg-nuit text-white lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:p-4">
        <Link href={A} className="flex h-16 items-center px-5 text-[1.2rem] font-semibold no-underline lg:h-auto lg:px-4 lg:pt-4 lg:pb-7">TablePulse</Link>
        <nav aria-label="Administration" className="fixed inset-x-0 bottom-0 z-40 border-t border-filet bg-white pb-[env(safe-area-inset-bottom)] lg:static lg:border-0 lg:bg-transparent">
          <ul className="mx-auto flex max-w-lg px-2 lg:mx-0 lg:grid lg:gap-1 lg:px-0">
            {PARTIES.map((p) => {
              const n = "compte" in p ? attentes[p.compte] : 0;
              return (
                <li key={p.href} className="flex-1">
                  <Link href={p.href} aria-current={(p.href === A ? chemin === A : chemin.startsWith(p.href)) ? "page" : undefined} className="relative flex h-16 flex-col items-center justify-center gap-1 text-[0.8rem] text-taupe no-underline transition-colors aria-[current]:font-medium aria-[current]:text-nuit lg:h-12 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-full lg:px-4 lg:text-[1.05rem] lg:text-white lg:hover:bg-white/12 lg:aria-[current]:bg-jaune">
                    <p.Icone size={22} strokeWidth={1.7} />{p.nom}
                    {n > 0 && <Pastille n={n} className="absolute top-1.5 left-1/2 ml-1 lg:static lg:ml-auto" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
      <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-6xl px-5 pt-7 pb-28 outline-none lg:px-10 lg:pt-10 lg:pb-16">{children}</main>
    </div>
  );
}
