import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/ui/cn";
import { IconCoche } from "@/ui/icons";
import { initiales } from "./format";

export const bouton =
  "inline-flex min-h-13 cursor-pointer items-center justify-center gap-2 rounded-full px-7 text-[1.05rem] font-extrabold no-underline transition-transform duration-150 ease-sortie active:scale-95 disabled:cursor-default disabled:opacity-60";
export const cadre = "mx-auto w-full max-w-6xl px-5 lg:px-8";

const FONDS = ["bg-jaune text-nuit", "bg-bleu text-white", "bg-orange text-nuit", "bg-nuit text-white"];
export function Avatar({ nom, src, taille = "size-11", fond }: { nom: string; src?: string | null; taille?: string; fond?: string }) {
  if (src) return <span className={cn("relative block shrink-0 overflow-hidden rounded-full", taille)}><Photo src={src} alt="" sizes="96px" /></span>;
  const n = [...nom].reduce((t, c) => t + c.charCodeAt(0), 0);
  return <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full text-[0.95em] font-extrabold tracking-tight", taille, fond ?? FONDS[n % 4])}>{initiales(nom)}</span>;
}

/** Remplit son cadre (parent en position relative). Une photo prise par le client reste dans le navigateur, sans optimiseur. */
export function Photo({ src, alt, sizes, className, priority }: { src: string; alt: string; sizes: string; className?: string; priority?: boolean }) {
  return <Image src={src} alt={alt} fill sizes={sizes} quality={70} unoptimized={src.startsWith("data:")} priority={priority} className={cn("object-cover", className)} />;
}

export const VisiteVerifiee = ({ clair }: { clair?: boolean }) => (
  <span className={cn("inline-flex items-center gap-1 font-semibold", clair ? "text-white" : "text-feuille")}>
    <IconCoche size={15} strokeWidth={2.6} /> Visite vérifiée
  </span>
);

/** Bandeau de titre d'une page : un aplat, un grand titre, une phrase. */
export function Titre({ children, phrase, fond, suite }: { children: ReactNode; phrase: string; fond: string; suite?: ReactNode }) {
  return (
    <header className={cn("overflow-clip", fond)}>
      <div className={cn(cadre, "pt-28 pb-10 lg:pt-40 lg:pb-14")}>
        <h1 className="titre-pub text-[clamp(3.1rem,14.5vw,9rem)] leading-[0.86]">{children}</h1>
        <p className="mt-5 max-w-[36ch] text-xl leading-snug font-semibold">{phrase}</p>
        {suite}
      </div>
    </header>
  );
}
