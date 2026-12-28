"use client";

import { useState } from "react";
import { bouton } from "@/features/site/base";
import { cn } from "@/ui/cn";

/** Une suppression se confirme sur place, en disant ce qui disparaît. */
export function Confirmer({ action, question, oui, onOui }: { action: string; question: string; oui: string; onOui: () => void }) {
  const [demande, setDemande] = useState(false);
  if (!demande) return <button type="button" onClick={() => setDemande(true)} className="min-h-11 cursor-pointer font-semibold text-bissap underline">{action}</button>;
  return (
    <div role="group" aria-label={action} className="rounded-tuile bg-bissap-pale p-4">
      <p className="font-semibold">{question}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={onOui} className={cn(bouton, "bg-bissap text-white")}>{oui}</button>
        <button type="button" autoFocus onClick={() => setDemande(false)} className="min-h-13 cursor-pointer px-3 font-bold underline">Garder</button>
      </div>
    </div>
  );
}
