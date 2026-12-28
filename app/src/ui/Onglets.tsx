"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "./cn";

type Onglet = { id: string; titre: string; contenu: ReactNode };

/** Onglets accessibles (motif ARIA tabs) : flèches, Début, Fin. */
export function Onglets({ onglets, libelle }: { onglets: Onglet[]; libelle: string }) {
  const [actif, setActif] = useState(0);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const base = useId();

  function clavier(e: KeyboardEvent) {
    const dernier = onglets.length - 1;
    const cible =
      e.key === "ArrowRight" ? (actif === dernier ? 0 : actif + 1) :
      e.key === "ArrowLeft" ? (actif === 0 ? dernier : actif - 1) :
      e.key === "Home" ? 0 : e.key === "End" ? dernier : null;
    if (cible === null) return;
    e.preventDefault();
    setActif(cible);
    refs.current[cible]?.focus();
  }

  return (
    <div>
      <div role="tablist" aria-label={libelle} onKeyDown={clavier} className="inline-flex gap-1 rounded-full bg-encre/[0.07] p-1">
        {onglets.map((o, i) => (
          <button
            key={o.id}
            ref={(el) => { refs.current[i] = el; }}
            role="tab"
            id={`${base}-t-${o.id}`}
            aria-selected={i === actif}
            aria-controls={`${base}-p-${o.id}`}
            tabIndex={i === actif ? 0 : -1}
            onClick={() => setActif(i)}
            className={cn(
              "min-h-10 rounded-full px-4 text-[0.92rem] font-semibold transition-colors duration-200",
              i === actif ? "bg-encre text-papier" : "text-encre hover:bg-encre/[0.08]",
            )}
          >
            {o.titre}
          </button>
        ))}
      </div>
      {onglets.map((o, i) => (
        <div
          key={o.id}
          role="tabpanel"
          id={`${base}-p-${o.id}`}
          aria-labelledby={`${base}-t-${o.id}`}
          hidden={i !== actif}
          tabIndex={0}
          className="mt-5 rounded-md"
        >
          {o.contenu}
        </div>
      ))}
    </div>
  );
}
