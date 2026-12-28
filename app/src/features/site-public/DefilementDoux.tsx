"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

let instance: Lenis | null = null;

/** Bloque ou relâche le défilement (menu plein écran, recherche). */
export function bloquerDefilement(bloquer: boolean) {
  if (instance) {
    if (bloquer) instance.stop();
    else instance.start();
  }
  document.documentElement.style.overflow = bloquer ? "hidden" : "";
}

/**
 * Défilement avec une légère inertie. Coupé si l'utilisateur demande moins d'animations,
 * et sur les écrans tactiles où le défilement natif est déjà le plus juste.
 */
export function DefilementDoux() {
  const chemin = usePathname();

  useEffect(() => {
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tactile = window.matchMedia("(pointer: coarse)").matches;
    if (reduit || tactile) return;
    const lenis = new Lenis({ lerp: 0.1, anchors: { offset: -96 } });
    instance = lenis;
    let raf = 0;
    const boucle = (t: number) => {
      lenis.raf(t);
      raf = requestAnimationFrame(boucle);
    };
    raf = requestAnimationFrame(boucle);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      instance = null;
    };
  }, []);

  useEffect(() => {
    instance?.scrollTo(0, { immediate: true });
  }, [chemin]);

  return null;
}
