"use client";

import { useState } from "react";
import { entrer } from "@/features/compte/actions";
import { bouton } from "@/features/site/base";
import { Erreur, Ligne } from "@/features/site/Formulaire";
import { pluriel } from "@/features/site/format";
import { cn } from "@/ui/cn";
import type { Gain } from "./type";

/** Proposé APRÈS l'envoi, jamais avant. Les points viennent de la visite, pas de ce que dit l'avis. */
export function FormulaireCompte({ points = null, jeton, onConnecte }: { points?: number | null; jeton?: string; onConnecte: (gain: Gain | null) => void }) {
  const [ancien, setAncien] = useState(points === null);
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const envoyer = async () => {
    setErreur("");
    setEnvoi(true);
    const r = await entrer({ nouveau: !ancien, nom, email, motDePasse }, jeton).catch(() => ({ ok: false as const, erreur: "Pas de réponse. Vérifiez votre connexion et réessayez." }));
    if (r.ok) return onConnecte(r.valeur);
    setEnvoi(false);
    setErreur(r.erreur);
  };
  return (
    <form onSubmit={(ev) => { ev.preventDefault(); void envoyer(); }} className="mt-9 grid gap-5 rounded-bloc bg-white p-6 text-nuit sm:p-8">
      <div>
        <h2 className="text-[2rem]">{points !== null ? `Cette visite vaut ${pluriel(points, "point")}` : ancien ? "Me connecter" : "Créer mon compte"}</h2>
        <p className="mt-2 max-w-[44ch] text-lg">{points === null ? (ancien ? "Avec l’adresse donnée à la création du compte." : "Un nom, une adresse et un mot de passe suffisent.") : ancien ? "Connectez-vous, on les ajoute à votre compte." : "Créez un compte pour les garder. Ils donnent droit à des plats offerts."}</p>
      </div>
      {!ancien && <Ligne label="Nom affiché" aide="Il signera vos avis." value={nom} onChange={(ev) => setNom(ev.target.value)} minLength={2} maxLength={40} autoComplete="nickname" required />}
      <Ligne label="Adresse e-mail" aide="Elle reste privée." type="email" inputMode="email" autoComplete="email" value={email} onChange={(ev) => setEmail(ev.target.value)} maxLength={254} required />
      <Ligne label="Mot de passe" aide={ancien ? undefined : "8 caractères au moins."} type="password" autoComplete={ancien ? "current-password" : "new-password"} minLength={ancien ? undefined : 8} maxLength={72} value={motDePasse} onChange={(ev) => setMotDePasse(ev.target.value)} required />
      <Erreur>{erreur}</Erreur>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button type="submit" disabled={envoi} className={cn(bouton, "bg-nuit text-white")}>{envoi ? "Un instant…" : ancien ? "Me connecter" : points === null ? "Créer mon compte" : "Garder mes points"}</button>
        <button type="button" onClick={() => { setAncien(!ancien); setErreur(""); }} className="min-h-11 cursor-pointer px-2 font-medium underline">{ancien ? "Je n’ai pas de compte" : "J’ai déjà un compte"}</button>
      </div>
    </form>
  );
}
