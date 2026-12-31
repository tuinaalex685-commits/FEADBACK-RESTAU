"use client";

import Link from "next/link";
import { useState } from "react";
import { Tete } from "@/features/espace/base";
import { Feuille } from "@/features/espace/Feuille";
import { Confirmer } from "@/features/compte/Confirmer";
import { bouton } from "@/features/site/base";
import { Erreur, Ligne, saisie, Zone } from "@/features/site/Formulaire";
import { dateLongue, moisAnnee, pluriel, prix } from "@/features/site/format";
import { useOperation } from "@/features/site/useOperation";
import type { Resultat } from "@/donnees/ecrire";
import { cn } from "@/ui/cn";
import { annulerDepense, annulerPaiement, depenser } from "./actions";
import { Barres } from "./Barres";
import { EnTableau, sousTitre } from "./base";
import { CATEGORIES, MOYENS, type Argent as A } from "./type";

const nombre = (n: number) => n.toLocaleString("fr-FR");
const signe = (n: number) => (n < 0 ? `−${prix(-n)}` : prix(n));

export function Argent({ a, aujourdhui }: { a: A; aujourdhui: string }) {
  const [saisir, setSaisir] = useState(false), m = a.mois[a.mois.length - 1], vide = !a.paiements.length && !a.depenses.length;
  const totaux: [string, number, number][] = [["Reçu", m.recu, a.recu_total], ["Dépensé", m.depense, a.depense_total], ["Reste", m.recu - m.depense, a.recu_total - a.depense_total]];
  return (
    <>
      <Tete titre="Argent" phrase={`Seulement ce que vous avez enregistré. ${a.abonnes ? `${pluriel(a.abonnes, "restaurant abonné", "restaurants abonnés")} en ce moment.` : "Aucun restaurant abonné en ce moment."}`}>
        <button type="button" onClick={() => setSaisir(true)} className={cn(bouton, "bg-bleu text-white")}>Ajouter une dépense</button>
      </Tete>
      <h2 className={sousTitre}>Ce mois-ci</h2>
      <dl className="mt-3 grid gap-px overflow-hidden rounded-tuile border border-filet bg-filet sm:grid-cols-3">
        {totaux.map(([nom, mois, tout]) => <div key={nom} className="bg-white p-4 lg:p-5"><dt className="text-taupe">{nom}</dt><dd><span className="chiffres mt-1 block text-[1.75rem] leading-tight font-medium">{signe(mois)}</span><span className="chiffres text-[0.95rem] text-taupe">{signe(tout)} depuis le début</span></dd></div>)}
      </dl>
      {!vide && (
        <section className="mt-12">
          <h2 className={cn(sousTitre, "mb-3")}>Les douze derniers mois</h2>
          <Barres titre="Reçu et dépensé par mois, en FCFA" series={[{ nom: "Reçu", fond: "bg-bleu" }, { nom: "Dépensé", fond: "bg-orange" }]} format={nombre}
            colonnes={a.mois.map((x) => ({ cle: x.mois, nom: moisAnnee(x.mois), court: `${x.mois.slice(5, 7)}/${x.mois.slice(2, 4)}`, valeurs: [x.recu, x.depense] }))} />
          <EnTableau titre="Reçu et dépensé par mois" colonnes={["Mois", "Reçu", "Dépensé", "Reste"]} lignes={[...a.mois].reverse().map((x) => [moisAnnee(x.mois), nombre(x.recu), nombre(x.depense), signe(x.recu - x.depense)])} />
        </section>
      )}
      <div className="mt-12 grid gap-x-14 gap-y-12 lg:grid-cols-2">
        <section>
          <h2 className={sousTitre}>Paiements reçus</h2>
          <p className="mt-1 text-taupe">Un paiement s’enregistre depuis la fiche du <Link href="/administration/restaurants" className="font-medium text-nuit">restaurant</Link>.</p>
          <Lignes vide="Aucun paiement enregistré." question="Ce paiement ne comptera plus, et le restaurant perdra les mois qu’il avait ajoutés." annuler={annulerPaiement} lignes={a.paiements.map((p) => ({ ...p, detail: `${pluriel(p.mois, "mois", "mois")}, ${MOYENS[p.moyen]}` }))} />
        </section>
        <section>
          <h2 className={sousTitre}>Dépenses</h2>
          <p className="mt-1 text-taupe">Déplacements, affiches, outils&nbsp;: ce que TablePulse vous coûte.</p>
          <Lignes vide="Aucune dépense enregistrée." question="Cette dépense ne comptera plus." annuler={annulerDepense} lignes={a.depenses.map((d) => ({ ...d, detail: CATEGORIES[d.categorie] }))} />
        </section>
      </div>
      {saisir && <Depense aujourdhui={aujourdhui} onFermer={() => setSaisir(false)} />}
    </>
  );
}

type L = { id: string; nom: string; montant: number; le: string; annule: boolean; detail: string };
function Lignes({ lignes, vide, question, annuler }: { lignes: L[]; vide: string; question: string; annuler: (id: string) => Promise<Resultat> }) {
  if (!lignes.length) return <p className="mt-4 text-lg">{vide}</p>;
  return <><ul className="mt-3 divide-y divide-filet border-y border-filet">{lignes.map((l) => <li key={l.id}><Une l={l} question={question} annuler={annuler} /></li>)}</ul>{lignes.length >= 60 && <p className="mt-2 text-taupe">Les 60 plus récents.</p>}</>;
}
function Une({ l, question, annuler }: { l: L; question: string; annuler: (id: string) => Promise<Resultat> }) {
  const { erreur, attente, faire } = useOperation();
  return (
    <div className={cn("py-3", attente && "opacity-60")}>
      <p className="flex items-baseline justify-between gap-4"><span className="min-w-0 font-medium break-words">{l.nom}</span><span className={cn("chiffres shrink-0 font-medium", l.annule && "text-taupe line-through")}>{prix(l.montant)}</span></p>
      <p className="text-taupe">{l.detail}, le {dateLongue(l.le)}{l.annule && ". Annulé"}</p>
      {!l.annule && <Confirmer action="Annuler" question={question} oui="Oui, annuler" onOui={() => faire(() => annuler(l.id))} />}
      <Erreur>{erreur}</Erreur>
    </div>
  );
}

function Depense({ aujourdhui, onFermer }: { aujourdhui: string; onFermer: () => void }) {
  const [x, setX] = useState(() => ({ id: crypto.randomUUID(), libelle: "", categorie: "deplacement", montant: "", le: aujourdhui }));
  const { erreur, attente, faire } = useOperation();
  return (
    <Feuille titre="Nouvelle dépense" onFermer={onFermer}>
      <form onSubmit={(ev) => { ev.preventDefault(); faire(() => depenser(x), onFermer); }} className="grid gap-6">
        <Ligne label="À quoi elle a servi" placeholder="Affiches pour les tables" required minLength={2} maxLength={100} value={x.libelle} onChange={(ev) => setX({ ...x, libelle: ev.target.value })} />
        <Ligne label="Montant en FCFA" inputMode="numeric" autoComplete="off" required value={x.montant} onChange={(ev) => setX({ ...x, montant: ev.target.value })} />
        <Zone label="Catégorie">{(id) => <select id={id} value={x.categorie} onChange={(ev) => setX({ ...x, categorie: ev.target.value })} className={cn(saisie, "h-13")}>{Object.entries(CATEGORIES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>}</Zone>
        <Ligne label="Date" type="date" required max={aujourdhui} value={x.le} onChange={(ev) => setX({ ...x, le: ev.target.value })} />
        <Erreur>{erreur}</Erreur>
        <button disabled={attente} className={cn(bouton, "bg-bleu text-white")}>{attente ? "Un instant…" : "Enregistrer cette dépense"}</button>
      </form>
    </Feuille>
  );
}
