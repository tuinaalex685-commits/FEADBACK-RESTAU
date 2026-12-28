"use client";

import { useId, useState } from "react";
import { cn } from "./cn";
import { IconEtoile } from "./icons";

const libelles = ["Décevant", "Moyen", "Bien", "Très bien", "Excellent"];

/**
 * Note de 1 à 5 pour un plat. Groupe de boutons radio natifs :
 * flèches du clavier, lecteur d'écran et formulaires fonctionnent sans code en plus.
 */
export function Notation({
  plat,
  name,
  valeurInitiale = 0,
  onChange,
}: {
  plat: string;
  name: string;
  valeurInitiale?: number;
  onChange?: (note: number) => void;
}) {
  const [note, setNote] = useState(valeurInitiale);
  const [survol, setSurvol] = useState(0);
  const id = useId();
  const affichee = survol || note;

  return (
    <fieldset className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
      <legend className="sr-only">Votre note pour {plat}</legend>
      <span aria-hidden="true" className="font-semibold">{plat}</span>
      <div className="flex items-center gap-3">
        <div className="flex" onMouseLeave={() => setSurvol(0)}>
          {libelles.map((libelle, i) => {
            const valeur = i + 1;
            const active = valeur <= affichee;
            return (
              <label
                key={valeur}
                htmlFor={`${id}-${valeur}`}
                onMouseEnter={() => setSurvol(valeur)}
                className="cursor-pointer p-1 has-focus-visible:rounded-md has-focus-visible:outline-3 has-focus-visible:outline-encre"
              >
                <input
                  id={`${id}-${valeur}`}
                  type="radio"
                  name={name}
                  value={valeur}
                  checked={note === valeur}
                  onChange={() => {
                    setNote(valeur);
                    onChange?.(valeur);
                  }}
                  className="sr-only"
                />
                <span className="sr-only">{`${valeur} sur 5, ${libelle}`}</span>
                <IconEtoile
                  size={30}
                  plein={active}
                  className={cn(
                    "transition-[color,transform] duration-150 ease-(--ease-sortie)",
                    active ? "text-mangue [stroke:var(--color-encre)]" : "text-taupe",
                    valeur === survol && "scale-110",
                  )}
                />
              </label>
            );
          })}
        </div>
        <span className="w-[5.5rem] text-sm text-taupe" aria-live="polite">
          {affichee ? libelles[affichee - 1] : "Pas noté"}
        </span>
      </div>
    </fieldset>
  );
}
