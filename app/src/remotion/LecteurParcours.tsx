"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { cn } from "@/ui/cn";

/**
 * Le lecteur Remotion n'est chargé qu'au besoin (import dynamique, sans rendu serveur).
 * En attendant, on affiche le rendu Blender fixe : même cadrage, donc pas de saut de mise en page.
 */
const Lecteur = dynamic(() => import("./LecteurInterne").then((m) => m.LecteurInterne), {
  ssr: false,
  loading: () => <AffichePosee />,
});

function AffichePosee() {
  return (
    <div className="absolute inset-x-0 top-[11.2%] h-[96.3%]">
      <Image src="/demo/3d/hero.webp" alt="" fill sizes="(min-width: 1024px) 40vw, 90vw" quality={70} className="object-contain" />
    </div>
  );
}

export function LecteurParcours({ className }: { className?: string }) {
  return (
    <div
      className={cn("relative aspect-[1080/1340] w-full", className)}
      role="img"
      aria-label="Animation : un ticket flotte au-dessus d'une assiette de galettes de mil. Trois étapes s'allument tour à tour : plat servi, QR remis, avis par plat."
    >
      <Lecteur />
    </div>
  );
}
