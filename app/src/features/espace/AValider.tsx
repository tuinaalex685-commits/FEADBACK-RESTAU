"use client";

import Link from "next/link";
import { useState } from "react";
import { bouton } from "@/features/site/base";
import { Erreur } from "@/features/site/Formulaire";
import { dateCourte, pluriel, telephoneLisible } from "@/features/site/format";
import { useOperation } from "@/features/site/useOperation";
import { cn } from "@/ui/cn";
import { validerRestaurant } from "./actions";
import type { AValider } from "./type";

const ETATS = { en_attente: "En attente", essai: "En essai", actif: "Abonné", expire: "Terminé", suspendu: "Suspendu" };

export function AValiderListe({ restaurants, lien }: { restaurants: AValider[]; lien: string }) {
  const attend = restaurants.filter((r) => r.statut === "en_attente"), autres = restaurants.filter((r) => r.statut !== "en_attente");
  return (
    <main className="mx-auto max-w-3xl px-5 py-10 text-nuit">
      <Link href="/" className="inline-flex min-h-11 items-center font-medium">TablePulse</Link>
      <h1 className="titre-pub mt-2 text-[2.4rem]">Restaurants</h1>
      <Inviter lien={lien} />
      <h2 className="mt-12 text-[1.6rem]">À activer</h2>
      {attend.length === 0 && <p className="mt-3 text-lg">Personne n’attend.</p>}
      <ul className="mt-4 divide-y divide-filet">{attend.map((r) => <li key={r.id}><Un r={r} /></li>)}</ul>
      {autres.length > 0 && <><h2 className="mt-12 text-[1.6rem]">Déjà ouverts</h2><ul className="mt-2 divide-y divide-filet">{autres.map((r) => <li key={r.id}><Un r={r} /></li>)}</ul></>}
    </main>
  );
}

/** Le même lien pour tous : le restaurant y crée son compte et sa page, puis attend l'activation. */
function Inviter({ lien }: { lien: string }) {
  const [copie, setCopie] = useState(false);
  const message = `Bonjour, voici le lien pour créer la page de votre restaurant sur TablePulse : ${lien}`;
  return (
    <section className="mt-6 grid gap-4 rounded-tuile bg-azur p-5 sm:p-6">
      <div><h2 className="text-[1.6rem]">Inviter un restaurant</h2><p className="mt-1">Envoyez ce lien. Le restaurant crée son compte et sa page, puis vous l’activez ici.</p></div>
      <p className="font-medium break-all select-all">{lien}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void navigator.clipboard.writeText(lien).then(() => setCopie(true), () => setCopie(false))} className={cn(bouton, "bg-bleu text-white")}>{copie ? "Lien copié" : "Copier le lien"}</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-white text-nuit")}>Envoyer sur WhatsApp</a>
      </div>
    </section>
  );
}

function Un({ r }: { r: AValider }) {
  const { erreur, attente, faire } = useOperation();
  const nouveau = r.statut === "en_attente";
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5">
      <div className="min-w-0">
        <p className="text-xl font-medium break-words">{nouveau ? r.nom : <Link href={`/r/${r.slug}`}>{r.nom}</Link>}</p>
        <p>{[r.quartier, r.ville].filter(Boolean).join(", ")}. {pluriel(r.plats, "plat")}. {ETATS[r.statut]}, inscrit le {dateCourte(r.le)}</p>
        {r.telephone && <a href={`tel:${r.telephone}`} className="inline-flex min-h-11 items-center">{telephoneLisible(r.telephone)}</a>}
      </div>
      {r.statut !== "actif" && r.statut !== "suspendu" && <button type="button" disabled={attente} onClick={() => faire(() => validerRestaurant(r.slug, r.id, !nouveau))} className={cn(bouton, nouveau ? "bg-bleu text-white" : "bg-azur text-nuit")}>{attente ? "Un instant…" : nouveau ? "Ouvrir son mois d’essai" : "Ajouter 30 jours"}</button>}
      <Erreur>{erreur}</Erreur>
    </div>
  );
}
