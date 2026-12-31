"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { bouton, titrePage } from "@/features/site/base";
import { Erreur, Ligne } from "@/features/site/Formulaire";
import { dateCourte, heureDe, initiales, pluriel } from "@/features/site/format";
import { useOperation } from "@/features/site/useOperation";
import { cn } from "@/ui/cn";
import { IconMoins, IconPlus } from "@/ui/icons";
import { Ticket, tracerQr } from "@/ui/Ticket";
import { annulerTicket, creerTicket, ouvrirSalle, quitterSalle, refaireQr, validerCadeau } from "./actions";
import { garderJeton, jetonDe } from "./qr";
import type { Salle, TicketSalle } from "./type";

const PANNE = { ok: false as const, erreur: "Pas de réponse. Vérifiez votre connexion et réessayez." };

/** L'écran du service : créer le ticket d'une table, montrer son QR, l'imprimer. Rien d'autre (D-34). */
export function Equipe({ salle, refuse, parLien }: { salle: Salle | null; refuse: string | null; parLien: boolean }) {
  const router = useRouter();
  const [erreur, setErreur] = useState(refuse ?? "");
  const [ouverture, ouvrir] = useTransition();
  // Le lien de la salle porte sa clé après le « # » : cette partie n'est jamais envoyée ni gardée par un serveur en chemin.
  useEffect(() => {
    const secret = location.hash.slice(1);
    if (!secret) return;
    history.replaceState(null, "", location.pathname);
    ouvrir(async () => {
      const r = await ouvrirSalle(secret).catch(() => PANNE);
      setErreur(r.ok ? "" : r.erreur);
    });
  }, []);
  // Les réponses des clients arrivent pendant que le serveur garde l'écran ouvert.
  const ouverte = !!salle;
  useEffect(() => {
    if (!ouverte) return;
    const id = setInterval(() => document.visibilityState === "visible" && router.refresh(), 15_000);
    return () => clearInterval(id);
  }, [ouverte, router]);

  if (!salle) return <SansAcces erreur={erreur} ouverture={ouverture} />;
  return (
    <div className="min-h-svh bg-azur text-nuit">
      <header className="bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
          <Link href={`/r/${salle.slug}`} className="mr-auto flex items-center gap-2.5 no-underline">
            <span aria-hidden className="grid size-11 place-items-center rounded-full bg-jaune font-extrabold">{initiales(salle.nom)}</span>
            <span className="font-extrabold">{salle.nom}</span>
          </Link>
          {parLien ? <button type="button" onClick={() => void quitterSalle()} className="min-h-11 cursor-pointer font-bold underline">Quitter</button>
            : <Link href="/mon-restaurant" className="inline-flex min-h-11 items-center font-bold">Mon restaurant</Link>}
        </div>
      </header>
      <Service salle={salle} />
    </div>
  );
}

function SansAcces({ erreur, ouverture }: { erreur: string; ouverture: boolean }) {
  return (
    <main className="min-h-svh bg-nuit px-5 py-14 text-white" aria-busy={ouverture}>
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="inline-flex min-h-11 items-center font-semibold">TablePulse</Link>
        <h1 className={cn(titrePage, "mt-2")}>{ouverture ? "Ouverture…" : "L’écran de la salle"}</h1>
        {!ouverture && <p className="mt-4 max-w-[44ch] text-xl">Ouvrez le lien de la salle donné par le responsable du restaurant. Ce téléphone s’en souviendra.</p>}
        <div className="mt-6 max-w-md"><Erreur>{erreur}</Erreur></div>
        {!ouverture && <Link href="/mon-restaurant" className="mt-6 inline-flex min-h-11 items-center font-semibold">Je suis le responsable du restaurant</Link>}
      </div>
    </main>
  );
}

function Service({ salle }: { salle: Salle }) {
  const [ouvert, setOuvert] = useState<string | null>(null);
  const montrer = (id: string | null) => { setOuvert(id); window.scrollTo(0, 0); };
  const ticket = salle.tickets.find((t) => t.id === ouvert);
  return (
    <main className="mx-auto grid max-w-6xl gap-10 px-5 py-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:py-12">
      {ticket ? <TicketPret key={ticket.id} ticket={ticket} salle={salle} onNouveau={() => montrer(null)} /> : <NouveauTicket salle={salle} onCree={montrer} />}
      <section aria-labelledby="recents">
        <h2 id="recents" className="text-2xl">Tickets encore valables</h2>
        {salle.tickets.length === 0 && <p className="mt-3 text-lg">Aucun pour le moment. Un ticket reste ici cinq heures.</p>}
        <ul className="mt-4 grid gap-2">
          {salle.tickets.map((t) => (
            <li key={t.id}>
              <button type="button" onClick={() => montrer(t.id)} aria-current={t.id === ouvert || undefined} className="w-full cursor-pointer rounded-tuile bg-white px-4 py-3 text-left transition-colors hover:bg-mangue-pale aria-[current=true]:bg-jaune">
                <span className="flex justify-between gap-3 text-lg font-extrabold"><span>Table {t.table}</span><span className="chiffres">{heureDe(t.servie_le)}</span></span>
                <span className="block text-[0.98rem]">{t.annule ? "Annulé" : `${pluriel(t.reponses, "réponse")} sur ${t.couverts}`}, n°&nbsp;{t.numero}</span>
              </button>
            </li>
          ))}
        </ul>
        <ValiderCadeau />
      </section>
    </main>
  );
}

/** Le client montre le code de son cadeau : la base vérifie qu'il est bien d'ici et ne sert qu'une fois. */
function ValiderCadeau() {
  const [code, setCode] = useState("");
  const [fait, setFait] = useState("");
  const { erreur, attente, faire } = useOperation();
  const valider = () => { setFait(""); faire(async () => { const r = await validerCadeau(code); if (r.ok) { setFait(`${r.valeur.recompense}, pour ${r.valeur.client}.`); setCode(""); } return r; }); };
  return (
    <form className="mt-10 grid gap-3" onSubmit={(ev) => { ev.preventDefault(); valider(); }}>
      <h2 className="text-2xl">Un client a un cadeau&nbsp;?</h2>
      <Ligne label="Son code" value={code} onChange={(ev) => setCode(ev.target.value)} maxLength={20} autoComplete="off" autoCapitalize="characters" required />
      <Erreur>{erreur}</Erreur>
      {fait && <p role="status" className="rounded-tuile bg-jaune px-4 py-3 text-lg font-semibold">À offrir&nbsp;: {fait}</p>}
      <button type="submit" disabled={attente} className={cn(bouton, "w-fit bg-nuit text-white")}>{attente ? "Un instant…" : "Valider le cadeau"}</button>
    </form>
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

function NouveauTicket({ salle, onCree }: { salle: Salle; onCree: (id: string) => void }) {
  const [table, setTable] = useState("");
  const [couverts, setCouverts] = useState(2);
  const [q, setQ] = useState<Record<string, number>>({});
  const [depense, setDepense] = useState("");
  const [erreur, setErreur] = useState("");
  const total = Object.values(q).reduce((n, x) => n + x, 0);
  const [envoi, setEnvoi] = useState(false);
  const creer = async () => {
    setErreur("");
    setEnvoi(true);
    const montant = depense.replace(/\D/g, "");
    const r = await creerTicket({ table, couverts, plats: Object.entries(q).filter(([, n]) => n > 0).map(([plat_id, quantite]) => ({ plat_id, quantite })), depense: montant ? Number(montant) : null }).catch(() => PANNE);
    if (r.ok) {
      garderJeton(r.valeur.id, r.valeur.jeton);
      return onCree(r.valeur.id);
    }
    setEnvoi(false);
    setErreur(r.erreur);
  };
  return (
    <form onSubmit={(ev) => { ev.preventDefault(); void creer(); }}>
      <h1 className="text-[clamp(2.4rem,9vw,3.6rem)]">Nouveau ticket</h1>
      <div className="mt-6 flex flex-wrap items-end gap-x-10 gap-y-5">
        <div className="w-36"><Ligne label="Table" value={table} onChange={(ev) => setTable(ev.target.value)} maxLength={6} autoComplete="off" autoCapitalize="characters" required /></div>
        <div><p className="mb-2 text-lg font-bold">Personnes</p><Compteur nom="Personnes" valeur={couverts} min={1} max={30} onChange={setCouverts} /></div>
      </div>
      {!salle.actif && <div className="mt-6"><Erreur>L’abonnement n’est pas actif. Contactez TablePulse pour créer de nouveaux tickets.</Erreur></div>}
      {salle.menu.map((c) => (
          <fieldset key={c.nom} className="mt-8">
            <legend className="text-2xl font-extrabold tracking-tight [font-variation-settings:'wdth'_80]">{c.nom}</legend>
            <ul className="mt-2 divide-y divide-filet rounded-tuile bg-white px-4">
              {c.plats.map((p) => (
                <li key={p.id} className="flex min-h-16 items-center justify-between gap-3">
                  <span className={cn("text-lg leading-tight", q[p.id] ? "font-extrabold" : "font-medium")}>{p.nom}</span>
                  <Compteur nom={p.nom} valeur={q[p.id] ?? 0} min={0} max={20} onChange={(n) => setQ({ ...q, [p.id]: n })} />
                </li>
              ))}
            </ul>
          </fieldset>
      ))}
      <div className="mt-8 max-w-sm"><Ligne label="Montant payé, en FCFA" aide="Facultatif. Il n’apparaît pas sur le ticket." inputMode="numeric" value={depense} onChange={(ev) => setDepense(ev.target.value)} maxLength={10} /></div>
      <div className="sticky bottom-0 -mx-5 mt-8 grid gap-3 bg-azur px-5 py-4">
        <Erreur>{erreur}</Erreur>
        <button type="submit" disabled={envoi || !salle.actif} className={cn(bouton, "w-full bg-bleu text-white sm:w-fit sm:px-12")}>{envoi ? "Création…" : total ? `Créer le ticket (${pluriel(total, "plat")})` : "Créer le ticket"}</button>
      </div>
    </form>
  );
}

function TicketPret({ ticket, salle, onNouveau }: { ticket: TicketSalle; salle: Salle; onNouveau: () => void }) {
  const [jeton, setJeton] = useState(() => jetonDe(ticket.id));
  const [attente, lancer] = useTransition();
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

  const refaire = () => lancer(async () => {
    const r = await refaireQr(ticket.id).catch(() => PANNE);
    if (!r.ok) return setErreur(r.erreur);
    garderJeton(ticket.id, r.valeur);
    setJeton(r.valeur);
  });
  const annuler = () => lancer(async () => {
    const r = await annulerTicket(ticket.id).catch(() => PANNE);
    if (!r.ok) setErreur(r.erreur);
    setConfirme(false);
  });

  const lien = jeton && `${location.origin}/x/${jeton}`;
  const qr = lien ? tracerQr(lien) : null;
  const lignes = ticket.plats.map((l) => ({ plat: l.nom, quantite: l.quantite }));
  const fin = heureDe(ticket.expire_le);
  return (
    <section aria-labelledby="ticket-titre">
      <h1 id="ticket-titre" className="text-[clamp(2.4rem,9vw,3.6rem)]">Table {ticket.table}</h1>
      {ticket.annule ? <p className="mt-3 text-xl font-semibold">Ce ticket est annulé. Son QR ne marche plus.</p> : (
        <>
          <p className="mt-2 text-xl font-semibold">{qr ? "Montrez cet écran au client, il scanne avec son téléphone." : "Ce QR a été créé sur un autre téléphone."}</p>
          <div className="mt-6 flex flex-col gap-8 sm:flex-row sm:items-start">
            {qr ? <svg viewBox={`-3 -3 ${qr.size + 6} ${qr.size + 6}`} className="aspect-square w-full max-w-[24rem] rounded-bloc bg-white" shapeRendering="crispEdges" role="img" aria-label={`QR de la table ${ticket.table}`}><path d={qr.d} fill="#0a1f66" /></svg>
              : <div className="max-w-[24rem]"><button type="button" disabled={attente} onClick={refaire} className={cn(bouton, "bg-bleu text-white")}>Refaire le QR ici</button><p className="mt-3">L’ancien QR ne marchera plus.</p></div>}
            <div className="min-w-0">
              <ul className="text-lg">{lignes.map((l) => <li key={l.plat}><strong className="chiffres">{l.quantite}</strong> {l.plat}</li>)}</ul>
              <p className="mt-4">Valable jusqu’à {fin}.<br />{ticket.reponses ? `${pluriel(ticket.reponses, "réponse reçue", "réponses reçues")} sur ${ticket.couverts}.` : `Aucune réponse pour l’instant, sur ${ticket.couverts}.`}</p>
              {lien && <a href={lien} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center font-bold">Ouvrir la page du client</a>}
            </div>
          </div>
        </>
      )}
      <div className="mt-7 flex flex-wrap gap-3">
        <button type="button" onClick={onNouveau} className={cn(bouton, "bg-bleu text-white")}>Nouveau ticket</button>
        {!ticket.annule && lien && <button type="button" onClick={() => setImpression(true)} className={cn(bouton, "bg-white")}>Imprimer</button>}
        {!ticket.annule && !ticket.reponses && (confirme
          ? <span className="flex items-center gap-2"><button type="button" disabled={attente} onClick={annuler} className={cn(bouton, "bg-bissap text-white")}>Oui, annuler</button><button type="button" onClick={() => setConfirme(false)} className="min-h-13 cursor-pointer px-2 font-bold underline">Garder</button></span>
          : <button type="button" onClick={() => setConfirme(true)} className="min-h-13 cursor-pointer px-3 font-bold underline">Annuler ce ticket</button>)}
      </div>
      <div className="mt-4"><Erreur>{erreur}</Erreur></div>
      {impression && lien && createPortal(
        <div data-zone-impression className="hidden"><Ticket restaurant={salle.nom} numero={`n° ${ticket.numero}`} table={ticket.table} heure={heureDe(ticket.servie_le)} date={dateCourte(ticket.servie_le)} lignes={lignes} lienQr={lien} codeCourt={`Jusqu’à ${fin}`} /></div>,
        document.body,
      )}
    </section>
  );
}
