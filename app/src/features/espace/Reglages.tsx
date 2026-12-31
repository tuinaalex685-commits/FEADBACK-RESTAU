"use client";

import { useState } from "react";
import type { Horaire } from "@/domain/types";
import { Confirmer } from "@/features/compte/Confirmer";
import { bouton } from "@/features/site/base";
import { ChoixPhotos, Erreur, Ligne, saisie, Zone } from "@/features/site/Formulaire";
import { dateCourte, nomJour, telephoneLisible } from "@/features/site/format";
import { useOperation } from "@/features/site/useOperation";
import { cn } from "@/ui/cn";
import { tracerQr } from "@/ui/Ticket";
import { changerPhoto, enregistrerFiche, fermerSalle, ouvrirSalle, quitter } from "./actions";
import { Tete, zoneTexte } from "./base";
import { ChoixVille } from "./Entree";
import type { FicheGeree } from "./type";

const titre2 = "text-[1.45rem]", partie = "grid gap-5 border-t border-filet pt-8";

export function Reglages({ f }: { f: FicheGeree }) {
  return (
    <div className="max-w-2xl">
      <Tete titre="Réglages" phrase="Tout ce que les clients voient sur votre page." />
      <PhotoRestaurant key={f.photo} f={f} />
      <Fiche f={f} />
      <LienSalle ouverteLe={f.salle_ouverte_le} />
      <div className="mt-10 border-t border-filet pt-6"><button type="button" onClick={() => void quitter()} className="min-h-11 cursor-pointer underline">Me déconnecter</button></div>
    </div>
  );
}

function PhotoRestaurant({ f }: { f: FicheGeree }) {
  const { erreur, attente, faire } = useOperation();
  return (
    <section className="mb-9">
      <h2 className={cn(titre2, "mb-3")}>Photo du restaurant</h2>
      <div className={cn(attente && "opacity-60")} aria-busy={attente}><ChoixPhotos photos={f.photo ? [f.photo] : []} max={1} label="Ajouter une photo" onChange={([p]) => faire(() => changerPhoto(f.slug, p ?? null))} /></div>
      {attente && <p role="status" className="mt-2">Enregistrement…</p>}
      <div className="mt-2"><Erreur>{erreur}</Erreur></div>
    </section>
  );
}

const SEMAINE = [1, 2, 3, 4, 5, 6, 0] as const;
type Jour = { ouvert: boolean; de: string; a: string };
const lireJours = (h: Horaire[]) => Object.fromEntries(SEMAINE.map((j) => { const x = h.find((y) => y.jour === j); return [j, x && !("ferme" in x) ? { ouvert: true, de: x.ouverture, a: x.fermeture } : { ouvert: !h.length, de: "10:00", a: "22:00" }]; })) as Record<number, Jour>;

function Fiche({ f }: { f: FicheGeree }) {
  const [x, setX] = useState({ accroche: f.accroche, description: f.description, ville: f.ville, quartier: f.quartier, adresse: f.adresse, telephone: f.telephone ? telephoneLisible(f.telephone) : "", whatsapp: f.whatsapp ? telephoneLisible(f.whatsapp) : "", points: String(f.points_par_visite) });
  const [lieu, setLieu] = useState<{ lat: number; lng: number } | null>(f.lat !== null && f.lng !== null ? { lat: f.lat, lng: f.lng } : null);
  const [ou, setOu] = useState<"" | "cherche" | "refus">("");
  const [jours, setJours] = useState(() => lireJours(f.horaires));
  const [fait, setFait] = useState(false);
  const { erreur, attente, faire } = useOperation();
  const champ = (c: keyof typeof x) => ({ value: x[c], onChange: (ev: { target: { value: string } }) => { setX({ ...x, [c]: ev.target.value }); setFait(false); } });
  const jour = (j: number, d: Partial<Jour>) => { setJours({ ...jours, [j]: { ...jours[j], ...d } }); setFait(false); };
  const localiser = () => {
    setOu("cherche");
    if (!navigator.geolocation) return setOu("refus");
    navigator.geolocation.getCurrentPosition((p) => { setLieu({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }); setOu(""); setFait(false); }, () => setOu("refus"), { enableHighAccuracy: true, timeout: 15_000 });
  };
  const envoyer = () => faire(() => enregistrerFiche(f.slug, {
    ...x, points: x.points ? Number(x.points) : NaN, lat: lieu?.lat ?? null, lng: lieu?.lng ?? null,
    horaires: SEMAINE.map((j) => (jours[j].ouvert ? { jour: j, ouverture: jours[j].de, fermeture: jours[j].a } : { jour: j, ferme: true as const })),
  }), () => setFait(true));
  const heure = "h-12 rounded-tuile border-2 border-nuit bg-white px-2 text-nuit";
  return (
    <form className="grid gap-9" onSubmit={(ev) => { ev.preventDefault(); setFait(false); envoyer(); }}>
      <section className={partie}>
        <h2 className={titre2}>Présentation</h2>
        <Ligne label="En une phrase" aide="Sous votre nom, tout en haut de la page." maxLength={140} placeholder="Grillades au feu de bois, tous les soirs" {...champ("accroche")} />
        <Zone label="Votre histoire" aide="Facultatif. La cuisine, l’ambiance, ce qui vous distingue.">{(id, a) => <textarea id={id} aria-describedby={a} rows={4} maxLength={1200} className={cn(saisie, zoneTexte)} {...champ("description")} />}</Zone>
      </section>
      <section className={partie}>
        <h2 className={titre2}>Vous trouver</h2>
        <ChoixVille valeur={x.ville} onChange={(ville) => { setX({ ...x, ville }); setFait(false); }} />
        <Ligne label="Quartier" maxLength={60} {...champ("quartier")} />
        <Ligne label="Adresse ou repère" maxLength={160} placeholder="Face à la pharmacie, à côté du marché" {...champ("adresse")} />
        <div>
          <p className="text-lg font-medium">Position sur la carte</p>
          <p className="text-taupe">{lieu ? "Enregistrée : vos clients ont un bouton « Itinéraire »." : "Faites-le depuis le restaurant, pour que vos clients aient l’itinéraire exact."}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2"><button type="button" onClick={localiser} disabled={ou === "cherche"} className={cn(bouton, "bg-azur text-nuit")}>{ou === "cherche" ? "Recherche…" : lieu ? "Refaire la position" : "Je suis au restaurant"}</button>{lieu && <a href={`https://www.google.com/maps/search/?api=1&query=${lieu.lat},${lieu.lng}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center px-2">Vérifier</a>}</div>
          {ou === "refus" && <div className="mt-2"><Erreur>Position introuvable. Autorisez la localisation pour ce site, puis réessayez.</Erreur></div>}
        </div>
        <Ligne label="Téléphone" type="tel" inputMode="tel" maxLength={25} {...champ("telephone")} />
        <Ligne label="WhatsApp" type="tel" inputMode="tel" maxLength={25} {...champ("whatsapp")} />
      </section>
      <section className={partie}>
        <div><h2 className={titre2}>Horaires</h2><p className="text-taupe">Une fermeture après minuit se note simplement&nbsp;: 18:00 à 01:00.</p></div>
        <ul className="divide-y divide-filet border-y border-filet">
          {SEMAINE.map((j) => (
            <li key={j} className="flex min-h-16 flex-wrap items-center gap-x-3 gap-y-1 py-2">
              <label className="flex min-h-11 w-36 cursor-pointer items-center gap-3 font-medium"><input type="checkbox" checked={jours[j].ouvert} onChange={(ev) => jour(j, { ouvert: ev.target.checked })} className="size-6 accent-bleu" /><span className="first-letter:uppercase">{nomJour(j)}</span></label>
              {jours[j].ouvert ? <span className="flex items-center gap-2"><input type="time" required aria-label={`Ouverture le ${nomJour(j)}`} value={jours[j].de} onChange={(ev) => jour(j, { de: ev.target.value })} className={heure} /> à <input type="time" required aria-label={`Fermeture le ${nomJour(j)}`} value={jours[j].a} onChange={(ev) => jour(j, { a: ev.target.value })} className={heure} /></span> : <span className="text-taupe">Fermé</span>}
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => { setJours(Object.fromEntries(SEMAINE.map((j) => [j, jours[1]]))); setFait(false); }} className="min-h-11 w-fit cursor-pointer underline">Mettre les horaires du lundi partout</button>
      </section>
      <section className={partie}>
        <h2 className={titre2}>Fidélité</h2>
        <Ligne label="Points donnés à chaque repas" aide="Le même nombre pour tous, avec ou sans avis." inputMode="numeric" maxLength={4} required value={x.points} onChange={(ev) => { setX({ ...x, points: ev.target.value.replace(/\D/g, "") }); setFait(false); }} />
      </section>
      <div className="sticky bottom-16 z-10 -mx-5 grid gap-2 border-t border-filet bg-white px-5 py-3 lg:bottom-0">
        <Erreur>{erreur}</Erreur>
        {fait && <p role="status" className="font-medium text-feuille">C’est enregistré.</p>}
        <button type="submit" disabled={attente} className={cn(bouton, "w-full bg-bleu text-white sm:w-fit")}>{attente ? "Enregistrement…" : "Enregistrer"}</button>
      </div>
    </form>
  );
}

/** Le lien des serveurs. Il n'est montré qu'à sa création ; un nouveau lien coupe l'ancien. */
function LienSalle({ ouverteLe }: { ouverteLe: string | null }) {
  const [lien, setLien] = useState("");
  const [copie, setCopie] = useState(false);
  const { erreur, attente, faire } = useOperation();
  const creer = () => { setCopie(false); faire(async () => { const r = await ouvrirSalle(); if (r.ok) setLien(`${location.origin}/equipe#${r.valeur}`); return r; }); };
  const qr = lien && tracerQr(lien);
  return (
    <section className="mt-9 grid justify-items-start gap-4 border-t border-filet pt-8">
      <div><h2 className={titre2}>Lien des serveurs</h2><p className="mt-1 max-w-[56ch] text-taupe">Il ouvre l’écran des tickets sur le téléphone des serveurs, sans leur donner accès au reste de votre espace.</p></div>
      {qr ? (
        <>
          <p className="font-medium">Scannez ce code avec le téléphone du serveur, ou envoyez-lui le lien.</p>
          <svg viewBox={`-3 -3 ${qr.size + 6} ${qr.size + 6}`} className="aspect-square w-full max-w-72 rounded-tuile border border-filet bg-white" shapeRendering="crispEdges" role="img" aria-label="QR du lien des serveurs"><path d={qr.d} fill="#0a1f66" /></svg>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void navigator.clipboard.writeText(lien).then(() => setCopie(true), () => setCopie(false))} className={cn(bouton, "bg-bleu text-white")}>{copie ? "Lien copié" : "Copier le lien"}</button>
            <a href={`https://wa.me/?text=${encodeURIComponent(`L’écran de la salle : ${lien}`)}`} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-azur text-nuit")}>Envoyer sur WhatsApp</a>
          </div>
          <p>Gardez-le pour votre équipe. Il ne sera plus affiché après cette page.</p>
        </>
      ) : ouverteLe ? (
        <>
          <p>Un lien est actif depuis le {dateCourte(ouverteLe)}.</p>
          <Confirmer action="Créer un nouveau lien" question="L’ancien lien ne marchera plus. Chaque serveur devra ouvrir le nouveau." oui="Créer le nouveau lien" onOui={creer} />
          <Confirmer action="Couper l’accès des serveurs" question="Plus aucun serveur ne pourra créer de ticket. Vous, oui." oui="Couper l’accès" onOui={() => faire(fermerSalle)} />
        </>
      ) : <button type="button" disabled={attente} onClick={creer} className={cn(bouton, "bg-nuit text-white")}>{attente ? "Un instant…" : "Créer le lien"}</button>}
      <Erreur>{erreur}</Erreur>
    </section>
  );
}
