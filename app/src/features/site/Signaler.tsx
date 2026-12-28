"use client";

import { useState } from "react";
import { MOTIFS_RETRAIT } from "@/domain/appreciations";
import { signalerContenu } from "@/magasin/actions";
import { cn } from "@/ui/cn";
import { Tiroir } from "@/ui/Tiroir";
import { bouton } from "./base";

/** Signaler un contenu public à l'équipe. Un avis négatif n'est pas un motif : la liste est fermée. */
export function Signaler({ type, id, clair }: { type: "avis" | "story"; id: string; clair?: boolean }) {
  const [ouvert, setOuvert] = useState(false);
  const [motif, setMotif] = useState<string>("");
  const [etat, setEtat] = useState<"choix" | "envoye" | "erreur">("choix");
  const envoyer = async () => {
    const r = await signalerContenu(type, id, motif);
    setEtat(r.ok ? "envoye" : "erreur");
  };
  return (
    <>
      <button type="button" onClick={() => { setEtat("choix"); setMotif(""); setOuvert(true); }} className={cn("min-h-11 cursor-pointer text-[0.9rem] underline", clair ? "text-white/85" : "text-taupe")}>Signaler</button>
      {ouvert && (
        <Tiroir ouvert onFermer={() => setOuvert(false)} titre={etat === "envoye" ? "C’est transmis" : "Que se passe-t-il ?"}>
          {etat === "envoye" ? (
            <p role="status">L’équipe va regarder ce contenu. S’il ne respecte pas les règles, il sera retiré.</p>
          ) : (
            <form onSubmit={(ev) => { ev.preventDefault(); void envoyer(); }} className="grid gap-5">
              <fieldset className="grid gap-1">
                <legend className="sr-only">Motif</legend>
                {MOTIFS_RETRAIT.map((m) => (
                  <label key={m} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-tuile px-3 font-semibold has-checked:bg-jaune">
                    <input type="radio" name="motif" value={m} checked={motif === m} onChange={() => setMotif(m)} className="size-5 accent-nuit" />
                    {m}
                  </label>
                ))}
              </fieldset>
              {etat === "erreur" && <p role="alert" className="font-semibold text-bissap">L’envoi n’a pas marché. Réessayez.</p>}
              <button type="submit" disabled={!motif} className={cn(bouton, "bg-nuit text-white")}>Signaler à l’équipe</button>
            </form>
          )}
        </Tiroir>
      )}
    </>
  );
}
