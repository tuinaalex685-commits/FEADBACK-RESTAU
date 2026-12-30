"use client";

import { useEffect } from "react";

/**
 * Met en couleur le repas demandé par l'adresse (…#plat-alloco). Le CSS `:target` ne suffit pas :
 * le navigateur ne le met pas à jour quand on arrive par un lien interne du site.
 */
export function RepasVise() {
  useEffect(() => {
    let vu: HTMLElement | null = null;
    const viser = () => {
      vu?.removeAttribute("data-vise");
      vu = location.hash.startsWith("#plat-") ? document.getElementById(location.hash.slice(1)) : null;
      vu?.setAttribute("data-vise", "");
    };
    viser();
    window.addEventListener("hashchange", viser);
    return () => window.removeEventListener("hashchange", viser);
  }, []);
  return null;
}
