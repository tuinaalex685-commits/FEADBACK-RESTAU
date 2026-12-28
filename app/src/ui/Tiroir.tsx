"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { IconCroix } from "./icons";

/**
 * Tiroir bâti sur <dialog> natif : piège du focus, Échap et retour du focus
 * sont fournis par le navigateur. Feuille basse sur mobile, panneau latéral au-delà.
 */
export function Tiroir({
  ouvert,
  onFermer,
  titre,
  children,
}: {
  ouvert: boolean;
  onFermer: () => void;
  titre: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (ouvert && !d.open) d.showModal();
    if (!ouvert && d.open) d.close();
  }, [ouvert]);

  return (
    <dialog
      ref={ref}
      onClose={onFermer}
      onClick={(e) => { if (e.target === ref.current) onFermer(); }}
      aria-labelledby="tiroir-titre"
      className="fixed m-0 mt-auto max-h-[85dvh] w-full max-w-none rounded-t-(--radius-bloc) bg-papier p-0 text-encre shadow-(--shadow-flottant) backdrop:bg-encre/45 sm:ml-auto sm:mt-0 sm:h-dvh sm:max-h-none sm:w-[26rem] sm:rounded-none sm:rounded-l-(--radius-bloc)"
    >
      <div className="flex items-center justify-between gap-4 px-6 pb-2 pt-6">
        <h2 id="tiroir-titre" className="text-2xl">{titre}</h2>
        <button
          type="button"
          onClick={onFermer}
          className="grid size-11 place-items-center rounded-full hover:bg-encre/[0.07]"
          aria-label="Fermer"
        >
          <IconCroix size={22} />
        </button>
      </div>
      <div className="px-6 pb-8">{children}</div>
    </dialog>
  );
}
