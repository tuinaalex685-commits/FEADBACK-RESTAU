import type { ReactNode } from "react";
import { ChampRecherche } from "@/features/plateforme/ChampRecherche";
import { cadre, Titre } from "@/features/site/base";
import { cn } from "@/ui/cn";

/** Le champ reste en place quand la liste change dessous : on tape sans jamais perdre le curseur. */
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <Titre ton="bleu" photo="/ambiance/table.jpg" phrase="Au Burkina Faso : leur menu, leurs prix, et l’avis de ceux qui y ont mangé.">On va où ?</Titre>
      <div className="bg-azur">
        <div className={cn(cadre, "pt-7 lg:pt-9")}><ChampRecherche base="/restaurants" etiquette="Chercher un restaurant, un quartier ou une ville" invite="Un nom, un quartier, une ville" /></div>
        {children}
      </div>
    </>
  );
}
