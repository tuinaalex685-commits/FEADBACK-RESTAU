"use client";

import Link from "next/link";
import { useState } from "react";
import { bouton } from "@/features/site/base";
import { Erreur, Ligne } from "@/features/site/Formulaire";
import { dateCourte, pluriel } from "@/features/site/format";
import { useOperation } from "@/features/site/useOperation";
import { cn } from "@/ui/cn";
import { IconPlus } from "@/ui/icons";
import { enregistrerCadeau } from "./actions";
import { Tete, Vide } from "./base";
import { VoletsClients } from "./Clients";
import { Feuille } from "./Feuille";
import type { Cadeau, Cadeaux } from "./type";

export function MesCadeaux({ slug, c }: { slug: string; c: Cadeaux }) {
  const [ouvert, setOuvert] = useState<Cadeau | "nouveau" | null>(null);
  return (
    <>
      <Tete titre="Cadeaux" phrase={`Chaque repas donne ${pluriel(c.points_par_visite, "point")} au client. Vous décidez de ce qu’il gagne, et c’est vous qui l’offrez.`}>
        <button type="button" onClick={() => setOuvert("nouveau")} className={cn(bouton, "bg-bleu text-white")}><IconPlus size={20} strokeWidth={2.2} />Nouveau cadeau</button>
      </Tete>
      <VoletsClients actif="/mon-restaurant/cadeaux" />
      {c.proposes.length === 0 ? <Vide>Aucun cadeau pour l’instant. Commencez simple&nbsp;: un jus offert à 50 points donne déjà envie de revenir.</Vide> : (
        <ul className="divide-y divide-filet border-y border-filet">
          {c.proposes.map((g) => (
            <li key={g.id}><button type="button" onClick={() => setOuvert(g)} className="flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left">
              <span className="min-w-0"><span className={cn("block text-[1.15rem] font-medium", !g.actif && "text-taupe")}>{g.nom}</span><span className="block text-taupe">{g.actif ? `Offert ${g.donnes} fois` : "En pause"}</span></span>
              <span className="chiffres shrink-0 font-medium">{g.points ? pluriel(g.points, "point") : "Sans points"}</span>
            </button></li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-taupe">Pour changer les points d’un repas, ouvrez les <Link href="/mon-restaurant/reglages">réglages</Link>.</p>
      {c.donnes.length > 0 && (
        <section className="mt-10">
          <h2 className="text-[1.45rem]">Derniers cadeaux offerts</h2>
          <ul className="mt-2 divide-y divide-filet">{c.donnes.map((d) => <li key={d.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-3"><span>{d.nom}, pour {d.client}<span className="block text-taupe">{d.utilisee_le ? `Donné en salle le ${dateCourte(d.utilisee_le)}` : `À utiliser avant le ${dateCourte(d.expire_le)}`}</span></span><span className={cn("font-data", d.utilisee_le && "text-taupe line-through")}>{d.code}</span></li>)}</ul>
        </section>
      )}
      {ouvert && <Feuille titre={ouvert === "nouveau" ? "Nouveau cadeau" : "Modifier le cadeau"} onFermer={() => setOuvert(null)}><FormulaireCadeau slug={slug} g={ouvert === "nouveau" ? null : ouvert} parVisite={c.points_par_visite} onFait={() => setOuvert(null)} /></Feuille>}
    </>
  );
}

function FormulaireCadeau({ slug, g, parVisite, onFait }: { slug: string; g: Cadeau | null; parVisite: number; onFait: () => void }) {
  const [nom, setNom] = useState(g?.nom ?? "");
  const [description, setDescription] = useState(g?.description ?? "");
  const [points, setPoints] = useState(g ? String(g.points) : "");
  const { erreur, attente, faire } = useOperation();
  const envoyer = (actif: boolean) => faire(() => enregistrerCadeau(slug, { id: g?.id ?? null, nom, description, points: points ? Number(points) : NaN, actif, fin_le: g?.fin_le ?? null, stock: g?.stock ?? null }), onFait);
  const repas = Math.ceil(Number(points) / parVisite);
  return (
    <form className="grid gap-5" onSubmit={(ev) => { ev.preventDefault(); envoyer(g?.actif ?? true); }}>
      <Ligne label="Le cadeau" value={nom} onChange={(ev) => setNom(ev.target.value)} minLength={2} maxLength={60} placeholder="Un jus offert" autoComplete="off" required />
      <Ligne label="Points à atteindre" aide={repas > 0 ? `Soit ${pluriel(repas, "repas", "repas")} chez vous.` : `Un repas donne ${pluriel(parVisite, "point")}.`} inputMode="numeric" value={points} onChange={(ev) => setPoints(ev.target.value.replace(/\D/g, ""))} maxLength={6} autoComplete="off" required />
      <Ligne label="Précision" aide="Facultatif. Par exemple : au choix, du lundi au jeudi." value={description} onChange={(ev) => setDescription(ev.target.value)} maxLength={200} autoComplete="off" />
      <Erreur>{erreur}</Erreur>
      <button type="submit" disabled={attente} className={cn(bouton, "w-full bg-bleu text-white")}>{attente ? "Un instant…" : g ? "Enregistrer" : "Proposer ce cadeau"}</button>
      {g && <button type="button" disabled={attente} onClick={() => envoyer(!g.actif)} className={cn(bouton, "w-full bg-azur text-nuit")}>{g.actif ? "Mettre en pause" : "Proposer de nouveau"}</button>}
    </form>
  );
}
