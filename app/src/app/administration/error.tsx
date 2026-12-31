"use client";

import { bouton } from "@/features/site/base";

export default function Erreur({ reset }: { reset: () => void }) {
  return (
    <div className="grid justify-items-start gap-4 py-10">
      <h1 className="text-3xl">Cette partie n’a pas pu s’ouvrir</h1>
      <p className="text-lg">Rien n’est perdu. Vérifiez votre connexion, puis réessayez.</p>
      <button type="button" onClick={reset} className={`${bouton} bg-bleu text-white`}>Réessayer</button>
    </div>
  );
}
