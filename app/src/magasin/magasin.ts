"use client";

import { useSyncExternalStore } from "react";
import { DATE_CONSTRUCTION, etatInitial } from "@/demo/generer";
import { installation } from "@/installation";
import type { Etat } from "./type";

/**
 * Magasin de la version de présentation : un seul état, gardé dans le navigateur et partagé entre ses onglets.
 * Les écrans lisent avec useEtat() et n'écrivent que par `actions.ts`. Le back-end remplacera ce fichier.
 */
const CLE = `tp:${installation.id}:v1`;
const etatConstruction = etatInitial(installation, DATE_CONSTRUCTION);

let courant: Etat | null = null;
const abonnes = new Set<() => void>();
const prevenir = () => abonnes.forEach((f) => f());

function charger(): Etat {
  try {
    const brut = localStorage.getItem(CLE);
    if (brut) {
      const e = JSON.parse(brut) as Etat;
      if (e.version === 1 && Array.isArray(e.avis)) return e;
    }
  } catch {
    // Stockage bloqué ou illisible : on repart des données de démonstration.
  }
  return etatInitial(installation, new Date().toISOString());
}

export function lireEtat(): Etat {
  return (courant ??= charger());
}

export class StockagePlein extends Error {}

/** Applique une modification. Si le navigateur refuse d'enregistrer, rien n'est changé à l'écran. */
export function muter(f: (e: Etat) => Etat) {
  const suivant = f(lireEtat());
  try {
    localStorage.setItem(CLE, JSON.stringify(suivant));
  } catch (err) {
    if (err instanceof DOMException && err.name === "QuotaExceededError") throw new StockagePlein();
    // Navigation privée stricte : on continue en mémoire, le temps de la visite.
  }
  courant = suivant;
  prevenir();
}

export function reinitialiser() {
  try {
    localStorage.removeItem(CLE);
  } catch {}
  courant = null;
  prevenir();
}

function abonner(f: () => void) {
  abonnes.add(f);
  const autreOnglet = (ev: StorageEvent) => {
    if (ev.key === CLE || ev.key === null) {
      courant = null;
      f();
    }
  };
  window.addEventListener("storage", autreOnglet);
  return () => {
    abonnes.delete(f);
    window.removeEventListener("storage", autreOnglet);
  };
}

export const useEtat = () => useSyncExternalStore(abonner, lireEtat, () => etatConstruction);

const rien = () => () => {};
/** false pendant le tout premier affichage : les écrans privés attendent de savoir qui est connecté. */
export const usePret = () => useSyncExternalStore(rien, () => true, () => false);

/* Horloge partagée : avance à la minute, la même pour tout l'écran. */
let heure = "";
const actuelle = () => new Date(Math.floor(Date.now() / 60_000) * 60_000).toISOString();
function abonnerHorloge(f: () => void) {
  const id = setInterval(() => {
    heure = actuelle();
    f();
  }, 30_000);
  return () => clearInterval(id);
}
export const useMaintenant = () => useSyncExternalStore(abonnerHorloge, () => (heure ||= actuelle()), () => DATE_CONSTRUCTION);
