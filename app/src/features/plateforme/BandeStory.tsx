import Link from "next/link";
import type { StoryPublique } from "@/donnees/lire";
import { Avatar, Photo } from "@/features/site/base";
import { cn } from "@/ui/cn";
import { adresseListe } from "./fil";

/** Des photos de clients en vignettes hautes. Toucher l'une d'elles ouvre le défilement plein écran sur cette photo. */
export function BandeStory({ stories, dans, className }: { stories: StoryPublique[]; dans?: string; className?: string }) {
  return (
    <ul aria-label="Photos des clients" className={className}>
      {stories.map((s) => (
        <li key={s.id} className="group relative aspect-[9/16] overflow-hidden rounded-[10px] bg-bleu text-white">
          <Photo src={s.src} alt="" sizes="(min-width: 1024px) 210px, 42vw" className="transition-transform duration-700 ease-sortie group-hover:scale-105" />
          <span aria-hidden className="absolute inset-0 bg-linear-to-t from-nuit/95 via-nuit/20 via-50% to-nuit/0" />
          <Link href={adresseListe("/story", { restaurant: dans, photo: s.id })} className="absolute inset-0 flex flex-col justify-end p-3 no-underline -outline-offset-4">
            <span className="line-clamp-3 text-[0.92rem] leading-snug font-medium">{s.legende}</span>
            <span className={cn("mt-2 flex items-center gap-2 text-[0.82rem]")}><Avatar nom={s.nom} src={s.avatar} taille="size-7" /><span className="truncate">{s.nom}</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
