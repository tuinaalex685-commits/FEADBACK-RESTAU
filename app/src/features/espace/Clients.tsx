"use client";

import Form from "next/form";
import Link from "next/link";
import { useState } from "react";
import { Avatar, bouton } from "@/features/site/base";
import { Erreur, saisie } from "@/features/site/Formulaire";
import { dateCourte, pluriel } from "@/features/site/format";
import { useOperation } from "@/features/site/useOperation";
import { cn } from "@/ui/cn";
import { offrirCadeau } from "./actions";
import { Tete, Vide, Volets } from "./base";
import { Feuille } from "./Feuille";
import type { Cadeau, ClientFidele } from "./type";

export const VoletsClients = ({ actif }: { actif: string }) => <Volets actif={actif} liens={[["/mon-restaurant/clients", "Clients"], ["/mon-restaurant/cadeaux", "Cadeaux"]]} />;

export function Clients({ clients, cadeaux, q, suite }: { clients: ClientFidele[]; cadeaux: Cadeau[]; q: string; suite: number | null }) {
  const [choisi, setChoisi] = useState<ClientFidele | null>(null);
  return (
    <>
      <Tete titre="Clients" phrase="Ceux qui ont créé un compte après un repas chez vous. Leur adresse et leur numéro restent privés." />
      <VoletsClients actif="/mon-restaurant/clients" />
      {(clients.length > 0 || q) && (
        <Form action="/mon-restaurant/clients" className="mb-4 flex max-w-xl gap-2">
          <input key={q} type="search" name="q" defaultValue={q} aria-label="Chercher un client" placeholder="Chercher un nom" maxLength={60} className={cn(saisie, "h-13 min-w-0")} />
          <button type="submit" className={cn(bouton, "bg-nuit text-white")}>Chercher</button>
        </Form>
      )}
      {clients.length === 0 ? <Vide>{q ? `Aucun client ne s’appelle « ${q} ».` : "Vos premiers clients apparaîtront ici. Après son repas, le client scanne le QR et crée son compte pour garder ses points."}</Vide> : (
        <ul className="divide-y divide-filet border-y border-filet">
          {clients.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
              <Avatar nom={c.nom} />
              <div className="min-w-0 flex-1"><p className="text-[1.1rem] leading-tight font-medium break-words">{c.nom}{c.regulier && <span className="ml-2 rounded-full bg-jaune px-2.5 py-0.5 text-[0.85rem] whitespace-nowrap">Habitué</span>}</p><p className="text-taupe">{pluriel(c.visites, "visite")}{c.derniere && `, la dernière le ${dateCourte(c.derniere)}`}</p></div>
              <p className="chiffres text-right text-[1.25rem] leading-tight font-medium">{c.solde}<span className="block text-[0.85rem] font-normal text-taupe">{c.solde > 1 ? "points" : "point"}</span></p>
              <button type="button" onClick={() => setChoisi(c)} className={cn(bouton, "min-h-11 bg-azur px-5 text-nuit")}>Offrir<span className="sr-only"> un cadeau à {c.nom}</span></button>
            </li>
          ))}
        </ul>
      )}
      {suite && <Link href={`?${new URLSearchParams({ ...(q && { q }), n: String(suite) })}`} scroll={false} className={cn(bouton, "mt-4 bg-azur text-nuit")}>Voir la suite</Link>}
      {choisi && <Feuille titre={`Offrir à ${choisi.nom}`} onFermer={() => setChoisi(null)}><Offrir c={choisi} cadeaux={cadeaux} onFermer={() => setChoisi(null)} /></Feuille>}
    </>
  );
}

function Offrir({ c, cadeaux, onFermer }: { c: ClientFidele; cadeaux: Cadeau[]; onFermer: () => void }) {
  const [code, setCode] = useState<{ nom: string; code: string } | null>(null);
  const { erreur, attente, faire } = useOperation();
  if (code)
    return (
      <div role="status">
        <p className="text-lg">«&nbsp;{code.nom}&nbsp;» est offert à {c.nom}. Voici son code&nbsp;:</p>
        <p className="mt-4 rounded-tuile bg-jaune py-6 text-center font-data text-3xl">{code.code}</p>
        <p className="mt-4">Il l’a aussi dans son compte TablePulse. Le jour où il l’utilise, le serveur entre ce code dans l’écran de la salle.</p>
        <button type="button" onClick={onFermer} className={cn(bouton, "mt-6 w-full bg-bleu text-white")}>Terminé</button>
      </div>
    );
  if (!cadeaux.length) return <><p className="text-lg">Vous ne proposez pas encore de cadeau.</p><Link href="/mon-restaurant/cadeaux" className={cn(bouton, "mt-5 bg-bleu text-white")}>Créer un cadeau</Link></>;
  const donner = (g: Cadeau) => faire(async () => { const r = await offrirCadeau(c.id, g.id); if (r.ok) setCode({ nom: g.nom, code: r.valeur }); return r; });
  return (
    <>
      <p className="text-lg">{c.nom} a <strong className="font-semibold">{pluriel(c.solde, "point")}</strong>.</p>
      <ul className="mt-4 grid gap-2">
        {cadeaux.map((g) => {
          const manque = g.points - c.solde;
          return <li key={g.id}><button type="button" disabled={attente || manque > 0} onClick={() => donner(g)} className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-tuile bg-azur px-4 py-4 text-left enabled:hover:bg-jaune disabled:cursor-default disabled:text-taupe"><span className="text-lg font-medium">{g.nom}</span><span className="chiffres shrink-0">{manque > 0 ? `Encore ${pluriel(manque, "point")}` : g.points ? pluriel(g.points, "point") : "Offert"}</span></button></li>;
        })}
      </ul>
      <div className="mt-4"><Erreur>{erreur}</Erreur></div>
    </>
  );
}
