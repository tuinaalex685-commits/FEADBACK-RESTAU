"use client";

import { bouton } from "@/features/site/base";

export default function Erreur({ reset }: { reset: () => void }) {
  return (
    <div className="grid min-h-[80svh] place-content-center gap-6 bg-jaune px-5 pt-24 text-center">
      <h1 className="titre-pub text-5xl">La page n’a pas pu s’ouvrir</h1>
      <p className="mx-auto max-w-[36ch] text-xl font-semibold">Vérifiez votre connexion, puis réessayez.</p>
      <button type="button" onClick={reset} className={`${bouton} mx-auto bg-nuit text-white`}>Réessayer</button>
    </div>
  );
}
