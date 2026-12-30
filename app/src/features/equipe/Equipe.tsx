"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { type Droit, NOM_ROLE, peut } from "@/domain/droits";
import type { Etat } from "@/magasin/type";
import { AVerifier, Reponses, Signalements } from "./Travail";
import type { Experience, Id, Membre } from "@/domain/types";
import { bouton } from "@/features/site/base";
import { Erreur, Ligne } from "@/features/site/Formulaire";
import { dateCourte, heureDe, initiales, pluriel } from "@/features/site/format";
import { annulerVisite, connecterMembre, creerVisite, deconnecterMembre } from "@/magasin/actions";
import { encoderJeton, estExpire, VALIDITE_MS } from "@/magasin/jeton";
import { useEtat, useMaintenant, usePret } from "@/magasin/magasin";
import { cn } from "@/ui/cn";
import { IconMoins, IconPlus } from "@/ui/icons";
import { Ticket, tracerQr } from "@/ui/Ticket";

/** L'écran du service : créer le ticket d'une table, montrer son QR, l'imprimer. */
export function Equipe() {
  const e = useEtat();
  const pret = usePret();
  const membre = e.membres.find((m) => m.id === e.session.membreId && m.actif);
  if (!pret) return <main className="min-h-svh bg-white" aria-busy="true"><h1 className="sr-only">Service</h1></main>;
  if (!membre) return <PriseDeService />;
  return (
    <div className="min-h-svh bg-azur text-nuit">
      <header className="bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
          <Link href="/salle" className="mr-auto flex items-center gap-2.5 no-underline">
            <span aria-hidden className="grid size-11 place-items-center rounded-full bg-jaune font-extrabold">{initiales(e.restaurant.nom)}</span>
            <span className="font-extrabold">{e.restaurant.nom}</span>
          </Link>
          <p className="font-semibold">{membre.nom}<span className="text-taupe">, {NOM_ROLE[membre.role].toLowerCase()}</span></p>
          <button type="button" onClick={() => void deconnecterMembre()} className="min-h-11 cursor-pointer font-bold underline">Quitter</button>
        </div>
      </header>
      <Espace membre={membre} />
    </div>
  );
}

type Rubrique = { id: string; nom: string; droit: Droit; compte?: (e: Etat) => number };
const RUBRIQUES: Rubrique[] = [
  { id: "service", nom: "Tickets", droit: "service" },
  { id: "verifier", nom: "À vérifier", droit: "moderer", compte: (e) => e.story.filter((s) => s.moderation === "en_attente").length + e.avis.reduce((n, a) => n + a.photos.filter((p) => p.statut === "en_attente").length, 0) + e.signalementsContenu.filter((s) => s.statut === "a_traiter").length },
  { id: "avis", nom: "Avis", droit: "repondre", compte: (e) => e.avis.filter((a) => a.moderation === "publie" && !a.reponse).length },
  { id: "signalements", nom: "Signalements", droit: "signalements", compte: (e) => e.signalements.filter((s) => s.statut === "nouveau").length },
];

/** Chaque rôle ne voit que ses rubriques ; la première ouverte est celle qui attend le plus. */
function Espace({ membre }: { membre: Membre }) {
  const e = useEtat();
  const mes = RUBRIQUES.filter((r) => peut(membre.role, r.droit));
  const [ici, setIci] = useState(() => (mes.find((r) => r.id !== "service" && (r.compte?.(e) ?? 0) > 0) ?? mes[0])?.id);
  if (!mes.length) return <main className="mx-auto max-w-6xl px-5 py-12"><h1 className="text-4xl">Rien à faire ici</h1><p className="mt-3 text-lg">Votre rôle n’a pas encore d’outil.</p></main>;
  return (
    <>
      {mes.length > 1 && (
        <nav aria-label="Rubriques" className="sticky top-0 z-10 bg-azur/95 backdrop-blur">
          <ul className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-5 py-3 [scrollbar-width:none]">
            {mes.map((r) => {
              const n = r.compte?.(e) ?? 0;
              return (
                <li key={r.id} className="shrink-0">
                  <button type="button" aria-current={ici === r.id ? "page" : undefined} onClick={() => { setIci(r.id); window.scrollTo(0, 0); }} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-white px-4 font-extrabold transition-colors aria-[current=page]:bg-nuit aria-[current=page]:text-white">
                    {r.nom}{n > 0 && <span className="grid min-w-7 place-items-center rounded-full bg-jaune px-1.5 text-sm text-nuit chiffres" aria-label={`${n} en attente`}>{n}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
      {ici === "service" ? <Service membre={membre} /> : (
        <main className="mx-auto max-w-4xl px-5 py-8 lg:py-12">
          {ici === "verifier" && <AVerifier />}
          {ici === "avis" && <Reponses />}
          {ici === "signalements" && <Signalements />}
        </main>
      )}
    </>
  );
}

function PriseDeService() {
  const { membres, restaurant } = useEtat();
  const [id, setId] = useState<Id | null>(null);
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState("");
  const qui = membres.find((m) => m.id === id);
  const entrer = async () => {
    if (!qui) return;
    const r = await connecterMembre(qui.id, code);
    if (r.ok) return;
    setErreur(r.erreur);
    setCode("");
  };
  return (
    <main className="min-h-svh bg-nuit px-5 py-14 text-white">
      <div className="mx-auto max-w-3xl">
        <Link href="/salle" className="inline-flex min-h-11 items-center font-semibold">{restaurant.nom}</Link>
        {qui ? (
          <form onSubmit={(ev) => { ev.preventDefault(); void entrer(); }} className="mt-2 max-w-md">
            <h1 className="titre-pub text-[clamp(2rem,8vw,3.25rem)] leading-[1.05]">Bonjour {qui.nom.split(" ")[0]}</h1>
            <div className="mt-8 grid gap-6 rounded-bloc bg-white p-6 text-nuit">
              {/* La personne vient de toucher son nom : le clavier s'ouvre sur le code. */}
              <Ligne label="Votre code" type="password" inputMode="numeric" autoComplete="current-password" maxLength={8} required autoFocus value={code} onChange={(ev) => { setCode(ev.target.value.replace(/\D/g, "")); setErreur(""); }} style={{ letterSpacing: "0.4em" }} />
              <Erreur>{erreur}</Erreur>
              <button type="submit" className={cn(bouton, "bg-bleu text-white")}>Entrer</button>
              <button type="button" onClick={() => { setId(null); setCode(""); setErreur(""); }} className="min-h-11 cursor-pointer font-bold underline">Ce n’est pas moi</button>
            </div>
          </form>
        ) : (
          <>
            <h1 className="titre-pub mt-2 text-[clamp(2rem,8vw,3.25rem)] leading-[1.05]">Qui êtes-vous&nbsp;?</h1>
            <p className="mt-4 text-xl font-semibold">Réservé à l’équipe du restaurant.</p>
            <ul className="mt-9 grid gap-3 sm:grid-cols-2">
              {membres.filter((m) => m.actif).map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => setId(m.id)} className="flex min-h-18 w-full cursor-pointer items-center justify-between gap-3 rounded-tuile bg-white px-5 text-left text-nuit transition-colors hover:bg-jaune">
                    <span className="text-xl font-extrabold">{m.nom}</span>
                    <span className="font-semibold">{NOM_ROLE[m.role]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </main>
  );
}

function Service({ membre }: { membre: Membre }) {
  const e = useEtat();
  const maintenant = useMaintenant();
  const [ouvert, setOuvert] = useState<Id | null>(null);
  const voitTout = membre.role !== "serveur";
  const recents = e.experiences.filter((x) => !estExpire(x, maintenant) && Date.parse(x.servieLe) <= Date.parse(maintenant) + 120_000 && (voitTout || x.serveurId === membre.id)).sort((a, b) => b.numero - a.numero);
  const visite = e.experiences.find((x) => x.id === ouvert);
  return (
    <main className="mx-auto grid max-w-6xl gap-10 px-5 py-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:py-12">
      {visite ? <TicketPret key={visite.id} visite={visite} onNouveau={() => setOuvert(null)} /> : <NouveauTicket onCree={(id) => { setOuvert(id); window.scrollTo(0, 0); }} />}
      <section aria-labelledby="recents">
        <h2 id="recents" className="text-2xl">Tickets encore valables</h2>
        {recents.length === 0 && <p className="mt-3 text-lg">Aucun pour le moment. Un ticket reste ici cinq heures.</p>}
        <ul className="mt-4 grid gap-2">
          {recents.map((x) => {
            const avis = e.avis.filter((a) => a.experienceId === x.id).length;
            return (
              <li key={x.id}>
                <button type="button" onClick={() => { setOuvert(x.id); window.scrollTo(0, 0); }} aria-current={x.id === ouvert || undefined} className="w-full cursor-pointer rounded-tuile bg-white px-4 py-3 text-left transition-colors hover:bg-mangue-pale aria-[current=true]:bg-jaune">
                  <span className="flex justify-between gap-3 text-lg font-extrabold"><span>Table {x.table}</span><span className="chiffres">{heureDe(x.servieLe)}</span></span>
                  <span className="block text-[0.98rem]">{x.annulee ? "Annulé" : `${pluriel(avis, "avis", "avis")} sur ${x.couverts}`}, n°&nbsp;{x.numero}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}

const rond = "grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-nuit text-white transition-transform active:scale-90 disabled:cursor-default disabled:bg-filet";
function Compteur({ nom, valeur, min, max, onChange }: { nom: string; valeur: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center gap-1">
      <button type="button" className={rond} disabled={valeur <= min} onClick={() => onChange(valeur - 1)} aria-label={`Moins : ${nom}`}><IconMoins size={20} strokeWidth={2.6} /></button>
      <output aria-label={nom} className="w-10 text-center text-xl font-extrabold chiffres">{valeur}</output>
      <button type="button" className={rond} disabled={valeur >= max} onClick={() => onChange(valeur + 1)} aria-label={`Plus : ${nom}`}><IconPlus size={20} strokeWidth={2.6} /></button>
    </div>
  );
}

function NouveauTicket({ onCree }: { onCree: (id: Id) => void }) {
  const e = useEtat();
  const [table, setTable] = useState("");
  const [couverts, setCouverts] = useState(2);
  const [q, setQ] = useState<Record<Id, number>>({});
  const [depense, setDepense] = useState("");
  const [erreur, setErreur] = useState("");
  const total = Object.values(q).reduce((n, x) => n + x, 0);
  const creer = async () => {
    const montant = depense.replace(/\D/g, "");
    const r = await creerVisite({ table, couverts, lignes: Object.entries(q).filter(([, n]) => n > 0).map(([platId, quantite]) => ({ platId, quantite })), depense: montant ? Number(montant) : null });
    if (r.ok) onCree(r.valeur);
    else setErreur(r.erreur);
  };
  return (
    <form onSubmit={(ev) => { ev.preventDefault(); void creer(); }}>
      <h1 className="text-[clamp(2.4rem,9vw,3.6rem)]">Nouveau ticket</h1>
      <div className="mt-6 flex flex-wrap items-end gap-x-10 gap-y-5">
        <div className="w-36"><Ligne label="Table" value={table} onChange={(ev) => setTable(ev.target.value)} maxLength={6} autoComplete="off" autoCapitalize="characters" required /></div>
        <div><p className="mb-2 text-lg font-bold">Personnes</p><Compteur nom="Personnes" valeur={couverts} min={1} max={30} onChange={setCouverts} /></div>
      </div>
      {[...e.categories].sort((a, b) => a.ordre - b.ordre).map((c) => {
        const plats = e.plats.filter((p) => p.categorieId === c.id && p.disponible);
        return plats.length === 0 ? null : (
          <fieldset key={c.id} className="mt-8">
            <legend className="text-2xl font-extrabold tracking-tight [font-variation-settings:'wdth'_80]">{c.nom}</legend>
            <ul className="mt-2 divide-y divide-filet rounded-tuile bg-white px-4">
              {plats.map((p) => (
                <li key={p.id} className="flex min-h-16 items-center justify-between gap-3">
                  <span className={cn("text-lg leading-tight", q[p.id] ? "font-extrabold" : "font-medium")}>{p.nom}</span>
                  <Compteur nom={p.nom} valeur={q[p.id] ?? 0} min={0} max={20} onChange={(n) => setQ({ ...q, [p.id]: n })} />
                </li>
              ))}
            </ul>
          </fieldset>
        );
      })}
      <div className="mt-8 max-w-sm"><Ligne label="Montant payé, en FCFA" aide="Facultatif. Il n’apparaît pas sur le ticket." inputMode="numeric" value={depense} onChange={(ev) => setDepense(ev.target.value)} maxLength={10} /></div>
      <div className="sticky bottom-0 -mx-5 mt-8 grid gap-3 bg-azur px-5 py-4">
        <Erreur>{erreur}</Erreur>
        <button type="submit" className={cn(bouton, "w-full bg-bleu text-white sm:w-fit sm:px-12")}>{total ? `Créer le ticket (${pluriel(total, "plat")})` : "Créer le ticket"}</button>
      </div>
    </form>
  );
}

function TicketPret({ visite, onNouveau }: { visite: Experience; onNouveau: () => void }) {
  const e = useEtat();
  const [erreur, setErreur] = useState("");
  const [confirme, setConfirme] = useState(false);
  const [impression, setImpression] = useState(false);
  useEffect(() => {
    if (!impression) return;
    const fin = () => setImpression(false);
    window.addEventListener("afterprint", fin, { once: true });
    window.print();
    return () => window.removeEventListener("afterprint", fin);
  }, [impression]);

  const lien = `${location.origin}/x/${encoderJeton(visite, e.plats, e.membres.map((m) => m.id))}`;
  const qr = tracerQr(lien);
  const avis = e.avis.filter((a) => a.experienceId === visite.id).length;
  const serveur = e.membres.find((m) => m.id === visite.serveurId)?.nom ?? "";
  const lignes = visite.lignes.map((l) => ({ plat: e.plats.find((p) => p.id === l.platId)?.nom ?? "Plat retiré", quantite: l.quantite }));
  const fin = heureDe(new Date(Date.parse(visite.servieLe) + VALIDITE_MS).toISOString());
  return (
    <section aria-labelledby="ticket-titre">
      <h1 id="ticket-titre" className="text-[clamp(2.4rem,9vw,3.6rem)]">Table {visite.table}</h1>
      {visite.annulee ? <p className="mt-3 text-xl font-semibold">Ce ticket est annulé. Son QR ne marche plus.</p> : (
        <>
          <p className="mt-2 text-xl font-semibold">Montrez cet écran au client, il scanne avec son téléphone.</p>
          <div className="mt-6 flex flex-col gap-8 sm:flex-row sm:items-start">
            <svg viewBox={`-3 -3 ${qr.size + 6} ${qr.size + 6}`} className="aspect-square w-full max-w-[24rem] rounded-bloc bg-white" shapeRendering="crispEdges" role="img" aria-label={`QR de la table ${visite.table}`}><path d={qr.d} fill="#0a1f66" /></svg>
            <div className="min-w-0">
              <ul className="text-lg">{lignes.map((l) => <li key={l.plat}><strong className="chiffres">{l.quantite}</strong> {l.plat}</li>)}</ul>
              <p className="mt-4">Valable jusqu’à {fin}.<br />{avis ? `${pluriel(avis, "avis reçu", "avis reçus")} sur ${visite.couverts}.` : `Aucun avis reçu, ${pluriel(visite.couverts, "possible")}.`}</p>
              <a href={lien} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center font-bold">Ouvrir la page du client</a>
            </div>
          </div>
        </>
      )}
      <div className="mt-7 flex flex-wrap gap-3">
        <button type="button" onClick={onNouveau} className={cn(bouton, "bg-bleu text-white")}>Nouveau ticket</button>
        {!visite.annulee && <button type="button" onClick={() => setImpression(true)} className={cn(bouton, "bg-white")}>Imprimer</button>}
        {!visite.annulee && !avis && (confirme
          ? <span className="flex items-center gap-2"><button type="button" onClick={async () => { const r = await annulerVisite(visite.id); if (!r.ok) setErreur(r.erreur); setConfirme(false); }} className={cn(bouton, "bg-bissap text-white")}>Oui, annuler</button><button type="button" onClick={() => setConfirme(false)} className="min-h-13 cursor-pointer px-2 font-bold underline">Garder</button></span>
          : <button type="button" onClick={() => setConfirme(true)} className="min-h-13 cursor-pointer px-3 font-bold underline">Annuler ce ticket</button>)}
      </div>
      <div className="mt-4"><Erreur>{erreur}</Erreur></div>
      {impression && createPortal(
        <div data-zone-impression className="hidden"><Ticket restaurant={e.restaurant.nom} numero={`n° ${visite.numero}`} table={visite.table} serveur={serveur} heure={heureDe(visite.servieLe)} date={dateCourte(visite.servieLe)} lignes={lignes} lienQr={lien} codeCourt={`Jusqu’à ${fin}`} /></div>,
        document.body,
      )}
    </section>
  );
}
