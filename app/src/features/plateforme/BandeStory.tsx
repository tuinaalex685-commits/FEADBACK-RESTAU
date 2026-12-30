import Link from "next/link";
import type { StoryPublique } from "@/donnees/lire";
import { Photo } from "@/features/site/base";

/** Bande de photos qui défile, aux proportions de chaque photo. */
export function BandeStory({ stories, situer }: { stories: StoryPublique[]; situer?: boolean }) {
  return (
    <ul tabIndex={0} aria-label="Photos des clients" className="mt-8 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] lg:scroll-px-[max(2rem,calc((100vw-68rem)/2))] lg:gap-4 lg:px-[max(2rem,calc((100vw-68rem)/2))]">
      {stories.map((s) => (
        <li key={s.id} className="shrink-0 snap-start">
          <span className="relative block h-88 overflow-hidden rounded-[1.75rem] bg-bleu lg:h-105" style={{ aspectRatio: s.largeur / s.hauteur }}><Photo src={s.src} alt={`Photo de ${s.nom} chez ${s.restaurant.nom} : ${s.legende}`} sizes="(min-width: 1024px) 630px, 530px" /></span>
          <p className="mt-3 w-0 min-w-full leading-snug"><strong>{s.nom}</strong><br />{s.legende}</p>
          {situer && <Link href={`/r/${s.restaurant.slug}`} className="inline-flex min-h-11 items-center font-bold">{s.restaurant.nom}</Link>}
        </li>
      ))}
    </ul>
  );
}
