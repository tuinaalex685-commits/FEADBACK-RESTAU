"use client";

import { useRouter } from "next/navigation";
import { cadre, titrePage } from "@/features/site/base";
import { FormulaireCompte } from "@/features/visite/FormulaireCompte";
import { cn } from "@/ui/cn";

export function Connexion() {
  const router = useRouter();
  return (
    <div className="min-h-svh bg-bleu text-white">
      <div className={cn(cadre, "grid gap-x-16 pt-28 pb-20 lg:grid-cols-2 lg:pt-40")}>
        <div>
          <h1 className={titrePage}>Vos repas rapportent</h1>
          <p className="mt-5 max-w-[36ch] text-xl font-normal">Chaque visite ajoute des points, quel que soit votre avis. Ils donnent droit à des plats offerts, restaurant par restaurant.</p>
        </div>
        <FormulaireCompte onConnecte={() => { window.scrollTo(0, 0); router.refresh(); }} />
      </div>
    </div>
  );
}
