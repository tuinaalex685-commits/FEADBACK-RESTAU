"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import type { Horaire } from "@/domain/types";
import { cn } from "@/ui/cn";
import { etatOuverture, ilYa } from "./format";

/**
 * Une page gardée prête peut dater : l'heure du téléphone remplace celle de la page dès l'affichage, puis avance seule.
 * Sans JavaScript (moteurs de recherche), l'heure de la page reste lisible.
 */
const minute = () => Math.floor(Date.now() / 60_000);
const avancer = (f: () => void) => {
  const id = setInterval(f, 20_000);
  return () => clearInterval(id);
};
export function useHeure(page: string) {
  const m = useSyncExternalStore(avancer, minute, () => null);
  return m === null ? page : new Date(m * 60_000).toISOString();
}

export const Quand = ({ iso, page }: { iso: string; page: string }) => <time dateTime={iso}>{ilYa(iso, useHeure(page))}</time>;

/** `point` : la pastille devant le texte, pleine quand c'est ouvert. */
export function Ouverture({ horaires, page, point }: { horaires: Horaire[]; page: string; point?: boolean }) {
  const { ouvert, texte } = etatOuverture(horaires, useHeure(page));
  return <>{point && <span aria-hidden className={cn("size-2 shrink-0 rounded-full", ouvert ? "bg-bleu" : "border border-taupe")} />}{texte}</>;
}

/** Une ligne des horaires, mise en avant si c'est aujourd'hui. */
export const JourSemaine = ({ jour, page, children }: { jour: number; page: string; children: ReactNode }) => (
  <div className={cn("flex min-h-11 items-center justify-between border-b border-filet px-3", jour === new Date(useHeure(page)).getUTCDay() && "rounded-[10px] border-0 bg-nuit font-medium text-white")}>{children}</div>
);
