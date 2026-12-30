"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { bouton } from "@/features/site/base";
import { Canari } from "@/features/site/Canari";
import { Erreur } from "@/features/site/Formulaire";
import { heureDe, initiales, pluriel } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { IconAlerte, IconBulle } from "@/ui/icons";
import { garderMesPoints } from "./actions";
import { FormulaireAvis } from "./FormulaireAvis";
import { FormulaireCompte } from "./FormulaireCompte";
import { FormulaireSignalement } from "./FormulaireSignalement";
import type { Gain, Visite } from "./type";

type Etape = "choix" | "avis" | "signaler" | "compte" | "merci" | "prevenu" | "points";
const titreEtape = "titre-pub text-[clamp(2rem,8vw,3.25rem)] leading-[1.05] outline-none";

/** Ce que voit la personne qui scanne le QR de son ticket. Aucun compte n'est demandé avant l'envoi. */
export function Parcours({ jeton, visite }: { jeton: string; visite: Visite }) {
  const { restaurant, moi, plats, places } = visite;
  const [etape, setEtape] = useState<Etape>("choix");
  const [gain, setGain] = useState<Gain | null>(null);
  // Le compte peut s'ouvrir pendant le parcours : la page ne se recharge pas pour autant.
  const [connecte, setConnecte] = useState(moi.compte);
  const [erreur, setErreur] = useState("");
  const [attente, lancer] = useTransition();
  const titre = useRef<HTMLHeadingElement>(null);
  const arrivee = useRef(true);

  useEffect(() => {
    if (arrivee.current) {
      arrivee.current = false;
      return;
    }
    window.scrollTo(0, 0);
    titre.current?.focus({ preventScroll: true });
  }, [etape]);

  const chez = `/r/${restaurant.slug}`;
  if (etape === "choix") {
    if (moi.avis) return <QrFerme statut="fait" restaurant={restaurant} />;
    if (visite.statut !== "ouverte") return <QrFerme statut={visite.statut} restaurant={restaurant} />;
  }

  const recevoir = (g: Gain | null) => {
    setConnecte(true);
    setGain(g);
    setEtape(g && g.points > 0 ? "points" : "merci");
  };
  const garder = () => lancer(async () => {
    setErreur("");
    const r = await garderMesPoints(jeton);
    if (r.ok) recevoir(r.valeur.points ? r.valeur : { ...r.valeur, note: "Vos points d’aujourd’hui sont déjà dans votre compte." });
    else setErreur(r.erreur);
  });

  if (etape === "points" && gain) {
    return (
      <main>
        <Entete restaurant={restaurant} />
        <Canari gain={`+${pluriel(gain.points, "point")}`} phrase={`Vous avez maintenant ${pluriel(gain.solde, "point")} chez ${restaurant.nom}.`}>
          <Link href="/compte" className={cn(bouton, "bg-nuit text-white")}>Voir mon compte</Link>
          <Link href={`${chez}/avis`} className={cn(bouton, "bg-white text-nuit")}>Lire les avis</Link>
        </Canari>
      </main>
    );
  }

  const fond = { choix: "bg-jaune", avis: "bg-white", signaler: "bg-azur", compte: "bg-jaune", merci: "bg-orange", prevenu: "bg-azur", points: "bg-jaune" }[etape];
  return (
    <main className={cn("relative min-h-svh text-nuit", fond)}>
      <Entete restaurant={restaurant} retour={etape === "avis" || etape === "signaler" || etape === "compte" ? () => setEtape("choix") : undefined} />
      <div className="mx-auto w-full max-w-3xl px-5 pt-28 pb-16">
        {etape === "choix" && (
          <>
            <h1 ref={titre} tabIndex={-1} className={titreEtape}>Alors, c’était comment&nbsp;?</h1>
            <p className="mt-5 text-xl font-normal">Table {visite.table}, servie à {heureDe(visite.servie_le)}. {plats.map((p) => p.nom).join(", ")}.</p>
            <div className="mt-9 grid gap-4 sm:grid-cols-2">
              <Carte icone={<IconBulle size={34} strokeWidth={2} />} titre="Donner mon avis" texte="Un mot par plat. Votre avis sera public." className="bg-bleu text-white" onClick={() => setEtape("avis")} />
              <Carte icone={<IconAlerte size={34} strokeWidth={2} />} titre="Signaler un problème" texte="En privé. Seule la direction le lira." className="bg-white" onClick={() => setEtape("signaler")} />
            </div>
            {!moi.confirmee && !moi.maison && (
              <p className="mt-5"><button type="button" disabled={attente} onClick={connecte ? garder : () => setEtape("compte")} className="min-h-11 cursor-pointer text-lg font-medium underline">Pas d’avis, je garde juste mes {pluriel(restaurant.points_par_visite, "point")}</button></p>
            )}
            <div className="mt-3"><Erreur>{erreur}</Erreur></div>
            <p className="mt-4 font-normal">{places > 1 ? <>Chacun peut répondre avec ce même QR&nbsp;: il reste {pluriel(places, "place")}. Pas besoin de compte.</> : "Pas besoin de compte."}</p>
          </>
        )}
        {etape === "avis" && <FormulaireAvis jeton={jeton} restaurant={restaurant} plats={plats} connecte={connecte} titre={titre} onPublie={(points) => { setGain(points ? { points, solde: 0 } : null); setEtape("merci"); }} />}
        {etape === "signaler" && <FormulaireSignalement jeton={jeton} titre={titre} onEnvoye={() => setEtape("prevenu")} />}
        {etape === "compte" && (
          <>
            <h1 ref={titre} tabIndex={-1} className={titreEtape}>Vos points vous attendent</h1>
            <FormulaireCompte points={restaurant.points_par_visite} jeton={jeton} onConnecte={recevoir} />
          </>
        )}
        {etape === "prevenu" && (
          <>
            <h1 ref={titre} tabIndex={-1} className={titreEtape}>La direction est prévenue</h1>
            <p className="mt-5 max-w-[44ch] text-xl font-normal">Votre message reste entre vous et elle. Si vous avez laissé un contact, on vous répondra dessus.</p>
            <p className="mt-3 max-w-[44ch] text-lg">Vous êtes encore à table&nbsp;? Appelez quelqu’un de l’équipe, on peut sûrement arranger ça tout de suite.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {visite.statut === "ouverte" && !moi.avis && <button type="button" onClick={() => setEtape("avis")} className={cn(bouton, "bg-bleu text-white")}>Donner aussi mon avis</button>}
              <Link href={chez} className={cn(bouton, "bg-white")}>Voir le restaurant</Link>
            </div>
          </>
        )}
        {etape === "merci" && (
          <>
            <h1 ref={titre} tabIndex={-1} className={titreEtape}>Merci, c’est servi&nbsp;!</h1>
            <p className="mt-5 max-w-[40ch] text-xl font-normal">{gain?.note ?? "Votre avis est en ligne sur la page du restaurant."}</p>
            {gain && gain.points > 0 && <p className="mt-6 text-2xl font-semibold">+{pluriel(gain.points, "point")} dans votre compte</p>}
            {!connecte && <FormulaireCompte points={restaurant.points_par_visite} jeton={jeton} onConnecte={recevoir} />}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`${chez}/avis`} className={cn(bouton, "bg-white")}>Lire les avis du restaurant</Link>
              {connecte ? <Link href="/compte" className={cn(bouton, "bg-nuit text-white")}>Voir mon compte</Link>
                : visite.statut === "ouverte" && places > 0 && <button type="button" onClick={() => { setGain(null); setEtape("choix"); }} className={cn(bouton, "border-2 border-nuit")}>Passer à la personne suivante</button>}
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function Entete({ restaurant, retour }: { restaurant?: { nom: string; slug: string }; retour?: () => void }) {
  const nom = restaurant?.nom ?? "TablePulse";
  return (
    <header className="absolute inset-x-0 top-0 z-20 px-3 pt-3">
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-2.5 rounded-full bg-white p-1.5 pr-3 text-nuit shadow-flottant">
        <Link href={restaurant ? `/r/${restaurant.slug}` : "/"} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full no-underline">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-jaune font-semibold tracking-tight">{initiales(nom)}</span>
          <span className="truncate font-semibold tracking-tight [font-variation-settings:'wdth'_108]">{nom}</span>
        </Link>
        {retour && <button type="button" onClick={retour} className="min-h-11 cursor-pointer rounded-full px-3 font-medium underline">Retour</button>}
      </div>
    </header>
  );
}

function Carte({ icone, titre, texte, className, onClick }: { icone: ReactNode; titre: string; texte: string; className: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn("cursor-pointer rounded-bloc p-6 text-left transition-transform duration-150 ease-sortie active:scale-[0.97] sm:min-h-56", className)}>
      {icone}
      <span className="mt-4 block text-[1.9rem] leading-none font-semibold tracking-tight [font-variation-settings:'wdth'_108] sm:mt-14">{titre}</span>
      <span className="mt-2 block text-[1.05rem] font-normal">{texte}</span>
    </button>
  );
}

const MESSAGES = {
  inconnue: ["Ce QR ne marche pas", "Le lien est incomplet ou a été remplacé. Scannez à nouveau le QR, ou demandez au serveur de l’afficher."],
  panne: ["La page n’a pas pu s’ouvrir", "Vérifiez votre connexion, puis scannez à nouveau le QR."],
  expiree: ["Ce ticket est passé", "Un ticket reste valable cinq heures après le repas. Au prochain passage, demandez votre QR avant de partir."],
  annulee: ["Ce ticket a été annulé", "Le serveur l’a remplacé ou retiré. Demandez-lui le bon QR."],
  complete: ["Toute la table a répondu", "Chaque personne servie est déjà comptée avec ce ticket. Merci à vous."],
  fait: ["Votre avis est en ligne", "Vous avez déjà répondu pour ce repas. Merci, et à la prochaine."],
} as const;
export function QrFerme({ statut, restaurant }: { statut: keyof typeof MESSAGES; restaurant?: { nom: string; slug: string } }) {
  const [titre, texte] = MESSAGES[statut];
  return (
    <main className="min-h-svh bg-azur text-nuit">
      <Entete restaurant={restaurant} />
      <div className="mx-auto w-full max-w-3xl px-5 pt-32 pb-16">
        <h1 className={titreEtape}>{titre}</h1>
        <p className="mt-5 max-w-[42ch] text-xl font-normal">{texte}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={restaurant ? `/r/${restaurant.slug}/avis` : "/commentaires"} className={cn(bouton, "bg-nuit text-white")}>Lire les avis</Link>
          {statut === "fait" && <Link href="/compte" className={cn(bouton, "bg-white")}>Voir mon compte</Link>}
        </div>
      </div>
    </main>
  );
}
