"use client";

import { useState, useTransition } from "react";

/** Lance une opération et garde son refus à l'écran. */
export function useOperation() {
  const [erreur, setErreur] = useState("");
  const [attente, lancer] = useTransition();
  const faire = (f: () => Promise<{ ok: true } | { ok: false; erreur: string }>, apres?: () => void) => lancer(async () => {
    setErreur("");
    const r = await f().catch(() => ({ ok: false as const, erreur: "Pas de réponse. Vérifiez votre connexion et réessayez." }));
    if (r.ok) apres?.();
    else setErreur(r.erreur);
  });
  return { erreur, attente, faire };
}
