"use client";

import { useState } from "react";
import { zoneTexte } from "@/features/espace/base";
import { Feuille } from "@/features/espace/Feuille";
import { bouton } from "@/features/site/base";
import { Erreur, Ligne, saisie, Zone } from "@/features/site/Formulaire";
import { useOperation } from "@/features/site/useOperation";
import { cn } from "@/ui/cn";
import { activer, encaisser, noter, prolonger, retablir, suspendre } from "./actions";
import { MOYENS, type Fiche } from "./type";

const second = cn(bouton, "bg-white text-nuit");

export function Gerer({ r, aujourdhui }: { r: Fiche; aujourdhui: string }) {
  const [ouvert, setOuvert] = useState<"" | "paiement" | "suspendre">("");
  const { erreur, attente, faire } = useOperation();
  const attend = r.statut === "en_attente", essai = r.statut === "essai" || (r.statut === "expire" && r.essai_fait);
  return (
    <div className="grid w-full justify-items-start gap-3">
      <div className="flex flex-wrap gap-2">
        {attend && <button type="button" disabled={attente} onClick={() => faire(() => activer(r.id))} className={cn(bouton, "bg-bleu text-white")}>{attente ? "Un instant…" : "Ouvrir son mois d’essai"}</button>}
        {r.statut === "suspendu" && <button type="button" disabled={attente} onClick={() => faire(() => retablir(r.id))} className={cn(bouton, "bg-bleu text-white")}>{attente ? "Un instant…" : "Rétablir ce restaurant"}</button>}
        {r.statut !== "suspendu" && <button type="button" onClick={() => setOuvert("paiement")} className={attend ? second : cn(bouton, "bg-bleu text-white")}>Enregistrer un paiement</button>}
        {essai && <button type="button" disabled={attente} onClick={() => faire(() => prolonger(r.id))} className={second}>{attente ? "Un instant…" : "Offrir 30 jours"}</button>}
      </div>
      <Erreur>{erreur}</Erreur>
      {r.statut !== "suspendu" && <button type="button" onClick={() => setOuvert("suspendre")} className="min-h-11 cursor-pointer text-bissap underline">Suspendre ce restaurant</button>}
      {ouvert === "paiement" && <Paiement r={r} aujourdhui={aujourdhui} onFermer={() => setOuvert("")} />}
      {ouvert === "suspendre" && <Suspendre r={r} onFermer={() => setOuvert("")} />}
    </div>
  );
}

function Paiement({ r, aujourdhui, onFermer }: { r: Fiche; aujourdhui: string; onFermer: () => void }) {
  // Un seul identifiant par fiche ouverte : renvoyer le même paiement ne le compte pas deux fois.
  const [x, setX] = useState(() => ({ id: crypto.randomUUID(), montant: "", mois: 1, moyen: "especes", le: aujourdhui }));
  const { erreur, attente, faire } = useOperation();
  return (
    <Feuille titre="Paiement reçu" onFermer={onFermer}>
      <form onSubmit={(ev) => { ev.preventDefault(); faire(() => encaisser(r.id, x), onFermer); }} className="grid gap-6">
        <p className="text-lg">{r.nom}. Les jours qu’il lui reste sont gardés : les mois payés s’ajoutent après.</p>
        <Ligne label="Montant reçu en FCFA" inputMode="numeric" autoComplete="off" required value={x.montant} onChange={(ev) => setX({ ...x, montant: ev.target.value })} />
        <Zone label="Mois payés">{(id) => <select id={id} value={x.mois} onChange={(ev) => setX({ ...x, mois: Number(ev.target.value) })} className={cn(saisie, "h-13")}>{[1, 2, 3, 6, 12, 24].map((m) => <option key={m} value={m}>{m} mois</option>)}</select>}</Zone>
        <Zone label="Moyen de paiement">{(id) => <select id={id} value={x.moyen} onChange={(ev) => setX({ ...x, moyen: ev.target.value })} className={cn(saisie, "h-13")}>{Object.entries(MOYENS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>}</Zone>
        <Ligne label="Reçu le" type="date" required max={aujourdhui} value={x.le} onChange={(ev) => setX({ ...x, le: ev.target.value })} />
        <Erreur>{erreur}</Erreur>
        <button disabled={attente} className={cn(bouton, "bg-bleu text-white")}>{attente ? "Un instant…" : "Enregistrer ce paiement"}</button>
      </form>
    </Feuille>
  );
}

function Suspendre({ r, onFermer }: { r: Fiche; onFermer: () => void }) {
  const [motif, setMotif] = useState("");
  const { erreur, attente, faire } = useOperation();
  return (
    <Feuille titre="Suspendre" onFermer={onFermer}>
      <form onSubmit={(ev) => { ev.preventDefault(); faire(() => suspendre(r.id, motif), onFermer); }} className="grid gap-6">
        <p className="text-lg">La page de {r.nom} quitte le site et il ne peut plus créer de tickets. Rien n’est effacé, vous pourrez le rétablir.</p>
        <Zone label="Pourquoi" aide="Le restaurant peut lire cette raison.">{(id, a) => <textarea id={id} aria-describedby={a} rows={3} maxLength={200} required value={motif} onChange={(ev) => setMotif(ev.target.value)} className={cn(saisie, zoneTexte)} />}</Zone>
        <Erreur>{erreur}</Erreur>
        <button disabled={attente} className={cn(bouton, "bg-bissap text-white")}>{attente ? "Un instant…" : "Suspendre ce restaurant"}</button>
      </form>
    </Feuille>
  );
}

export function Note({ id, note }: { id: string; note: string }) {
  const [t, setT] = useState(note), [garde, setGarde] = useState(note);
  const { erreur, attente, faire } = useOperation();
  return (
    <form onSubmit={(ev) => { ev.preventDefault(); faire(() => noter(id, t), () => setGarde(t)); }} className="grid justify-items-start gap-3">
      <div className="w-full"><Zone label="Votre note" aide="Le restaurant ne la voit pas.">{(i, a) => <textarea id={i} aria-describedby={a} rows={4} maxLength={1000} value={t} onChange={(ev) => setT(ev.target.value)} className={cn(saisie, zoneTexte)} />}</Zone></div>
      <Erreur>{erreur}</Erreur>
      {t !== garde && <button disabled={attente} className={cn(bouton, "bg-azur text-nuit")}>{attente ? "Un instant…" : "Garder cette note"}</button>}
    </form>
  );
}
