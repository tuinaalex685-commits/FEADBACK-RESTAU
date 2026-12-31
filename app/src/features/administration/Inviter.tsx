"use client";

import { useState } from "react";
import { bouton } from "@/features/site/base";
import { cn } from "@/ui/cn";

/** Le même lien pour tous : le restaurant y crée son compte et sa page, puis attend l'activation. */
export function Inviter({ lien }: { lien: string }) {
  const [copie, setCopie] = useState(false);
  const message = `Bonjour, voici le lien pour créer la page de votre restaurant sur TablePulse : ${lien}`;
  return (
    <section className="mt-12 grid gap-4 rounded-tuile bg-azur p-5 sm:p-6">
      <div><h2 className="text-[1.5rem]">Inviter un restaurant</h2><p className="mt-1">Envoyez ce lien. Le restaurant crée son compte et sa page, puis vous l’activez ici.</p></div>
      <p className="font-medium break-all select-all">{lien}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void navigator.clipboard.writeText(lien).then(() => setCopie(true), () => setCopie(false))} className={cn(bouton, "bg-bleu text-white")}>{copie ? "Lien copié" : "Copier le lien"}</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-white text-nuit")}>Envoyer sur WhatsApp</a>
      </div>
    </section>
  );
}
