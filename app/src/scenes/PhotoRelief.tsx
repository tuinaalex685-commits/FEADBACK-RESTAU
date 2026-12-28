"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/ui/cn";
import { peutAnimer3D, quandLibre } from "./capacite";

/** Photo qui prend du relief sous le doigt. L'image normale est toujours là : l'effet vient par-dessus, après. */
export function PhotoRelief({ src, alt, sizes, className }: { src: string; alt: string; sizes: string; className?: string }) {
  const hote = useRef<HTMLDivElement>(null);
  const [prete, setPrete] = useState(false);

  useEffect(() => {
    let arreter: (() => void) | undefined;
    let annule = false;
    const annulerAttente = quandLibre(async () => {
      if (annule || !hote.current || !peutAnimer3D()) return;
      try {
        const { demarrerRelief } = await import("./relief");
        if (annule || !hote.current) return;
        const stop = await demarrerRelief(hote.current, src, () => setPrete(true));
        if (annule) stop();
        else arreter = stop;
      } catch {
        // L'image fixe reste en place.
      }
    });
    return () => {
      annule = true;
      annulerAttente();
      arreter?.();
      setPrete(false);
    };
  }, [src]);

  return (
    <div className={cn("relative overflow-hidden bg-encre", className)}>
      <Image src={src} alt={alt} fill sizes={sizes} quality={70} preload className="object-cover" />
      <div ref={hote} className={cn("absolute inset-0 transition-opacity duration-700", prete ? "opacity-100" : "opacity-0")} />
    </div>
  );
}
