"use client";

import { useState, type ReactNode } from "react";
import type { Resultat } from "@/donnees/ecrire";
import { bouton } from "@/features/site/base";
import { Erreur, Ligne, saisie, Zone } from "@/features/site/Formulaire";
import { useOperation } from "@/features/site/useOperation";
import { cn } from "@/ui/cn";

export type SaisieAcces = { nouveau: boolean; nom: string; email: string; motDePasse: string };

/** Le formulaire d'entrée, le même pour un client et pour un restaurant. `nom` : ce qu'on demande en plus à la création. */
export function Acces({ titres, phrases, nom: demandeNom, nouveau: depart = false, onEntrer, onFait, children }: {
  titres: { ancien: string; nouveau: string }; phrases: { ancien: string; nouveau: string }; nom?: { label: string; aide: string }; nouveau?: boolean;
  onEntrer: (s: SaisieAcces) => Promise<Resultat<unknown>>; onFait: () => void; children?: ReactNode;
}) {
  const [nouveau, setNouveau] = useState(depart);
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [visible, setVisible] = useState(false);
  const [entre, setEntre] = useState(false);
  const { erreur, attente, faire } = useOperation();
  const cle = nouveau ? "nouveau" : "ancien", occupe = attente || entre;
  return (
    <div className="w-full max-w-md text-nuit">
      <h1 className="titre-pub text-[clamp(2.1rem,8vw,2.9rem)] leading-[1.05]">{titres[cle]}</h1>
      <p className="mt-3 text-[1.08rem] text-taupe">{phrases[cle]}</p>
      <div role="group" aria-label="Avez-vous déjà un compte ?" className="mt-7 grid grid-cols-2 rounded-full bg-azur p-1">
        {([[false, "Me connecter"], [true, "Créer un compte"]] as const).map(([n, mot]) => (
          <button key={mot} type="button" aria-pressed={nouveau === n} onClick={() => setNouveau(n)} className="min-h-12 cursor-pointer rounded-full font-medium transition-colors aria-pressed:bg-nuit aria-pressed:text-white">{mot}</button>
        ))}
      </div>
      <form className="mt-7 grid gap-5" onSubmit={(ev) => { ev.preventDefault(); faire(() => onEntrer({ nouveau, nom, email, motDePasse }), () => { setEntre(true); delete document.documentElement.dataset.bienvenue; onFait(); }); }}>
        {nouveau && demandeNom && <Ligne {...demandeNom} value={nom} onChange={(ev) => setNom(ev.target.value)} minLength={2} maxLength={40} autoComplete="nickname" required />}
        <Ligne label="Adresse e-mail" type="email" inputMode="email" autoComplete="email" value={email} onChange={(ev) => setEmail(ev.target.value)} maxLength={254} required />
        <Zone label="Mot de passe" aide={nouveau ? "8 caractères au moins." : undefined}>
          {(id, aide) => (
            <span className="relative block">
              <input id={id} aria-describedby={aide} type={visible ? "text" : "password"} autoComplete={nouveau ? "new-password" : "current-password"} minLength={nouveau ? 8 : undefined} maxLength={72} value={motDePasse} onChange={(ev) => setMotDePasse(ev.target.value)} required className={cn(saisie, "h-13 pr-24")} />
              <button type="button" aria-pressed={visible} onClick={() => setVisible(!visible)} className="absolute inset-y-0 right-1.5 cursor-pointer px-3 font-medium text-bleu">{visible ? "Cacher" : "Voir"}<span className="sr-only"> le mot de passe</span></button>
            </span>
          )}
        </Zone>
        <Erreur>{erreur}</Erreur>
        <button type="submit" disabled={occupe} className={cn(bouton, "w-full bg-bleu text-lg text-white")}>{occupe ? "Un instant…" : nouveau ? "Créer mon compte" : "Me connecter"}</button>
      </form>
      {children}
    </div>
  );
}

/** L'écran d'entrée : le formulaire d'un côté, une photo de l'autre sur ordinateur. */
export const EcranAcces = ({ photo, entete, children }: { photo: ReactNode; entete?: ReactNode; children: ReactNode }) => (
  <div className="grid min-h-svh bg-white lg:grid-cols-2">
    <div className="flex flex-col px-5 sm:px-10">{entete}<div className="mx-auto grid w-full flex-1 content-center justify-items-center py-10">{children}</div></div>
    <div className="relative hidden bg-bleu lg:block">{photo}</div>
  </div>
);
