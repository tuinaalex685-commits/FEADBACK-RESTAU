"use client";

import { useSyncExternalStore } from "react";

/**
 * Les « j'aime » restent sur l'appareil tant que la base n'a pas de table pour eux (étape 3).
 * Aucun total n'est donc affiché : on ne montre pas un chiffre qu'on n'a pas.
 */
const CLE = "tp-aimes";
const abonnes = new Set<() => void>();
const lire = () => { try { return localStorage.getItem(CLE) ?? ""; } catch { return ""; } };
const suivre = (f: () => void) => {
  abonnes.add(f);
  window.addEventListener("storage", f);
  return () => { abonnes.delete(f); window.removeEventListener("storage", f); };
};

export function useAime(id: string) {
  const ids = useSyncExternalStore(suivre, lire, () => "").split(" ").filter(Boolean);
  const aime = ids.includes(id);
  const mettre = (oui: boolean) => {
    if (oui === aime) return;
    try { localStorage.setItem(CLE, (oui ? [...ids, id].slice(-500) : ids.filter((x) => x !== id)).join(" ")); } catch { /* navigation privée : rien à garder */ }
    abonnes.forEach((f) => f());
  };
  return [aime, mettre] as const;
}
