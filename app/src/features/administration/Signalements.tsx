"use client";

import Link from "next/link";
import { useState } from "react";
import { Tete, Vide } from "@/features/espace/base";
import { bouton, Photo } from "@/features/site/base";
import { Erreur, Ligne } from "@/features/site/Formulaire";
import { dateCourte } from "@/features/site/format";
import { useOperation } from "@/features/site/useOperation";
import { cn } from "@/ui/cn";
import { trancher } from "./actions";
import type { Signalement } from "./type";

const QUI = { visiteur: "Un visiteur", restaurant: "Le restaurant", auteur: "Son auteur conteste" };

export function Signalements({ liste }: { liste: Signalement[] }) {
  return (
    <>
      <Tete titre="Contenus signalés" phrase="Un avis négatif mais honnête reste en ligne. On retire les insultes, les mensonges évidents et les informations privées." />
      {liste.length === 0 ? <Vide>Aucun signalement à trancher.</Vide> : <ul className="grid gap-4">{liste.map((s) => <li key={s.id}><Un s={s} /></li>)}</ul>}
    </>
  );
}

function Un({ s }: { s: Signalement }) {
  const retire = s.contenu.moderation === "retire";
  const [demande, setDemande] = useState(false), [motif, setMotif] = useState(s.contenu.retrait ?? "");
  const { erreur, attente, faire } = useOperation();
  const decider = (garder: boolean) => faire(() => trancher(s.type, s.id, garder, garder ? "" : motif));
  return (
    <article className="grid gap-4 rounded-tuile border border-filet p-5">
      <p className="text-taupe">{s.type === "avis" ? "Avis" : "Photo"} {s.contenu.nom ? `de ${s.contenu.nom}` : "d’un client"} sur <Link href={`/r/${s.slug}`} prefetch={false} className="font-medium text-nuit">{s.restaurant}</Link>, le {dateCourte(s.contenu.le)}{retire && ". Déjà retiré du site"}</p>
      {s.contenu.photo && <span className="relative block h-56 w-44 overflow-hidden rounded-tuile"><Photo src={s.contenu.photo} alt="Photo signalée" sizes="176px" /></span>}
      <p className="max-w-[60ch] text-[1.2rem] break-words">{s.contenu.texte || "Sans commentaire."}</p>
      <ul className="grid gap-1 rounded-tuile bg-azur px-4 py-3">{s.motifs.map((m, i) => <li key={i} className="break-words"><span className="font-medium">{QUI[m.origine]}&nbsp;: </span>{m.motif}</li>)}</ul>
      {demande ? (
        <form onSubmit={(ev) => { ev.preventDefault(); decider(false); }} className="grid max-w-lg gap-3">
          <Ligne label="Raison du retrait" aide="Son auteur la lira." required minLength={3} maxLength={200} autoFocus value={motif} onChange={(ev) => setMotif(ev.target.value)} />
          <div className="flex flex-wrap gap-2"><button disabled={attente} className={cn(bouton, "bg-bissap text-white")}>{attente ? "Un instant…" : retire ? "Confirmer le retrait" : "Retirer du site"}</button><button type="button" onClick={() => setDemande(false)} className="min-h-13 cursor-pointer px-3 font-medium underline">Annuler</button></div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={attente} onClick={() => decider(true)} className={cn(bouton, "bg-bleu text-white")}>{attente ? "Un instant…" : retire ? "Remettre en ligne" : "Garder en ligne"}</button>
          <button type="button" onClick={() => setDemande(true)} className={cn(bouton, "bg-bissap-pale text-bissap")}>{retire ? "Laisser retiré" : "Retirer"}</button>
        </div>
      )}
      <Erreur>{erreur}</Erreur>
    </article>
  );
}
