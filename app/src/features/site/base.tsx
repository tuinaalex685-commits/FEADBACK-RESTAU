import Image from "next/image";
import { ViewTransition, type ReactNode } from "react";
import { cn } from "@/ui/cn";
import { IconCoche, IconFleche } from "@/ui/icons";
import { initiales } from "./format";

export const bouton =
  "inline-flex min-h-13 cursor-pointer items-center justify-center gap-2 rounded-full px-7 text-[1rem] font-medium no-underline transition-transform duration-150 ease-sortie active:scale-95 disabled:cursor-default disabled:opacity-60";
/** Ici et non dans Formulaire : une page du serveur ne peut pas lire un texte exporté par un fichier « use client ». */
export const saisie = "w-full rounded-tuile border-2 border-nuit bg-white px-4 text-lg font-medium text-nuit placeholder:text-taupe";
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

/** Titre d'une section. Un écran d'ordinateur portable est bas : au-delà de cette taille, le titre mange la page. */
export const grand = "titre-pub text-[clamp(1.75rem,6.2vw,2.6rem)] leading-[1.08]";
export const titrePage = "titre-pub text-[clamp(2rem,8vw,3.25rem)] leading-[1.05]";

/** Une couleur par rubrique : on sait où l'on est avant d'avoir lu. */
const TONS = { azur: "bg-azur text-nuit", jaune: "bg-jaune text-nuit", orange: "bg-orange text-nuit", bleu: "bg-bleu text-white" };

/** En-tête d'une page : court, pour que le contenu se voie dès le premier écran. La photo n'accompagne que l'ordinateur. */
export function Titre({ children, phrase, photo, suite, ton = "azur" }: { children: ReactNode; phrase?: string; photo?: string; suite?: ReactNode; ton?: keyof typeof TONS }) {
  return (
    <header className={TONS[ton]}>
      <ViewTransition enter="mots" default="none">
        <div className={cn(cadre, "flex items-center justify-between gap-12 pt-24 pb-8 lg:pb-10")}>
          <div className="min-w-0 flex-1">
            <h1 className={cn(titrePage, "max-w-[20ch] break-words")}>{children}</h1>
            {phrase && <p className="mt-3 max-w-[52ch] text-[1.05rem] leading-relaxed">{phrase}</p>}
            {suite}
          </div>
          {photo && <span className="relative hidden h-46 w-72 shrink-0 overflow-hidden rounded-[18px] lg:block"><Photo src={photo} alt="" sizes="288px" /></span>}
        </div>
      </ViewTransition>
    </header>
  );
}
