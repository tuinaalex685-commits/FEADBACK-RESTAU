"use client";

import Link from "next/link";
import { useEffect, useState, type RefObject } from "react";
import { bouton, Photo } from "@/features/site/base";
import { choix, Erreur, Ligne, Mots, saisie, Zone } from "@/features/site/Formulaire";
import type { Id, Note } from "@/domain/types";
import { cn } from "@/ui/cn";
import { envoyerAvis } from "./actions";
import type { Visite } from "./type";

const TITRES = ["Un mot par plat", "Et la maison\u00a0?", "Racontez"];

type Props = { jeton: string; restaurant: Visite["restaurant"]; plats: Visite["plats"]; connecte: boolean; titre: RefObject<HTMLHeadingElement | null>; onPublie: (points: number) => void };
export function FormulaireAvis({ jeton, restaurant, plats, connecte, titre, onPublie }: Props) {
  const [n, setN] = useState(0);
  const [notes, setNotes] = useState<Record<Id, Note | null>>({});
  const [accueil, setAccueil] = useState<Note | null>(null);
  const [service, setService] = useState<Note | null>(null);
  const [globale, setGlobale] = useState<Note | null>(null);
  const [recommande, setRecommande] = useState<boolean | null>(null);
  const [texte, setTexte] = useState("");
  const [pseudo, setPseudo] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (!n) return;
    window.scrollTo(0, 0);
    titre.current?.focus({ preventScroll: true });
  }, [n, titre]);

  const suite = async () => {
    setErreur("");
    if (n < 2) return setN(n + 1);
    setEnvoi(true);
    const r = await envoyerAvis(jeton, restaurant.slug, { notes: plats.map((p) => ({ plat_id: p.id, note: notes[p.id] ?? null })), service, accueil, globale, recommande, commentaire: texte, prenom: pseudo })
      .catch(() => ({ ok: false as const, erreur: "Pas de réponse. Vérifiez votre connexion et réessayez." }));
    if (r.ok) return onPublie(r.valeur.points);
    setEnvoi(false);
    setErreur(r.erreur);
  };

  return (
    <form onSubmit={(ev) => { ev.preventDefault(); void suite(); }}>
      <div className="flex items-center gap-3">
        <div aria-hidden className="flex flex-1 gap-1.5">{TITRES.map((t, i) => <span key={t} className={cn("h-2 flex-1 rounded-full transition-colors duration-300", i <= n ? "bg-bleu" : "bg-filet")} />)}</div>
        <p className="font-medium">Étape {n + 1} sur 3</p>
      </div>
      <h1 ref={titre} tabIndex={-1} className="titre-pub mt-6 text-[clamp(2rem,8vw,3.25rem)] leading-[1.05] outline-none">{TITRES[n]}</h1>

      {n === 0 && (
        <ul className="mt-8 grid gap-9">
          {plats.map((p) => (
            <li key={p.id}>
              <div className="mb-3 flex items-center gap-4">
                {p.photo && <span className="relative block size-16 shrink-0 overflow-hidden rounded-tuile bg-azur"><Photo src={p.photo} alt="" sizes="64px" /></span>}
                <h2 className="text-[1.6rem]">{p.nom}</h2>
              </div>
              <Mots cache legende={p.nom} valeur={notes[p.id] ?? null} onChange={(v) => setNotes({ ...notes, [p.id]: v })} />
            </li>
          ))}
        </ul>
      )}
      {n === 1 && (
        <div className="mt-8 grid gap-9">
          <Mots legende="L’accueil" valeur={accueil} onChange={setAccueil} />
          <Mots legende="Le service" valeur={service} onChange={setService} />
          <Mots legende="Le repas dans l’ensemble" valeur={globale} onChange={setGlobale} />
          <fieldset>
            <legend className="mb-2.5 text-xl font-semibold">Vous le conseillez à un ami&nbsp;?</legend>
            <div className="flex gap-2">
              {([[true, "Oui"], [false, "Non"]] as const).map(([v, mot]) => <label key={mot} className={cn(choix, "min-w-24")}><input type="radio" name="recommande" className="sr-only" checked={recommande === v} onChange={() => setRecommande(v)} />{mot}</label>)}
            </div>
          </fieldset>
        </div>
      )}
      {n === 2 && (
        <div className="mt-8 grid gap-8">
          <Zone label="Votre commentaire">
            {(id) => (
              <>
                <textarea id={id} rows={5} maxLength={600} value={texte} onChange={(ev) => setTexte(ev.target.value)} placeholder="La peau, la sauce, l’accueil…" className={cn(saisie, "resize-none py-3.5")} />
                <p className="mt-1 text-right text-[0.95rem] text-taupe chiffres">{texte.length} / 600</p>
              </>
            )}
          </Zone>
          {connecte ? <p className="text-lg">Publié sous le nom de votre compte.</p> : <Ligne label="Votre prénom" aide="Laissez vide pour rester anonyme." value={pseudo} onChange={(ev) => setPseudo(ev.target.value)} maxLength={30} autoComplete="given-name" />}
        </div>
      )}

      <div className="mt-10 grid gap-4">
        <Erreur>{erreur}</Erreur>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={envoi} className={cn(bouton, "grow bg-bleu text-white sm:grow-0 sm:px-12")}>{n < 2 ? "Continuer" : envoi ? "Envoi…" : "Publier mon avis"}</button>
          {n > 0 && <button type="button" onClick={() => { setErreur(""); setN(n - 1); }} className="min-h-13 cursor-pointer px-3 font-medium underline">Étape précédente</button>}
        </div>
        <p className="text-taupe">{n < 2 ? "Vous pouvez laisser une ligne vide." : <>En publiant, vous acceptez les <Link href="/regles" target="_blank">règles des avis</Link>.</>}</p>
      </div>
    </form>
  );
}
