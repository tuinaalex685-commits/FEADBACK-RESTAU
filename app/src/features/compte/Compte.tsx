"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Avatar, bouton, cadre } from "@/features/site/base";
import { dateCourte, pluriel } from "@/features/site/format";
import { Erreur, Ligne, saisie, Zone } from "@/features/site/Formulaire";
import { cn } from "@/ui/cn";
import { changerNom, contesterRetrait, sortir, supprimerAvis, supprimerCompte } from "./actions";
import { Confirmer } from "./Confirmer";
import type { MonCompte } from "./type";

const ONGLETS = [["points", "Mes points"], ["avis", "Mes avis"], ["profil", "Profil"]] as const;
const titre2 = "text-[1.9rem]";

/** Les points se comptent restaurant par restaurant (D-39) : jamais de total qui les mélange. */
export function Compte({ moi }: { moi: MonCompte }) {
  const [onglet, setOnglet] = useState<(typeof ONGLETS)[number][0]>("points");
  const n = moi.restaurants.length;
  return (
    <>
      <header className="bg-bleu text-white">
        <div className={cn(cadre, "pt-28 pb-10 lg:pt-36")}>
          <div className="flex items-center gap-4">
            <Avatar nom={moi.nom} taille="size-16 text-2xl" fond="bg-jaune text-nuit" />
            <div className="min-w-0"><h1 className="text-[2.2rem] leading-tight break-words">{moi.nom}</h1><p>{n ? `${pluriel(moi.restaurants.reduce((t, r) => t + r.visites, 0), "visite")} dans ${pluriel(n, "restaurant")}` : "Aucune visite pour l’instant"}</p></div>
          </div>
        </div>
      </header>
      <div className={cn(cadre, "pt-6 pb-20")}>
        <div role="group" aria-label="Parties du compte" className="-mx-5 flex gap-1 overflow-x-auto px-5 [scrollbar-width:none]">
          {ONGLETS.map(([id, nom]) => <button key={id} type="button" aria-pressed={onglet === id} onClick={() => setOnglet(id)} className="min-h-12 shrink-0 cursor-pointer rounded-full px-3 font-semibold transition-colors max-sm:grow sm:px-4 aria-pressed:bg-nuit aria-pressed:text-white">{nom}</button>)}
        </div>
        <div className="mt-8 max-w-3xl">
          {onglet === "points" && <Points moi={moi} />}
          {onglet === "avis" && <MesAvis avis={moi.avis} />}
          {onglet === "profil" && <MonProfil nom={moi.nom} />}
        </div>
      </div>
    </>
  );
}

function Points({ moi }: { moi: MonCompte }) {
  if (!moi.restaurants.length)
    return (
      <div>
        <h2 className={titre2}>Vos premiers points</h2>
        <p className="mt-3 max-w-[46ch] text-lg">À la fin du repas, demandez le QR de votre table et scannez-le. Chaque visite rapporte des points, même sans avis.</p>
        <Link href="/restaurants" className={cn(bouton, "mt-6 bg-bleu text-white")}>Voir les restaurants</Link>
      </div>
    );
  return (
    <div className="grid gap-12">
      {moi.cadeaux.length > 0 && (
        <section>
          <h2 className={titre2}>Vos cadeaux</h2>
          <ul className="mt-4 grid gap-3">
            {moi.cadeaux.map((c) => (
              <li key={c.id} className={cn("flex flex-wrap items-center justify-between gap-3 rounded-tuile p-5", c.utilisee_le ? "bg-azur" : "bg-jaune")}>
                <div><p className="text-xl font-semibold">{c.nom}</p><p>{c.restaurant}. {c.utilisee_le ? `Utilisé le ${dateCourte(c.utilisee_le)}` : `Donnez ce code au serveur avant le ${dateCourte(c.expire_le)}`}</p></div>
                {!c.utilisee_le && <strong className="font-data text-2xl">{c.code}</strong>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <ul className="grid gap-4">{moi.restaurants.map((r) => <li key={r.id}><CarnetRestaurant r={r} /></li>)}</ul>
      <section>
        <h2 className={titre2}>Historique</h2>
        <ul className="mt-3 divide-y divide-filet">
          {moi.mouvements.map((m) => <li key={m.id} className="flex justify-between gap-4 py-3"><span>{m.restaurant}<span className="block text-[0.95rem] text-taupe">{m.detail}, {dateCourte(m.le)}</span></span><strong className="chiffres">{m.points > 0 ? "+" : "−"}{Math.abs(m.points)}</strong></li>)}
        </ul>
      </section>
    </div>
  );
}

function CarnetRestaurant({ r }: { r: MonCompte["restaurants"][number] }) {
  const suivante = r.recompenses.find((x) => x.points > r.solde), acquises = r.recompenses.filter((x) => x.points <= r.solde);
  return (
    <article className="rounded-bloc bg-azur p-6 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <h2 className="min-w-0 text-[1.5rem] leading-tight"><Link href={`/r/${r.slug}`} className="no-underline hover:underline">{r.nom}</Link></h2>
        <p className="titre-pub shrink-0 text-right text-[2.6rem] leading-none chiffres">{r.solde}<span className="block text-[1rem] leading-normal font-medium tracking-normal">{r.solde > 1 ? "points" : "point"}</span></p>
      </div>
      {suivante && (
        <>
          <div role="img" aria-label={`${r.solde} points sur ${suivante.points}`} className="mt-5 h-3 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-orange" style={{ width: `${Math.max(4, Math.min(100, (r.solde / suivante.points) * 100))}%` }} /></div>
          <p className="mt-3 text-lg">Encore {pluriel(suivante.points - r.solde, "point")} pour «&nbsp;{suivante.nom}&nbsp;».</p>
        </>
      )}
      {acquises.length > 0 && <p className="mt-3 text-lg font-medium">À demander dès maintenant&nbsp;: {acquises.map((x) => x.nom).join(", ")}.</p>}
      {r.solde > 0 && r.valable_jusquau && <p className="mt-1 text-taupe">Valables jusqu’au {dateCourte(r.valable_jusquau)}. Chaque visite prolonge de six mois.</p>}
    </article>
  );
}

/** Lance une opération et garde son refus à l'écran. */
function useOperation() {
  const [erreur, setErreur] = useState("");
  const [attente, lancer] = useTransition();
  const faire = (f: () => Promise<{ ok: true } | { ok: false; erreur: string }>, apres?: () => void) => lancer(async () => {
    setErreur("");
    const r = await f().catch(() => ({ ok: false as const, erreur: "Pas de réponse. Vérifiez votre connexion et réessayez." }));
    if (r.ok) apres?.();
    else setErreur(r.erreur);
  });
  return { erreur, attente, faire };
}

function MesAvis({ avis }: { avis: MonCompte["avis"] }) {
  if (!avis.length) return <p className="text-xl font-normal">Vous n’avez pas encore donné d’avis. Au prochain repas, scannez le QR de votre ticket.</p>;
  return <ul className="divide-y divide-filet">{avis.map((a) => <li key={a.id} className="py-6 first:pt-0"><UnAvis a={a} /></li>)}</ul>;
}

/** L'auteur voit toujours pourquoi un avis n'est pas en ligne, et peut contester une fois. */
function UnAvis({ a }: { a: MonCompte["avis"][number] }) {
  const [texte, setTexte] = useState("");
  const { erreur, attente, faire } = useOperation();
  return (
    <>
      <p className="text-taupe"><Link href={`/r/${a.slug}`} className="font-medium text-nuit">{a.restaurant}</Link>, {dateCourte(a.le)}{a.plats.length > 0 && `. ${a.plats.join(", ")}`}</p>
      <p className="mt-1.5 text-[1.18rem] break-words">{a.commentaire ?? "Sans commentaire écrit."}</p>
      {a.moderation === "en_attente" && <p className="mt-1 font-medium">En attente de contrôle par TablePulse.</p>}
      {a.moderation === "retire" && (
        <div className="mt-3 rounded-tuile bg-bissap-pale p-4">
          <p className="font-medium">Retiré par TablePulse{a.motif ? ` : ${a.motif}` : ""}.</p>
          {a.conteste ? <p className="mt-1">Votre contestation est envoyée. TablePulse va relire.</p> : (
            <form className="mt-3 grid gap-3" onSubmit={(ev) => { ev.preventDefault(); faire(() => contesterRetrait(a.id, texte)); }}>
              <Zone label="Pas d’accord ?">{(id) => <textarea id={id} rows={2} required minLength={3} maxLength={500} value={texte} onChange={(ev) => setTexte(ev.target.value)} className={cn(saisie, "resize-none py-3")} />}</Zone>
              <button type="submit" disabled={attente} className={cn(bouton, "w-fit bg-nuit text-white")}>Contester</button>
            </form>
          )}
        </div>
      )}
      <Erreur>{erreur}</Erreur>
      <div className="mt-2"><Confirmer action="Supprimer" question="Cet avis disparaîtra du site. Vos points restent." oui="Supprimer l’avis" onOui={() => faire(() => supprimerAvis(a.id, a.slug))} /></div>
    </>
  );
}

function MonProfil({ nom: actuel }: { nom: string }) {
  const [nom, setNom] = useState(actuel);
  const [fait, setFait] = useState(false);
  const { erreur, attente, faire } = useOperation();
  return (
    <div className="grid gap-12">
      <form className="grid gap-5" onSubmit={(ev) => { ev.preventDefault(); setFait(false); faire(() => changerNom(nom), () => setFait(true)); }}>
        <Ligne label="Nom affiché" aide="Il signe vos avis. Votre adresse e-mail n’est jamais montrée." value={nom} onChange={(ev) => { setNom(ev.target.value); setFait(false); }} minLength={2} maxLength={40} required />
        {fait && <p role="status" className="font-medium text-feuille">C’est enregistré.</p>}
        <Erreur>{erreur}</Erreur>
        <button type="submit" disabled={attente} className={cn(bouton, "w-fit bg-bleu text-white")}>Enregistrer</button>
      </form>
      <div className="grid justify-items-start gap-2 border-t border-filet pt-6">
        <button type="button" disabled={attente} onClick={() => faire(async () => { await sortir(); return { ok: true }; })} className="min-h-11 cursor-pointer font-normal underline">Me déconnecter</button>
        <Confirmer action="Supprimer mon compte" question="Vos points, votre adresse et votre connexion seront effacés. Vos avis restent, sans votre nom." oui="Tout supprimer" onOui={() => faire(supprimerCompte)} />
      </div>
    </div>
  );
}
