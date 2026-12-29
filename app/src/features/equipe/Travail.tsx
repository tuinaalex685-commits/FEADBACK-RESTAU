"use client";

import { useState } from "react";
import { MOTIFS_RETRAIT } from "@/domain/appreciations";
import type { Avis, Id, StatutSignalement } from "@/domain/types";
import { texteCommentaire } from "@/domain/indicateurs";
import { bouton, Photo } from "@/features/site/base";
import { Erreur, saisie } from "@/features/site/Formulaire";
import { dateCourte, heureDe, pluriel } from "@/features/site/format";
import { deciderPhotoAvis, publierContenu, repondre, retirerContenu, retirerReponse, suivreSignalement, type Resultat } from "@/magasin/actions";
import { useEtat } from "@/magasin/magasin";
import type { Etat } from "@/magasin/type";
import { cn } from "@/ui/cn";

/* Petits outils communs aux onglets de l'équipe. */

const carte = "rounded-bloc bg-white p-5 sm:p-6";
export const Vide = ({ titre, texte }: { titre: string; texte: string }) => (
  <div className={cn(carte, "mt-6")}><p className="text-2xl font-extrabold">{titre}</p><p className="mt-2 text-lg">{texte}</p></div>
);

const auteur = (e: Etat, clientId: Id | null, pseudo: string | null = null) => e.clients.find((c) => c.id === clientId)?.nomAffichage ?? pseudo ?? "Client sans compte";
const nomPlat = (e: Etat, id: Id | null) => (id ? e.plats.find((p) => p.id === id)?.nom ?? null : null);
const tableDe = (e: Etat, experienceId: Id) => e.experiences.find((x) => x.id === experienceId)?.table;

/** Garde le message d'erreur d'une action à côté de son bouton. */
function useAction() {
  const [erreur, setErreur] = useState("");
  const lancer = async (r: Promise<Resultat<unknown>>) => { const x = await r; setErreur(x.ok ? "" : x.erreur); return x.ok; };
  return { erreur, lancer };
}

/** Retirer un contenu exige un motif de la liste publique : un avis négatif n'en fait jamais partie. */
function Retirer({ libelle, onRetirer }: { libelle: string; onRetirer: (motif: string) => Promise<boolean> }) {
  const [ouvert, setOuvert] = useState(false);
  const [motif, setMotif] = useState("");
  if (!ouvert) return <button type="button" onClick={() => setOuvert(true)} className={cn(bouton, "bg-white ring-2 ring-nuit ring-inset")}>{libelle}</button>;
  return (
    <fieldset className="mt-2 w-full rounded-tuile bg-azur p-4">
      <legend className="sr-only">Motif du retrait</legend>
      <p className="font-bold">Pour quel motif ? L’auteur le verra.</p>
      <div className="mt-2 grid gap-1 sm:grid-cols-2">
        {MOTIFS_RETRAIT.map((m) => (
          <label key={m} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-tuile px-3 font-semibold has-checked:bg-jaune">
            <input type="radio" name="motif" checked={motif === m} onChange={() => setMotif(m)} className="size-5 accent-nuit" />{m}
          </label>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={!motif} onClick={() => void onRetirer(motif).then((fait) => fait && setOuvert(false))} className={cn(bouton, "bg-bissap text-white disabled:opacity-40")}>Retirer</button>
        <button type="button" onClick={() => setOuvert(false)} className="min-h-11 cursor-pointer px-3 font-bold underline">Annuler</button>
      </div>
    </fieldset>
  );
}

/* ── À vérifier : photos Story Time, photos d'avis, contenus signalés ── */

export function AVerifier() {
  const e = useEtat();
  const stories = e.story.filter((s) => s.moderation === "en_attente");
  const photos = e.avis.flatMap((a) => a.photos.map((p, i) => ({ a, p, i })).filter((x) => x.p.statut === "en_attente"));
  const signales = e.signalementsContenu.filter((s) => s.statut === "a_traiter");
  const total = stories.length + photos.length + signales.length;
  return (
    <section aria-labelledby="t-verif">
      <h1 id="t-verif" className="text-[clamp(2.2rem,8vw,3.4rem)]">À vérifier</h1>
      <p className="mt-2 text-lg">{total ? `${pluriel(total, "élément attend", "éléments attendent")} votre décision. Rien n’apparaît sur le site avant.` : "Les photos des clients passent ici avant d’apparaître sur le site."}</p>
      {total === 0 && <Vide titre="Tout est à jour" texte="Aucune photo ni aucun signalement en attente." />}
      {stories.length > 0 && <h2 className="mt-10 text-2xl">Story Time</h2>}
      <ul className="mt-4 grid gap-5">
        {stories.map((s) => <StoryAVerifier key={s.id} id={s.id} />)}
      </ul>
      {photos.length > 0 && <h2 className="mt-10 text-2xl">Photos jointes aux avis</h2>}
      <ul className="mt-4 grid gap-5 sm:grid-cols-2">
        {photos.map(({ a, p, i }) => <PhotoAvisAVerifier key={`${a.id}-${i}`} avis={a} index={i} src={p.src} plat={nomPlat(e, p.platId)} />)}
      </ul>
      {signales.length > 0 && <h2 className="mt-10 text-2xl">Signalés par des visiteurs</h2>}
      <ul className="mt-4 grid gap-5">
        {signales.map((s) => <ContenuSignale key={s.id} type={s.cible.type} id={s.cible.id} motif={s.motif} />)}
      </ul>
    </section>
  );
}

function StoryAVerifier({ id }: { id: Id }) {
  const e = useEtat();
  const { erreur, lancer } = useAction();
  const s = e.story.find((x) => x.id === id)!;
  return (
    <li className={carte}>
      <p className="text-lg"><strong>{auteur(e, s.clientId)}</strong>, le {dateCourte(s.creeLe)} à {heureDe(s.creeLe)}{nomPlat(e, s.platId) ? `, ${nomPlat(e, s.platId)}` : ""}</p>
      <div className="mt-4 flex gap-3 overflow-x-auto">
        {s.photos.map((src, i) => <span key={i} className="relative block aspect-[4/5] w-44 shrink-0 overflow-hidden rounded-tuile bg-azur sm:w-56"><Photo src={src} alt={`Photo ${i + 1} de ${s.photos.length}`} sizes="224px" /></span>)}
      </div>
      <p className="mt-4 text-xl font-semibold">« {s.legende} »</p>
      <p className="mt-2 text-taupe">Vérifiez : pas de personne montrée sans son accord, pas de numéro ni d’adresse visibles.</p>
      <div className="mt-4 flex flex-wrap items-start gap-3">
        <button type="button" onClick={() => void lancer(publierContenu("story", s.id))} className={cn(bouton, "bg-bleu text-white")}>Publier</button>
        <Retirer libelle="Refuser" onRetirer={(m) => lancer(retirerContenu("story", s.id, m))} />
      </div>
      <div className="mt-3"><Erreur>{erreur}</Erreur></div>
    </li>
  );
}

function PhotoAvisAVerifier({ avis, index, src, plat }: { avis: Avis; index: number; src: string; plat: string | null }) {
  const e = useEtat();
  const { erreur, lancer } = useAction();
  return (
    <li className={carte}>
      <span className="relative block aspect-square overflow-hidden rounded-tuile bg-azur"><Photo src={src} alt={plat ? `Photo de ${plat}` : "Photo d’un client"} sizes="(min-width: 640px) 40vw, 90vw" /></span>
      <p className="mt-3"><strong>{auteur(e, avis.clientId, avis.pseudo)}</strong>{plat ? `, ${plat}` : ""}</p>
      <div className="mt-3 flex flex-wrap items-start gap-3">
        <button type="button" onClick={() => void lancer(deciderPhotoAvis(avis.id, index, true))} className={cn(bouton, "bg-bleu text-white")}>Publier</button>
        <Retirer libelle="Refuser" onRetirer={(m) => lancer(deciderPhotoAvis(avis.id, index, false, m))} />
      </div>
      <div className="mt-3"><Erreur>{erreur}</Erreur></div>
    </li>
  );
}

function ContenuSignale({ type, id, motif }: { type: "avis" | "story"; id: Id; motif: string }) {
  const e = useEtat();
  const { erreur, lancer } = useAction();
  const avis = type === "avis" ? e.avis.find((a) => a.id === id) : null;
  const story = type === "story" ? e.story.find((s) => s.id === id) : null;
  if (!avis && !story) return null;
  return (
    <li className={carte}>
      <p className="font-bold text-bissap">Signalé pour : {motif}</p>
      {avis && <><p className="mt-2"><strong>Avis de {auteur(e, avis.clientId, avis.pseudo)}</strong>, {dateCourte(avis.creeLe)}</p><p className="mt-1 text-lg">{texteCommentaire(avis) ?? "Avis sans commentaire."}</p></>}
      {story && <><p className="mt-2"><strong>Story de {auteur(e, story.clientId)}</strong></p><div className="mt-3 flex gap-3 overflow-x-auto">{story.photos.map((src, i) => <span key={i} className="relative block aspect-[4/5] w-40 shrink-0 overflow-hidden rounded-tuile bg-azur"><Photo src={src} alt="" sizes="160px" /></span>)}</div><p className="mt-2 text-lg">« {story.legende} »</p></>}
      <p className="mt-3 text-taupe">Un avis négatif reste en ligne. On ne retire que pour un motif de la liste.</p>
      <div className="mt-3 flex flex-wrap items-start gap-3">
        <button type="button" onClick={() => void lancer(publierContenu(type, id))} className={cn(bouton, "bg-bleu text-white")}>Laisser en ligne</button>
        <Retirer libelle="Retirer" onRetirer={(m) => lancer(retirerContenu(type, id, m))} />
      </div>
      <div className="mt-3"><Erreur>{erreur}</Erreur></div>
    </li>
  );
}

/* ── Avis : répondre publiquement ─────────────────────────────── */

export function Reponses() {
  const e = useEtat();
  const [filtre, setFiltre] = useState<"sans" | "tous">("sans");
  const liste = e.avis.filter((a) => a.moderation === "publie" && (filtre === "tous" || !a.reponse)).sort((a, b) => b.creeLe.localeCompare(a.creeLe)).slice(0, 40);
  return (
    <section aria-labelledby="t-avis">
      <h1 id="t-avis" className="text-[clamp(2.2rem,8vw,3.4rem)]">Avis</h1>
      <p className="mt-2 text-lg">Votre réponse est publique, sous l’avis. Restez courtois, même face à une critique.</p>
      <div role="group" aria-label="Filtrer" className="mt-5 flex gap-2">
        {([["sans", "Sans réponse"], ["tous", "Tous"]] as const).map(([v, nom]) => <button key={v} type="button" aria-pressed={filtre === v} onClick={() => setFiltre(v)} className="min-h-11 cursor-pointer rounded-full bg-white px-4 font-bold aria-pressed:bg-nuit aria-pressed:text-white">{nom}</button>)}
      </div>
      {liste.length === 0 && <Vide titre={filtre === "sans" ? "Tous les avis ont une réponse" : "Aucun avis pour le moment"} texte="Les nouveaux avis arrivent ici dès qu’un client scanne son QR." />}
      <ul className="mt-6 grid gap-5">{liste.map((a) => <AvisAReponse key={a.id} avis={a} />)}</ul>
    </section>
  );
}

function AvisAReponse({ avis }: { avis: Avis }) {
  const e = useEtat();
  const { erreur, lancer } = useAction();
  const [texte, setTexte] = useState("");
  const plats = avis.notesPlats.map((n) => nomPlat(e, n.platId)).filter(Boolean).join(", ");
  return (
    <li className={carte}>
      <p className="text-lg"><strong>{auteur(e, avis.clientId, avis.pseudo)}</strong>, {dateCourte(avis.creeLe)}{tableDe(e, avis.experienceId) ? `, table ${tableDe(e, avis.experienceId)}` : ""}</p>
      {plats && <p className="text-taupe">{plats}</p>}
      <p className="mt-2 text-lg">{texteCommentaire(avis) ?? "Avis sans commentaire, notes seulement."}</p>
      {avis.reponse ? (
        <div className="mt-4 rounded-tuile bg-azur p-4">
          <p className="font-bold">Votre réponse</p><p className="mt-1">{avis.reponse.texte}</p>
          <button type="button" onClick={() => void lancer(retirerReponse(avis.id))} className="mt-2 min-h-11 cursor-pointer font-bold underline">Supprimer la réponse</button>
        </div>
      ) : (
        <form className="mt-4 grid gap-3" onSubmit={(ev) => { ev.preventDefault(); void lancer(repondre(avis.id, texte)).then((fait) => fait && setTexte("")); }}>
          <label className="font-bold" htmlFor={`r-${avis.id}`}>Répondre</label>
          <textarea id={`r-${avis.id}`} value={texte} onChange={(ev) => setTexte(ev.target.value)} maxLength={600} rows={3} className={cn(saisie, "py-3")} />
          <button type="submit" className={cn(bouton, "w-fit bg-bleu text-white")}>Publier la réponse</button>
        </form>
      )}
      <div className="mt-3"><Erreur>{erreur}</Erreur></div>
    </li>
  );
}

/* ── Signalements privés venus du QR ──────────────────────────── */

const NOM_STATUT: Record<StatutSignalement, string> = { nouveau: "Nouveau", en_cours: "En cours", traite: "Traité" };

export function Signalements() {
  const e = useEtat();
  const [voirTraites, setVoirTraites] = useState(false);
  const liste = e.signalements.filter((s) => voirTraites || s.statut !== "traite").sort((a, b) => b.creeLe.localeCompare(a.creeLe));
  return (
    <section aria-labelledby="t-sig">
      <h1 id="t-sig" className="text-[clamp(2.2rem,8vw,3.4rem)]">Signalements</h1>
      <p className="mt-2 text-lg">Les problèmes envoyés par les clients depuis leur QR. Ils ne sont jamais publics.</p>
      <label className="mt-5 flex min-h-11 w-fit cursor-pointer items-center gap-3 font-bold"><input type="checkbox" checked={voirTraites} onChange={(ev) => setVoirTraites(ev.target.checked)} className="size-5 accent-nuit" />Voir aussi les signalements traités</label>
      {liste.length === 0 && <Vide titre="Aucun signalement en cours" texte="Quand un client signale un problème, il arrive ici avec sa table et l’heure." />}
      <ul className="mt-6 grid gap-5">{liste.map((s) => <SignalementPrive key={s.id} id={s.id} />)}</ul>
    </section>
  );
}

function SignalementPrive({ id }: { id: Id }) {
  const e = useEtat();
  const { erreur, lancer } = useAction();
  const [note, setNote] = useState("");
  const s = e.signalements.find((x) => x.id === id)!;
  const changer = (statut: StatutSignalement) => void lancer(suivreSignalement(s.id, statut, note)).then((fait) => fait && setNote(""));
  return (
    <li className={carte}>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className={cn("rounded-full px-3 py-1 font-extrabold", s.statut === "nouveau" ? "bg-bissap text-white" : s.statut === "en_cours" ? "bg-jaune" : "bg-azur")}>{NOM_STATUT[s.statut]}</span>
        <span className="font-semibold">{s.sujet}{tableDe(e, s.experienceId) ? `, table ${tableDe(e, s.experienceId)}` : ""}, {dateCourte(s.creeLe)} à {heureDe(s.creeLe)}</span>
      </p>
      <p className="mt-3 text-lg">{s.message}</p>
      <p className="mt-2 text-taupe">{s.contact ? `Le client accepte d’être recontacté : ${s.contact}` : "Le client n’a pas laissé de contact."}</p>
      {s.suivi.length > 0 && (
        <ul className="mt-4 grid gap-2 border-l-4 border-jaune pl-4">
          {s.suivi.map((n, i) => <li key={i}><span className="font-bold">{e.membres.find((m) => m.id === n.membreId)?.nom ?? "Équipe"}</span>, {dateCourte(n.le)} : {n.texte}</li>)}
        </ul>
      )}
      <label className="mt-4 block font-bold" htmlFor={`n-${s.id}`}>Note interne (facultative)</label>
      <textarea id={`n-${s.id}`} value={note} onChange={(ev) => setNote(ev.target.value)} maxLength={400} rows={2} className={cn(saisie, "mt-2 py-3")} />
      <div className="mt-3 flex flex-wrap gap-3">
        {s.statut !== "en_cours" && s.statut !== "traite" && <button type="button" onClick={() => changer("en_cours")} className={cn(bouton, "bg-jaune text-nuit")}>Je m’en occupe</button>}
        {s.statut !== "traite" ? <button type="button" onClick={() => changer("traite")} className={cn(bouton, "bg-bleu text-white")}>Marquer comme réglé</button> : <button type="button" onClick={() => changer("en_cours")} className={cn(bouton, "bg-white ring-2 ring-nuit ring-inset")}>Rouvrir</button>}
      </div>
      <div className="mt-3"><Erreur>{erreur}</Erreur></div>
    </li>
  );
}
