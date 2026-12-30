import type { ReactNode } from "react";
import { ChampRecherche } from "@/features/plateforme/ChampRecherche";
import { Titre } from "@/features/site/base";

/** Le champ reste en place quand la liste change dessous : on tape sans jamais perdre le curseur. */
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <Titre ton="orange" photo="/ambiance/assiette.jpg" suite={<ChampRecherche base="/repas" garder={["ville", "tri"]} etiquette="Chercher un repas" invite="Poulet, tô, alloco…" className="mt-5" />}>On mange quoi ?</Titre>
      {children}
    </>
  );
}
