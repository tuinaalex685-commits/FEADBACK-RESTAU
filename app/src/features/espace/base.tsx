import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/ui/cn";

export const zoneTexte = "resize-y py-3";
export function Tete({ titre, phrase, children }: { titre: string; phrase?: string; children?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div><h1 className="titre-pub text-[clamp(1.9rem,7vw,2.6rem)] leading-tight">{titre}</h1>{phrase && <p className="mt-1.5 max-w-[56ch] text-taupe">{phrase}</p>}</div>
      {children}
    </header>
  );
}

/** Deux écrans voisins : les avis et les messages, les clients et les cadeaux. */
export function Volets({ actif, liens }: { actif: string; liens: [href: string, nom: string, nombre?: number][] }) {
  return (
    <nav aria-label="Dans cette partie" className="mb-7 flex gap-1 border-b border-filet">
      {liens.map(([href, nom, n]) => (
        <Link key={href} href={href} aria-current={href === actif ? "page" : undefined} className="-mb-px flex min-h-12 items-center gap-2 border-b-3 border-transparent px-3 font-medium text-taupe no-underline first:pl-0 aria-[current]:border-orange aria-[current]:text-nuit">{nom}{!!n && <Pastille n={n} />}</Link>
      ))}
    </nav>
  );
}
export const Pastille = ({ n, className }: { n: number; className?: string }) => <span className={cn("chiffres grid h-6 min-w-6 place-items-center rounded-full bg-orange px-1.5 text-[0.85rem] font-semibold text-nuit", className)}>{n > 99 ? "99+" : n}</span>;
export const Vide = ({ children }: { children: ReactNode }) => <p className="max-w-[48ch] rounded-tuile bg-azur px-5 py-6 text-lg">{children}</p>;
