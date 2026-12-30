"use client";

import { useState, type RefObject } from "react";
import { bouton } from "@/features/site/base";
import { choix, Erreur, Ligne, saisie, Zone } from "@/features/site/Formulaire";
import { cn } from "@/ui/cn";
import { prevenirDirection } from "./actions";

const SUJETS = ["Attente", "Plat", "Accueil", "Addition", "Propreté", "Autre"];

export function FormulaireSignalement({ jeton, titre, onEnvoye }: { jeton: string; titre: RefObject<HTMLHeadingElement | null>; onEnvoye: () => void }) {
  const [sujet, setSujet] = useState(SUJETS[0]);
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const envoyer = async () => {
    setEnvoi(true);
    const r = await prevenirDirection(jeton, { sujet, message, contact }).catch(() => ({ ok: false as const, erreur: "Pas de réponse. Vérifiez votre connexion et réessayez." }));
    if (r.ok) return onEnvoye();
    setEnvoi(false);
    setErreur(r.erreur);
  };
  return (
    <form onSubmit={(ev) => { ev.preventDefault(); void envoyer(); }}>
      <h1 ref={titre} tabIndex={-1} className="titre-pub text-[clamp(2rem,8vw,3.25rem)] leading-[1.05] outline-none">Qu’est-ce qui n’allait pas&nbsp;?</h1>
      <p className="mt-4 max-w-[44ch] text-xl font-normal">Ce message n’est jamais publié. Seule la direction le lit.</p>
      <div className="mt-8 grid gap-8">
        <fieldset>
          <legend className="mb-2.5 text-lg font-medium">Le sujet</legend>
          <div className="flex flex-wrap gap-2">
            {SUJETS.map((s) => <label key={s} className={cn(choix, "bg-white")}><input type="radio" name="sujet" className="sr-only" checked={sujet === s} onChange={() => setSujet(s)} />{s}</label>)}
          </div>
        </fieldset>
        <Zone label="Ce qui s’est passé">{(id) => <textarea id={id} rows={5} maxLength={1000} required value={message} onChange={(ev) => setMessage(ev.target.value)} className={cn(saisie, "resize-none py-3.5")} />}</Zone>
        <Ligne label="Un contact, si vous voulez une réponse" aide="Téléphone ou adresse e-mail, facultatif." value={contact} onChange={(ev) => setContact(ev.target.value)} maxLength={80} />
        <Erreur>{erreur}</Erreur>
        <button type="submit" disabled={envoi} className={cn(bouton, "w-full bg-nuit text-white sm:w-fit sm:px-12")}>Prévenir la direction</button>
      </div>
    </form>
  );
}
