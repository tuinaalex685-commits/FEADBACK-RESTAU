"use client";

import { cn } from "@/ui/cn";
import { IconCoeur } from "@/ui/icons";
import { useAime } from "./aimes";

/** Le cœur au bout d'un commentaire. Il reste sur l'appareil, sans total (voir aimes.ts). */
export function Aimer({ id, libelle }: { id: string; libelle: string }) {
  const [aime, aimer] = useAime(id);
  return <button type="button" aria-pressed={aime} aria-label={`J’aime ${libelle}`} onClick={() => aimer(!aime)} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-transform active:scale-85"><IconCoeur plein={aime} size={21} className={cn("transition-[color,scale] duration-300 ease-sortie", aime && "scale-110 text-coeur")} /></button>;
}
