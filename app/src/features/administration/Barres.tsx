"use client";

import { useState } from "react";
import { cn } from "@/ui/cn";

export type Colonne = { cle: string; nom: string; court: string; valeurs: number[] };
export type Serie = { nom: string; fond: string };

/** Un plafond rond, pour que l'axe se lise sans calcul. */
function plafond(max: number) {
  if (max <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 5, 10].map((k) => k * p).find((x) => x >= max)!;
}

/** Barres verticales sur un seul axe. Toucher, survoler ou parcourir au clavier une colonne donne ses valeurs. */
export function Barres({ titre, colonnes, series, format }: { titre: string; colonnes: Colonne[]; series: Serie[]; format: (n: number) => string }) {
  const [vu, setVu] = useState<number | null>(null);
  const haut = plafond(Math.max(0, ...colonnes.flatMap((c) => c.valeurs))), dernier = colonnes.length - 1, pas = Math.ceil(colonnes.length / 5);
  const vide = colonnes.every((x) => x.valeurs.every((v) => !v));
  const c = vu === null ? null : colonnes[vu];
  return (
    <figure aria-label={titre}>
      {series.length > 1 && <ul className="mb-3 flex gap-5">{series.map((s) => <li key={s.nom} className="flex items-center gap-2"><span aria-hidden className={cn("size-3 rounded-[3px]", s.fond)} />{s.nom}</li>)}</ul>}
      <p aria-live="polite" className="min-h-7 text-[1.02rem]">{c ? <><span className="text-taupe">{c.nom}&nbsp;: </span><strong className="chiffres font-medium">{series.map((s, i) => `${format(c.valeurs[i])}${series.length > 1 ? ` ${s.nom.toLowerCase()}` : ""}`).join(", ")}</strong></> : <span className="text-taupe">{vide ? "Rien sur cette période." : "Touchez une barre pour voir son chiffre."}</span>}</p>
      <div className="relative mt-2 h-52" onPointerLeave={() => setVu(null)}>
        {[1, 0.5, 0].map((k) => <div key={k} aria-hidden className="absolute inset-x-0 border-t border-filet" style={{ bottom: `${k * 100}%` }}>{k > 0 && <span className="chiffres absolute top-1 left-0 text-[0.82rem] text-taupe">{format(haut * k)}</span>}</div>)}
        <div className="absolute inset-0 flex">
          {colonnes.map((x, i) => (
            <button key={x.cle} type="button" aria-label={`${x.nom} : ${series.map((s, k) => `${format(x.valeurs[k])}${series.length > 1 ? ` ${s.nom.toLowerCase()}` : ""}`).join(", ")}`}
              onPointerEnter={() => setVu(i)} onFocus={() => setVu(i)} onBlur={() => setVu(null)} onClick={() => setVu(i)}
              className={cn("flex h-full min-w-0 flex-1 cursor-pointer items-end justify-center gap-0.5 px-px focus-visible:outline-offset-0", vu === i && "bg-azur/70")}>
              {x.valeurs.map((v, k) => <span key={k} aria-hidden className={cn("w-full max-w-6 rounded-t-[4px]", series[k].fond)} style={{ height: v ? `max(3px, ${(v / haut) * 100}%)` : 0 }} />)}
            </button>
          ))}
        </div>
      </div>
      <div aria-hidden className="mt-1.5 flex text-[0.82rem] text-taupe">{colonnes.map((x, i) => <span key={x.cle} className="relative h-5 min-w-0 flex-1">{(dernier - i) % pas === 0 && <span className={cn("absolute whitespace-nowrap", i === dernier && colonnes.length > 14 ? "right-0" : "left-1/2 -translate-x-1/2")}>{x.court}</span>}</span>)}</div>
    </figure>
  );
}
