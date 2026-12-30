import Link from "next/link";
import { ViewTransition } from "react";
import { Photo } from "@/features/site/base";
import { cn } from "@/ui/cn";

export type GrandRepas = { href: string; nom: string; sous: string; prix: string; photo: string; passage?: string };

/** Les repas en grand, à deux hauteurs : la première photo domine, les autres lui répondent en décalé. */
export function GrandsRepas({ repas }: { repas: GrandRepas[] }) {
  return (
    <ul className="grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-20">
      {repas.map((r, i) => (
        <li key={r.href} className={cn(i % 3 === 0 ? "sm:col-span-2 lg:col-span-7" : i % 3 === 1 ? "lg:col-span-5 lg:mt-44" : "lg:col-span-6 lg:col-start-4")}>
          <Link href={r.href} className="group block no-underline">
            <ViewTransition name={r.passage ?? r.href.replaceAll("/", "-")} share="morph" default="none">
              <span className={cn("relative block overflow-hidden rounded-bloc bg-azur max-sm:-mx-5 max-sm:rounded-none", i % 3 === 0 ? "aspect-[5/6] lg:aspect-[4/3]" : "aspect-[4/5]")}><Photo src={r.photo} alt="" sizes="(min-width: 1024px) 55vw, 100vw" className="transition-transform duration-1200 ease-sortie group-hover:scale-[1.04]" /></span>
            </ViewTransition>
            <span className="mt-5 flex items-baseline justify-between gap-6">
              <span className="text-[1.5rem] leading-tight font-medium tracking-tight [font-variation-settings:'wdth'_108] lg:text-[1.9rem]">{r.nom}</span>
              <span className="chiffres shrink-0 text-[1.1rem] font-medium">{r.prix}</span>
            </span>
            <span className="mt-1 block text-taupe">{r.sous}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
