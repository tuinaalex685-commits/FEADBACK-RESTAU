import Image from "next/image";
import { ViewTransition, type ReactNode } from "react";
import { cn } from "@/ui/cn";
import { IconCoche, IconFleche } from "@/ui/icons";
import { initiales } from "./format";

export const bouton =
  "inline-flex min-h-13 cursor-pointer items-center justify-center gap-2 rounded-full px-7 text-[1rem] font-medium no-underline transition-transform duration-150 ease-sortie active:scale-95 disabled:cursor-default disabled:opacity-60";
export const cadre = "mx-auto w-full max-w-7xl px-5 lg:px-10";

const FONDS = ["bg-jaune text-nuit", "bg-bleu text-white", "bg-orange text-nuit", "bg-nuit text-white"];
export function Avatar({ nom, src, taille = "size-11", fond }: { nom: string; src?: string | null; taille?: string; fond?: string }) {
  if (src) return <span className={cn("relative block shrink-0 overflow-hidden rounded-full", taille)}><Photo src={src} alt="" sizes="96px" /></span>;
  const n = [...nom].reduce((t, c) => t + c.charCodeAt(0), 0);
  return <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full text-[0.95em] font-semibold tracking-tight", taille, fond ?? FONDS[n % 4])}>{initiales(nom)}</span>;
}

/** Remplit son cadre (parent en position relative). Une photo prise par le client reste dans le navigateur, sans optimiseur. */
export function Photo({ src, alt, sizes, className, priority }: { src: string; alt: string; sizes: string; className?: string; priority?: boolean }) {
  return <Image src={src} alt={alt} fill sizes={sizes} quality={70} unoptimized={src.startsWith("data:")} priority={priority} className={cn("object-cover", className)} />;
}

export const VisiteVerifiee = ({ clair }: { clair?: boolean }) => (
  <span className={cn("inline-flex items-center gap-1 font-normal", clair && "text-white")}>
    <IconCoche size={15} strokeWidth={2.6} /> Visite vérifiée
  </span>
);

/** Action principale : le disque jaune s'ouvre et remplit le bouton. */
export const Disque = () => <IconFleche strokeWidth={1.8} />;
export const action = `${bouton} disque`;

/** En-tête d'une page : une photo pleine largeur assombrie de bleu nuit, ou le bleu nuit seul. */
export function Titre({ children, phrase, photo, suite }: { children: ReactNode; phrase?: string; photo?: string; suite?: ReactNode }) {
  return (
    <header className={cn("relative isolate flex flex-col justify-end overflow-clip bg-nuit text-white", photo && "min-h-[64svh] lg:min-h-[78svh]")}>
      {photo && <><span className="recule absolute inset-0 -z-20"><Photo src={photo} alt="" sizes="100vw" priority /></span><span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-nuit via-nuit/25 via-60% to-nuit/10" /></>}
      <ViewTransition enter="mots" default="none">
        <div className={cn(cadre, "pt-32 pb-10 lg:pt-44 lg:pb-16")}>
          <h1 className="titre-pub max-w-[16ch] text-[clamp(2.6rem,11vw,6rem)] leading-[1]">{children}</h1>
          {phrase && <p className="mt-5 max-w-[46ch] text-lg leading-relaxed lg:text-xl">{phrase}</p>}
          {suite}
        </div>
      </ViewTransition>
    </header>
  );
}
