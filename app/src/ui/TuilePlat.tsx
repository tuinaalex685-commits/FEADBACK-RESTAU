"use client";

import { cn } from "./cn";
import { IconMoins, IconPlus } from "./icons";

/**
 * Tuile de saisie serveur (lot 5) : un toucher sélectionne le plat,
 * la tuile passe à l'encre, puis − / + règlent la quantité.
 */
export function TuilePlat({
  plat,
  categorie,
  quantite,
  onChange,
}: {
  plat: string;
  categorie: string;
  quantite: number;
  onChange: (q: number) => void;
}) {
  const choisi = quantite > 0;
  return (
    <div
      className={cn(
        "relative flex min-h-[6.5rem] flex-col justify-between rounded-(--radius-tuile) p-4 transition-colors duration-200 ease-(--ease-sortie)",
        choisi ? "bg-encre text-papier" : "bg-papier text-encre ring-[1.5px] ring-inset ring-filet hover:ring-encre",
      )}
    >
      <button
        type="button"
        aria-pressed={choisi}
        onClick={() => onChange(choisi ? 0 : 1)}
        className="absolute inset-0 rounded-(--radius-tuile)"
      >
        <span className="sr-only">{choisi ? `Retirer ${plat}` : `Ajouter ${plat}`}</span>
      </button>
      <div className="pointer-events-none">
        <p className={cn("text-[0.78rem]", choisi ? "text-papier/70" : "text-taupe")}>{categorie}</p>
        <p className="mt-0.5 text-[1.02rem] font-bold leading-tight">{plat}</p>
      </div>
      {choisi ? (
        <div className="relative mt-3 flex items-center gap-2 self-end">
          <button
            type="button"
            onClick={() => onChange(quantite - 1)}
            className="grid size-9 place-items-center rounded-full bg-papier/15 hover:bg-papier/25"
            aria-label={`Une portion de moins de ${plat}`}
          >
            <IconMoins size={18} />
          </button>
          <span className="min-w-6 text-center font-data text-lg font-semibold chiffres" aria-live="polite">
            {quantite}
          </span>
          <button
            type="button"
            onClick={() => onChange(quantite + 1)}
            className="grid size-9 place-items-center rounded-full bg-mangue text-encre hover:bg-[#ffc21a]"
            aria-label={`Une portion de plus de ${plat}`}
          >
            <IconPlus size={18} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
