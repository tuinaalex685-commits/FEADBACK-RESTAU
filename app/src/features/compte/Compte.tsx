"use client";

import Link from "next/link";
import { useState } from "react";
import type { Avis, Client, PublicationStory } from "@/domain/types";
import { Avatar, bouton, cadre, Photo } from "@/features/site/base";
import { Canari } from "@/features/site/Canari";
import { dateCourte } from "@/features/site/format";
import { ChoixPhotos, Erreur, Ligne, saisie, Zone } from "@/features/site/Formulaire";
import { enCommentaire } from "@/features/site/lecture";
import { prochaine } from "@/features/site/points";
import { contester, modifierProfil, ouvrirCadeau, seDeconnecter, soldePoints, supprimerCompte, supprimerMaStory, supprimerMonAvis } from "@/magasin/actions";
import { useEtat, usePret } from "@/magasin/magasin";
import { cn } from "@/ui/cn";
import { Confirmer } from "./Confirmer";
import { Connexion } from "./Connexion";

const ONGLETS = [["points", "Points"], ["avis", "Mes avis"], ["photos", "Mes photos"], ["profil", "Profil"]] as const;
type Onglet = (typeof ONGLETS)[number][0];

export function Compte() {
  const e = useEtat();
  const pret = usePret();
  const [onglet, setOnglet] = useState<Onglet>("points");
  const [cadeau, setCadeau] = useState<string | null>(null);
  const moi = e.clients.find((c) => c.id === e.session.clientId);
  if (!pret) return <div className="min-h-svh bg-bleu" aria-busy="true"><h1 className="sr-only">Mon compte</h1></div>;
  if (!moi) return <Connexion titre="Vos repas rapportent" phrase="Chaque visite ajoute des points, quel que soit votre avis. Ils donnent droit à des plats offerts." />;

  const ouvert = e.attributions.find((a) => a.id === cadeau);
  if (ouvert)
    return (
      <Canari gain={e.recompenses.find((r) => r.id === ouvert.recompenseId)?.nom ?? "Un cadeau"} phrase={`Donnez le code ${ouvert.code} au serveur.`}>
        <button type="button" onClick={() => { void ouvrirCadeau(ouvert.id); setCadeau(null); window.scrollTo(0, 0); }} className={cn(bouton, "bg-jaune text-nuit")}>Revenir à mon compte</button>
      </Canari>
    );

  const solde = soldePoints(e, moi.id);
  const suite = prochaine(e, solde);
  return (
    <>
      <header className="bg-bleu text-white">
        <div className={cn(cadre, "pt-28 pb-10 lg:pt-36")}>
          <div className="flex items-center gap-4">
            <Avatar nom={moi.nomAffichage} src={moi.avatar} taille="size-16 text-2xl" fond="bg-jaune text-nuit" />
            <h1 className="text-[2.2rem]">{moi.nomAffichage}</h1>
          </div>
          <p className="titre-pub mt-7 text-[clamp(4.5rem,24vw,11rem)] leading-[0.8] chiffres">{solde}<span className="ml-4 inline-block text-[0.32em] tracking-tight">{solde > 1 ? "points" : "point"}</span></p>
          {suite.cible !== null && <div role="img" aria-label={`${solde} points sur ${suite.cible}`} className="mt-7 h-4 max-w-xl overflow-hidden rounded-full bg-nuit"><div className="h-full rounded-full bg-jaune" style={{ width: `${Math.max(4, Math.min(100, (solde / suite.cible) * 100))}%` }} /></div>}
          <p className="mt-3 max-w-[44ch] text-xl font-semibold">{suite.phrase}</p>
        </div>
      </header>
      <div className={cn(cadre, "pt-6 pb-20")}>
        <div role="group" aria-label="Parties du compte" className="-mx-5 flex gap-1 overflow-x-auto px-5 [scrollbar-width:none]">
          {ONGLETS.map(([id, nom]) => <button key={id} type="button" aria-pressed={onglet === id} onClick={() => setOnglet(id)} className="min-h-12 shrink-0 cursor-pointer rounded-full px-3 font-extrabold max-sm:grow sm:px-4 transition-colors aria-pressed:bg-nuit aria-pressed:text-white">{nom}</button>)}
        </div>
        <div className="mt-8 max-w-3xl">
          {onglet === "points" && <Points moi={moi} solde={solde} onOuvrir={(id) => { setCadeau(id); window.scrollTo(0, 0); }} />}
          {onglet === "avis" && <MesAvis moi={moi} />}
          {onglet === "photos" && <MesPhotos moi={moi} />}
          {onglet === "profil" && <MonProfil key={moi.id} moi={moi} />}
        </div>
      </div>
    </>
  );
}

const titre2 = "text-[1.9rem]";

function Points({ moi, solde, onOuvrir }: { moi: Client; solde: number; onOuvrir: (id: string) => void }) {
  const e = useEtat();
  const cadeaux = e.attributions.filter((a) => a.clientId === moi.id);
  const lignes = e.transactions.filter((t) => t.clientId === moi.id).sort((a, b) => b.le.localeCompare(a.le));
  return (
    <div className="grid gap-12">
      {cadeaux.length > 0 && (
        <section>
          <h2 className={titre2}>Vos cadeaux</h2>
          <ul className="mt-4 grid gap-3">
            {cadeaux.map((a) => {
              const nom = e.recompenses.find((r) => r.id === a.recompenseId)?.nom ?? "Récompense";
              const neuf = a.statut === "attribuee" && !e.cadeauxOuverts?.includes(a.id);
              return (
                <li key={a.id} className={cn("flex flex-wrap items-center justify-between gap-3 rounded-tuile p-5", a.statut === "attribuee" ? "bg-jaune" : "bg-azur")}>
                  {neuf ? (
                    <><p className="text-xl font-extrabold">Un cadeau vous attend</p><button type="button" onClick={() => onOuvrir(a.id)} className={cn(bouton, "bg-nuit text-white")}>Ouvrir le canari</button></>
                  ) : (
                    <>
                      <div><p className="text-xl font-extrabold">{nom}</p><p>{a.statut === "attribuee" ? "Donnez ce code au serveur" : a.statut === "utilisee" && a.utiliseLe ? `Utilisé le ${dateCourte(a.utiliseLe)}` : "N’est plus valable"}</p></div>
                      {a.statut === "attribuee" && <strong className="font-data text-2xl">{a.code}</strong>}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <section>
        <h2 className={titre2}>Ce que valent vos points</h2>
        <ul className="mt-4 divide-y divide-filet">
          {e.recompenses.filter((r) => r.actif && r.points > 0).sort((a, b) => a.points - b.points).map((r) => (
            <li key={r.id} className="flex items-baseline justify-between gap-5 py-4">
              <div><p className="text-lg font-extrabold">{r.nom}</p><p>{r.description}</p>{solde >= r.points && <p className="font-bold text-feuille">Vous pouvez la demander au serveur.</p>}</div>
              <p className="shrink-0 text-lg font-extrabold chiffres">{r.points} points</p>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className={titre2}>Historique</h2>
        {lignes.length === 0 && <p className="mt-3 text-lg">Aucun point pour l’instant. Scannez le QR de votre prochain ticket, chaque visite rapporte {e.restaurant.fidelite.pointsParVisite} points.</p>}
        <ul className="mt-3 divide-y divide-filet">
          {lignes.map((t) => <li key={t.id} className="flex justify-between gap-4 py-3"><span>{t.detail}<span className="block text-[0.95rem] text-taupe">{dateCourte(t.le)}</span></span><strong className="chiffres">{t.points > 0 ? "+" : "−"}{Math.abs(t.points)}</strong></li>)}
        </ul>
      </section>
    </div>
  );
}

/** Où en est une publication : l'auteur voit toujours pourquoi un contenu n'est pas en ligne, et peut contester une fois. */
function Etat({ type, x }: { type: "avis" | "story"; x: Avis | PublicationStory }) {
  const [texte, setTexte] = useState("");
  const [erreur, setErreur] = useState("");
  if (x.moderation === "en_attente") return <p className="mt-1 font-bold">En attente de contrôle par l’équipe.</p>;
  if (!x.retrait) return null;
  return (
    <div className="mt-3 rounded-tuile bg-bissap-pale p-4">
      <p className="font-bold">Retiré : {x.retrait.motif.toLowerCase()}.</p>
      {x.retrait.contestation ? <p className="mt-1">Votre contestation est envoyée. La direction va relire.</p> : (
        <form className="mt-3 grid gap-3" onSubmit={async (ev) => { ev.preventDefault(); const r = await contester(type, x.id, texte); if (!r.ok) setErreur(r.erreur); }}>
          <Zone label="Pas d’accord ?">{(id) => <textarea id={id} rows={2} maxLength={400} value={texte} onChange={(ev) => setTexte(ev.target.value)} className={cn(saisie, "resize-none py-3")} />}</Zone>
          <Erreur>{erreur}</Erreur>
          <button type="submit" className={cn(bouton, "w-fit bg-nuit text-white")}>Contester</button>
        </form>
      )}
    </div>
  );
}

function MesAvis({ moi }: { moi: Client }) {
  const e = useEtat();
  const liste = e.avis.filter((a) => a.clientId === moi.id).sort((a, b) => b.creeLe.localeCompare(a.creeLe)).map((a) => enCommentaire(e, a));
  if (!liste.length) return <p className="text-xl font-semibold">Vous n’avez pas encore donné d’avis. Au prochain repas, scannez le QR de votre ticket.</p>;
  return (
    <ul className="divide-y divide-filet">
      {liste.map((c) => (
        <li key={c.avis.id} className="py-6 first:pt-0">
          <p className="text-taupe">{dateCourte(c.avis.creeLe)}, {c.plats.map((p) => p.plat.nom).join(", ")}</p>
          <p className="mt-1.5 text-[1.18rem]">{c.texte ?? "Sans commentaire écrit."}</p>
          <Etat type="avis" x={c.avis} />
          <div className="mt-2"><Confirmer action="Supprimer" question="Cet avis disparaîtra du site. Vos points restent." oui="Supprimer l’avis" onOui={() => void supprimerMonAvis(c.avis.id)} /></div>
        </li>
      ))}
    </ul>
  );
}

function MesPhotos({ moi }: { moi: Client }) {
  const e = useEtat();
  const liste = e.story.filter((s) => s.clientId === moi.id).sort((a, b) => b.creeLe.localeCompare(a.creeLe));
  return (
    <>
      <Link href="/compte/photo" className={cn(bouton, "bg-bleu text-white")}>Publier une photo</Link>
      {!liste.length && <p className="mt-6 text-xl font-semibold">Vos photos publiées dans Story Time seront ici.</p>}
      <ul className="mt-8 grid gap-8 sm:grid-cols-2">
        {liste.map((s) => (
          <li key={s.id}>
            <span className="relative block aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-azur"><Photo src={s.photos[0]} alt={s.legende} sizes="(min-width: 640px) 360px, 92vw" /></span>
            <p className="mt-3 text-lg font-extrabold">{s.legende}</p>
            <Etat type="story" x={s} />
            <Confirmer action="Supprimer" question="Cette photo disparaîtra de Story Time." oui="Supprimer la photo" onOui={() => void supprimerMaStory(s.id)} />
          </li>
        ))}
      </ul>
    </>
  );
}

function MonProfil({ moi }: { moi: Client }) {
  const [nom, setNom] = useState(moi.nomAffichage);
  const [avatar, setAvatar] = useState(moi.avatar);
  const [visible, setVisible] = useState(moi.profilVisible);
  const [retour, setRetour] = useState<{ ok: boolean; texte: string } | null>(null);
  return (
    <div className="grid gap-12">
      <form className="grid gap-7" onSubmit={async (ev) => { ev.preventDefault(); const r = await modifierProfil({ nomAffichage: nom.trim(), avatar, profilVisible: visible }); setRetour(r.ok ? { ok: true, texte: "C’est enregistré." } : { ok: false, texte: r.erreur }); }}>
        <Ligne label="Nom affiché" value={nom} onChange={(ev) => setNom(ev.target.value)} maxLength={30} required />
        <div><p className="mb-2 text-lg font-bold">Photo de profil</p><ChoixPhotos max={1} photos={avatar ? [avatar] : []} onChange={(p) => setAvatar(p[0] ?? null)} label="Choisir" /></div>
        <label className="flex cursor-pointer items-start gap-3 text-lg"><input type="checkbox" checked={visible} onChange={(ev) => setVisible(ev.target.checked)} className="mt-1 size-6 shrink-0 accent-nuit" /><span><strong>Les autres membres peuvent ouvrir mon profil</strong><span className="block text-taupe">Ils y voient votre nom, vos avis et vos photos. Jamais votre numéro ni vos points.</span></span></label>
        {retour && (retour.ok ? <p role="status" className="font-bold text-feuille">{retour.texte}</p> : <Erreur>{retour.texte}</Erreur>)}
        <button type="submit" className={cn(bouton, "w-fit bg-bleu text-white")}>Enregistrer</button>
      </form>
      <div className="grid justify-items-start gap-2 border-t border-filet pt-6">
        {moi.profilVisible && <Link href={`/membre/${moi.id}`} className="inline-flex min-h-11 items-center font-semibold">Voir mon profil comme les autres</Link>}
        <button type="button" onClick={() => { void seDeconnecter(); window.scrollTo(0, 0); }} className="min-h-11 cursor-pointer font-semibold underline">Me déconnecter</button>
        <Confirmer action="Supprimer mon compte" question="Vos points, vos photos et votre numéro seront effacés. Vos avis restent, sans votre nom." oui="Tout supprimer" onOui={() => { void supprimerCompte(); window.scrollTo(0, 0); }} />
      </div>
    </div>
  );
}
