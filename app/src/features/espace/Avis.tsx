"use client";

import Link from "next/link";
import { useState } from "react";
import { motDe, MOTIFS_RETRAIT } from "@/domain/appreciations";
import { bouton } from "@/features/site/base";
import { Erreur, saisie, Zone } from "@/features/site/Formulaire";
import { dateCourte } from "@/features/site/format";
import { useOperation } from "@/features/site/useOperation";
import { cn } from "@/ui/cn";
import { repondre, signalerAvis } from "./actions";
import { Tete, Vide, Volets, zoneTexte } from "./base";
import type { AvisRecu, Espace } from "./type";

export const VoletsAvis = ({ e, actif }: { e: Pick<Espace, "a_repondre" | "messages">; actif: string }) => <Volets actif={actif} liens={[["/mon-restaurant/avis", "Avis publics", e.a_repondre], ["/mon-restaurant/messages", "Messages privés", e.messages]]} />;

export function AvisRecus({ e, avis, aRepondre, suite }: { e: Espace; avis: AvisRecu[]; aRepondre: boolean; suite: number | null }) {
  const filtre = "flex min-h-11 items-center rounded-full px-4 font-medium no-underline aria-[current]:bg-nuit aria-[current]:text-white";
  return (
    <>
      <Tete titre="Avis" phrase="Votre réponse s’affiche sous l’avis, sur votre page. Un avis ne s’efface pas : un contenu insultant ou faux se signale à TablePulse." />
      <VoletsAvis e={e} actif="/mon-restaurant/avis" />
      <div className="mb-3 flex gap-1"><Link href="?" aria-current={!aRepondre || undefined} className={filtre}>Tous</Link><Link href="?a=repondre" aria-current={aRepondre || undefined} className={filtre}>Sans réponse</Link></div>
      {avis.length === 0 ? <Vide>{aRepondre ? "Vous avez répondu à tout le monde." : "Pas encore d’avis. Le premier arrivera quand un client scannera le QR de son ticket."}</Vide>
        : <ul className="divide-y divide-filet">{avis.map((a) => <li key={a.id} className="py-6"><UnAvis slug={e.slug} a={a} /></li>)}</ul>}
      {suite && <Link href={`?${aRepondre ? "a=repondre&" : ""}n=${suite}`} scroll={false} className={cn(bouton, "mt-4 bg-azur text-nuit")}>Voir la suite</Link>}
    </>
  );
}

function UnAvis({ slug, a }: { slug: string; a: AvisRecu }) {
  const [ouvert, setOuvert] = useState<"" | "reponse" | "signaler">("");
  const [texte, setTexte] = useState(a.reponse ?? "");
  const [motif, setMotif] = useState<string>(MOTIFS_RETRAIT[0]);
  const { erreur, attente, faire } = useOperation();
  const fermer = () => setOuvert("");
  const notes = [...a.plats.map((p) => [p.nom, p.note] as const), ...([["Service", a.service], ["Accueil", a.accueil], ["Dans l’ensemble", a.globale]] as const)].flatMap(([nom, n]) => (n ? [[nom, motDe(n), n] as const] : []));
  return (
    <article className="max-w-3xl">
      <p className="text-taupe"><strong className="font-medium text-nuit">{a.nom}</strong>, {dateCourte(a.le)}</p>
      {a.commentaire && <p className="mt-1.5 text-[1.18rem] break-words">{a.commentaire}</p>}
      {notes.length > 0 && <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-[0.98rem]">{notes.map(([nom, mot, n], i) => <li key={i}>{nom}&nbsp;: <strong className={cn("font-semibold", n <= 2 && "text-bissap")}>{mot}</strong></li>)}</ul>}
      {a.recommande !== null && <p className="mt-1 text-[0.98rem]">{a.recommande ? "Vous recommande." : "Ne vous recommande pas."}</p>}
      {a.reponse && ouvert !== "reponse" && <p className="mt-3 border-l-3 border-jaune pl-4 break-words"><span className="block font-medium">Votre réponse</span>{a.reponse}</p>}
      {ouvert === "" && (
        <p className="mt-2 flex flex-wrap gap-x-6">
          <button type="button" onClick={() => setOuvert("reponse")} className="min-h-11 cursor-pointer font-medium text-bleu underline">{a.reponse ? "Modifier ma réponse" : "Répondre"}</button>
          {a.signale ? <span className="flex min-h-11 items-center text-taupe">Signalé à TablePulse</span> : <button type="button" onClick={() => setOuvert("signaler")} className="min-h-11 cursor-pointer underline">Signaler</button>}
        </p>
      )}
      {ouvert === "reponse" && (
        <form className="mt-4 grid gap-3" onSubmit={(ev) => { ev.preventDefault(); faire(() => repondre(slug, a.id, texte), fermer); }}>
          <Zone label="Votre réponse" aide="Tout le monde pourra la lire.">{(id, d) => <textarea id={id} aria-describedby={d} rows={3} autoFocus minLength={2} maxLength={600} required value={texte} onChange={(ev) => setTexte(ev.target.value)} className={cn(saisie, zoneTexte)} />}</Zone>
          <Boutons attente={attente} oui="Publier la réponse" onNon={fermer} />
        </form>
      )}
      {ouvert === "signaler" && (
        <form className="mt-4 grid gap-3 rounded-tuile bg-azur p-4" onSubmit={(ev) => { ev.preventDefault(); faire(() => signalerAvis(a.id, motif), fermer); }}>
          <Zone label="Que se passe-t-il ?" aide="Un avis négatif reste en ligne. TablePulse relit et décide.">{(id, d) => <select id={id} aria-describedby={d} value={motif} onChange={(ev) => setMotif(ev.target.value)} className={cn(saisie, "h-13")}>{MOTIFS_RETRAIT.map((m) => <option key={m}>{m}</option>)}</select>}</Zone>
          <Boutons attente={attente} oui="Envoyer à TablePulse" onNon={fermer} />
        </form>
      )}
      <div className="mt-2"><Erreur>{erreur}</Erreur></div>
    </article>
  );
}
export const Boutons = ({ attente, oui, onNon }: { attente: boolean; oui: string; onNon: () => void }) => (
  <div className="flex flex-wrap gap-2"><button type="submit" disabled={attente} className={cn(bouton, "bg-bleu text-white")}>{attente ? "Un instant…" : oui}</button><button type="button" onClick={onNon} className="min-h-13 cursor-pointer px-3 underline">Annuler</button></div>
);
