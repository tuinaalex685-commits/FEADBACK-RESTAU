"use client";

import { useState } from "react";
import { bouton } from "@/features/site/base";
import { Erreur, Ligne } from "@/features/site/Formulaire";
import { dateCourte, heureDe } from "@/features/site/format";
import { useOperation } from "@/features/site/useOperation";
import { cn } from "@/ui/cn";
import { suivreMessage } from "./actions";
import { VoletsAvis } from "./Avis";
import { Tete, Vide } from "./base";
import type { Espace, Message } from "./type";

const ETATS = { nouveau: ["Nouveau", "bg-orange"], en_cours: ["En cours", "bg-jaune"], traite: ["Réglé", "bg-azur"] } as const;

export function Messages({ e, messages }: { e: Espace; messages: Message[] }) {
  return (
    <>
      <Tete titre="Messages privés" phrase="Ce que vos clients vous disent sans le rendre public. Vous seul pouvez les lire." />
      <VoletsAvis e={e} actif="/mon-restaurant/messages" />
      {messages.length === 0 ? <Vide>Aucun message pour l’instant.</Vide> : <ul className="divide-y divide-filet">{messages.map((m) => <li key={m.id} className="py-6 first:pt-0"><UnMessage m={m} /></li>)}</ul>}
    </>
  );
}

function UnMessage({ m }: { m: Message }) {
  const [note, setNote] = useState("");
  const { erreur, attente, faire } = useOperation();
  const passer = (statut: Message["statut"]) => faire(() => suivreMessage(m.id, statut, note), () => setNote(""));
  const [mot, fond] = ETATS[m.statut];
  return (
    <article className="max-w-3xl">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className={cn("rounded-full px-3 py-0.5 text-[0.92rem] font-medium", fond)}>{mot}</span><span className="text-taupe">Table {m.table}, {dateCourte(m.le)} à {heureDe(m.le)}</span></p>
      <h2 className="mt-2 text-[1.2rem]">{m.sujet}</h2>
      <p className="mt-1 text-[1.1rem] break-words whitespace-pre-line">{m.message}</p>
      {m.contact && <p className="mt-2">Pour lui répondre&nbsp;: <strong className="font-medium break-all">{m.contact}</strong></p>}
      {m.suivi.length > 0 && <ul className="mt-3 border-l-3 border-jaune pl-4">{m.suivi.map((s, i) => <li key={i} className="break-words">{s.texte} <span className="text-taupe">({dateCourte(s.le)})</span></li>)}</ul>}
      {m.statut !== "traite" ? (
        <form className="mt-4 grid gap-3" onSubmit={(ev) => { ev.preventDefault(); passer("traite"); }}>
          <Ligne label="Note pour vous" aide="Facultatif. Le client ne la voit pas." value={note} onChange={(ev) => setNote(ev.target.value)} maxLength={300} autoComplete="off" />
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={attente} className={cn(bouton, "bg-bleu text-white")}>C’est réglé</button>
            {m.statut === "nouveau" && <button type="button" disabled={attente} onClick={() => passer("en_cours")} className={cn(bouton, "bg-azur text-nuit")}>Je m’en occupe</button>}
          </div>
        </form>
      ) : <button type="button" disabled={attente} onClick={() => passer("en_cours")} className="mt-2 min-h-11 cursor-pointer underline">Rouvrir</button>}
      <div className="mt-2"><Erreur>{erreur}</Erreur></div>
    </article>
  );
}
