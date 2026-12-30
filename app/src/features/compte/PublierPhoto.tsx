"use client";

import Link from "next/link";
import { useState } from "react";
import { bouton, cadre, Titre } from "@/features/site/base";
import { dateCourte } from "@/features/site/format";
import { ChoixPhotos, Erreur, Ligne, saisie, Zone } from "@/features/site/Formulaire";
import { publierStory } from "@/magasin/actions";
import { useEtat, usePret } from "@/magasin/magasin";
import { cn } from "@/ui/cn";
import { Connexion } from "./Connexion";

export function PublierPhoto() {
  const e = useEtat();
  const pret = usePret();
  const moi = e.session.clientId;
  const visites = e.experiences.filter((x) => moi && x.clientIds.includes(moi) && !x.annulee).sort((a, b) => b.servieLe.localeCompare(a.servieLe)).slice(0, 10);
  const [visiteId, setVisiteId] = useState("");
  const [platId, setPlatId] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [legende, setLegende] = useState("");
  const [accord, setAccord] = useState(false);
  const [erreur, setErreur] = useState("");
  const [envoye, setEnvoye] = useState(false);
  if (!pret) return <div className="min-h-svh bg-bleu" aria-busy="true"><h1 className="sr-only">Publier une photo</h1></div>;
  if (!moi) return <Connexion titre="Votre photo ici" phrase="Connectez-vous pour publier. On vérifie ainsi que vous étiez bien à table." />;
  const visite = visites.find((x) => x.id === visiteId) ?? visites[0];

  if (envoye)
    return (
      <div className="min-h-svh bg-jaune"><div className={cn(cadre, "pt-32 pb-20 lg:pt-44")}>
        <h1 className="titre-pub text-[clamp(3.1rem,14.5vw,8rem)] leading-[0.86]">Photo reçue</h1>
        <p className="mt-5 max-w-[38ch] text-xl font-semibold">L’équipe la regarde, puis elle rejoint Story Time. Vous suivez tout ça dans votre compte.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/compte" className={cn(bouton, "bg-nuit text-white")}>Mon compte</Link><Link href="/salle/story" className={cn(bouton, "bg-white")}>Story Time</Link></div>
      </div></div>
    );
  return (
    <>
      <Titre fond="bg-jaune text-nuit" phrase="Vous, vos amis, la table entière. L’équipe regarde chaque photo avant de l’afficher.">Votre photo ici</Titre>
      <div className={cn(cadre, "pt-10 pb-20")}>
        {!visite ? (
          <div className="max-w-2xl"><p className="text-xl font-semibold">Il faut d’abord une visite. Au prochain repas, scannez le QR de votre ticket : la photo pourra partir juste après.</p><Link href="/avis" className={cn(bouton, "mt-6 bg-bleu text-white")}>Comment ça marche</Link></div>
        ) : (
          <form className="grid max-w-2xl gap-8" onSubmit={async (ev) => {
            ev.preventDefault();
            const r = await publierStory({ photos, legende, experienceId: visite.id, platId: visite.lignes.some((l) => l.platId === platId) ? platId : null });
            if (!r.ok) return setErreur(r.erreur);
            setEnvoye(true);
            window.scrollTo(0, 0);
          }}>
            <div><p className="mb-2 text-lg font-bold">Une à trois photos</p><ChoixPhotos photos={photos} onChange={setPhotos} label="Ajouter" /></div>
            <Ligne label="La légende" aide="Une phrase, comme vous la diriez à un ami." value={legende} onChange={(ev) => setLegende(ev.target.value)} maxLength={120} required />
            <Zone label="La visite">{(id) => <select id={id} value={visite.id} onChange={(ev) => setVisiteId(ev.target.value)} className={cn(saisie, "h-13")}>{visites.map((x) => <option key={x.id} value={x.id}>{dateCourte(x.servieLe)}, table {x.table}</option>)}</select>}</Zone>
            <Zone label="Le plat sur la photo">{(id) => <select id={id} value={platId} onChange={(ev) => setPlatId(ev.target.value)} className={cn(saisie, "h-13")}><option value="">Aucun en particulier</option>{visite.lignes.map((l) => <option key={l.platId} value={l.platId}>{e.plats.find((p) => p.id === l.platId)?.nom}</option>)}</select>}</Zone>
            <label className="flex cursor-pointer items-start gap-3 text-lg"><input type="checkbox" required checked={accord} onChange={(ev) => setAccord(ev.target.checked)} className="mt-1 size-6 shrink-0 accent-nuit" /><span>Les personnes visibles sont d’accord pour apparaître sur le site.</span></label>
            <Erreur>{erreur}</Erreur>
            <button type="submit" className={cn(bouton, "w-full bg-bleu text-white sm:w-fit sm:px-12")}>Envoyer ma photo</button>
          </form>
        )}
      </div>
    </>
  );
}
