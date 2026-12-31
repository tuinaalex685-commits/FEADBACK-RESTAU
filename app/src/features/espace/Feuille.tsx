"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { IconCroix } from "@/ui/icons";

/** Une fiche à remplir : plein écran sur téléphone, à droite sur ordinateur. <dialog> natif : focus gardé, Échap ferme. */
export function Feuille({ titre, onFermer, children }: { titre: string; onFermer: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={titre} onCancel={(ev) => { ev.preventDefault(); onFermer(); }} className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-none animate-page overflow-y-auto overscroll-contain bg-white p-0 text-nuit backdrop:bg-nuit/60 sm:w-[30rem]">
      <div className="sticky top-0 z-10 flex min-h-16 items-center justify-between gap-3 border-b border-filet bg-white pr-2.5 pl-5">
        <h2 className="text-[1.35rem]">{titre}</h2>
        <button type="button" onClick={onFermer} aria-label="Fermer" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-azur"><IconCroix size={22} strokeWidth={1.9} /></button>
      </div>
      <div className="px-5 pt-6 pb-10">{children}</div>
    </dialog>
  );
}
