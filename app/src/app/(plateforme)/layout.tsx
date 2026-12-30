import Link from "next/link";
import type { ReactNode } from "react";
import { cadre } from "@/features/site/base";

/** Cadre commun de la communauté TablePulse : la marque de la plateforme, pas celle d'un restaurant. */
export default function PlateformeLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#contenu" className="sr-only z-[90] rounded-full bg-jaune px-5 py-3 font-bold focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Aller au contenu</a>
      <header className="absolute inset-x-0 top-0 z-40 px-3 pt-3">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 rounded-full bg-white pr-1.5 pl-5 text-nuit shadow-flottant lg:h-16 lg:pr-2 lg:pl-6">
          <Link href="/restaurants" className="inline-flex min-h-11 items-center text-[1.3rem] font-extrabold tracking-tight no-underline [font-variation-settings:'wdth'_84]">TablePulse</Link>
          <Link href="/restaurants" className="inline-flex min-h-11 items-center rounded-full bg-jaune px-5 font-extrabold no-underline">Restaurants</Link>
        </div>
      </header>
      <main id="contenu" tabIndex={-1} className="overflow-x-clip outline-none">{children}</main>
      <footer className="bg-white py-10">
        <div className={`${cadre} flex flex-wrap items-center justify-between gap-x-8 gap-y-2`}>
          <p className="font-bold">TablePulse, les avis de ceux qui ont vraiment mangé</p>
          <ul className="flex flex-wrap gap-x-6 text-[0.98rem]">
            {[["/regles", "Règles des avis"], ["/confidentialite", "Vie privée"]].map(([href, nom]) => <li key={href}><Link href={href} className="inline-flex min-h-11 items-center underline">{nom}</Link></li>)}
          </ul>
        </div>
      </footer>
    </>
  );
}
