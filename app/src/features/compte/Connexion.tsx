"use client";

import { cadre } from "@/features/site/base";
import { useEtat } from "@/magasin/magasin";
import { FormulaireCompte } from "@/features/visite/FormulaireCompte";
import { cn } from "@/ui/cn";

export function Connexion({ titre, phrase }: { titre: string; phrase: string }) {
  const { recompenses } = useEtat();
  return (
    <div className="min-h-svh bg-bleu text-white">
      <div className={cn(cadre, "grid gap-x-16 pt-28 pb-20 lg:grid-cols-2 lg:pt-40")}>
        <div>
          <h1 className="titre-pub text-[clamp(3.1rem,14.5vw,7rem)] leading-[0.86]">{titre}</h1>
          <p className="mt-5 max-w-[36ch] text-xl font-semibold">{phrase}</p>
          <ul className="mt-8 hidden gap-3 text-lg lg:grid">
            {recompenses.filter((r) => r.actif && r.points > 0).map((r) => <li key={r.id}><strong className="mr-3 inline-block min-w-24 chiffres">{r.points} points</strong>{r.nom}</li>)}
          </ul>
        </div>
        <FormulaireCompte onConnecte={() => window.scrollTo(0, 0)} />
      </div>
    </div>
  );
}
