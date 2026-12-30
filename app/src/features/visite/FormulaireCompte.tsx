"use client";

import { useState } from "react";
import { bouton } from "@/features/site/base";
import { Erreur, Ligne, Telephone } from "@/features/site/Formulaire";
import { pluriel } from "@/features/site/format";
import { creerCompte, seConnecter, soldePoints } from "@/magasin/actions";
import { lireEtat } from "@/magasin/magasin";
import { cn } from "@/ui/cn";

/** Proposé APRÈS l'envoi, jamais avant. Les points viennent de la visite, pas de ce que dit l'avis. */
export function FormulaireCompte({ points = null, onConnecte }: { points?: number | null; onConnecte: (pointsGagnes: number) => void }) {
  const [ancien, setAncien] = useState(points === null);
  const [nom, setNom] = useState("");
  const [tel, setTel] = useState("");
  const [erreur, setErreur] = useState("");
  const envoyer = async () => {
    if (ancien) {
      const avant = new Map(lireEtat().clients.map((c) => [c.id, soldePoints(lireEtat(), c.id)]));
      const r = await seConnecter(tel);
      if (!r.ok) return setErreur(r.erreur);
      return onConnecte(soldePoints(lireEtat(), r.valeur) - (avant.get(r.valeur) ?? 0));
    }
    const r = await creerCompte(nom, tel);
    if (!r.ok) return setErreur(r.erreur);
    onConnecte(r.valeur.points);
  };
  return (
    <form onSubmit={(ev) => { ev.preventDefault(); void envoyer(); }} className="mt-9 grid gap-5 rounded-bloc bg-white p-6 text-nuit sm:p-8">
      <div>
        <h2 className="text-[2rem]">{points !== null ? `Cette visite vaut ${pluriel(points, "point")}` : ancien ? "Me connecter" : "Créer mon compte"}</h2>
        <p className="mt-2 max-w-[44ch] text-lg">{points === null ? (ancien ? "Avec le numéro donné à la création du compte." : "Un nom et un numéro suffisent.") : ancien ? "Entrez votre numéro, on les ajoute à votre compte." : "Créez un compte pour les garder. Ils donnent droit à des plats offerts."}</p>
      </div>
      {!ancien && <Ligne label="Nom affiché" value={nom} onChange={(ev) => setNom(ev.target.value)} maxLength={30} autoComplete="name" required />}
      <Telephone value={tel} onChange={(ev) => setTel(ev.target.value)} />
      <Erreur>{erreur}</Erreur>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button type="submit" className={cn(bouton, "bg-nuit text-white")}>{ancien ? "Me connecter" : points === null ? "Créer mon compte" : "Garder mes points"}</button>
        <button type="button" onClick={() => { setAncien(!ancien); setErreur(""); }} className="min-h-11 cursor-pointer px-2 font-medium underline">{ancien ? "Je n’ai pas de compte" : "J’ai déjà un compte"}</button>
      </div>
    </form>
  );
}
