"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

/**
 * Chaque toucher répond tout de suite. Si la page met plus d'un instant à venir (connexion faible), un trait avance en haut
 * de l'écran : on sait que le doigt a été pris, on ne touche pas deux fois.
 */
export const Progression = () => <Suspense><Trait /></Suspense>;

function Trait() {
  const ici = `${usePathname()}?${useSearchParams()}`;
  const [parti, setParti] = useState<string | null>(null);
  useEffect(() => {
    const toucher = (ev: MouseEvent) => {
      const lien = ev.target instanceof Element ? ev.target.closest("a") : null;
      if (!lien?.href || lien.target || lien.hasAttribute("download") || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      const vers = new URL(lien.href);
      if (vers.origin === location.origin && vers.pathname + vers.search !== location.pathname + location.search) setParti(ici);
    };
    document.addEventListener("click", toucher, true);
    return () => document.removeEventListener("click", toucher, true);
  }, [ici]);
  // Arrivé dès que l'adresse change ; si rien ne vient, le trait s'efface plutôt que de promettre.
  useEffect(() => {
    if (parti === null) return;
    const fin = setTimeout(() => setParti(null), 12_000);
    return () => clearTimeout(fin);
  }, [parti]);
  return parti === ici ? <span role="status" className="attente"><span className="sr-only">La page arrive</span></span> : null;
}
