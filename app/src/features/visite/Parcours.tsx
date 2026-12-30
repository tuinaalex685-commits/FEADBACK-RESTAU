"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { bouton } from "@/features/site/base";
import { Canari } from "@/features/site/Canari";
import { heureDe, initiales, lienWhatsApp, pluriel } from "@/features/site/format";
import { prochaine } from "@/features/site/points";
import { lireVisite, soldePoints, type EtatVisite } from "@/magasin/actions";
import { useEtat, useMaintenant, usePret } from "@/magasin/magasin";
import { Scene3D } from "@/scenes/Scene3D";
import type { ApiSplash } from "@/scenes/splash";
import { cn } from "@/ui/cn";
import { IconAlerte, IconBulle } from "@/ui/icons";
import { FormulaireAvis } from "./FormulaireAvis";
import { FormulaireCompte } from "./FormulaireCompte";
import { FormulaireSignalement } from "./FormulaireSignalement";

const chargerSplash = () => import("@/scenes/splash");
type Etape = "choix" | "avis" | "signaler" | "merci" | "prevenu" | "points";

/** Ce que voit la personne qui scanne le QR de son ticket. Aucun compte n'est demandé avant l'envoi. */
export function Parcours({ jeton }: { jeton: string }) {
  const e = useEtat();
  const pret = usePret();
  const maintenant = useMaintenant();
  const [etape, setEtape] = useState<Etape>("choix");
  const [splash, setSplash] = useState<"non" | "charge" | "joue">("non");
  const [gagnes, setGagnes] = useState(0);
  const api = useRef<ApiSplash>(null);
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

  if (!pret) return <main className="min-h-svh bg-jaune" aria-busy="true"><h1 className="sr-only">Votre repas</h1></main>;
  const { statut, visite, places } = lireVisite(e, jeton, maintenant);
  const enCours = etape !== "choix";
  if (!visite || (statut !== "ouverte" && !enCours)) return <Ferme statut={statut} />;

  const serveur = e.membres.find((m) => m.id === visite.serveurId)?.nom;
  const plats = visite.lignes.flatMap((l) => e.plats.find((p) => p.id === l.platId) ?? []);
  const solde = e.session.clientId ? soldePoints(e, e.session.clientId) : 0;

  const publie = (points: number) => {
    setGagnes(points);
    if (!api.current) {
      setSplash("non");
      setEtape("merci");
      return;
    }
    setSplash("joue");
    api.current.jouer({ couvert: () => setEtape("merci"), fini: () => setSplash("non") });
  };

  if (etape === "points") {
    return (
      <main>
        <Entete nom={e.restaurant.nom} />
        <Canari gain={`+${pluriel(gagnes, "point")}`} phrase={prochaine(e, solde).phrase}>
          <Link href="/compte" className={cn(bouton, "bg-jaune text-nuit")}>Voir mon compte</Link>
          <Link href="/salle/commentaires" className={cn(bouton, "bg-white text-nuit")}>Lire les commentaires</Link>
        </Canari>
      </main>
    );
  }

  const fond = { choix: "bg-jaune", avis: "bg-white", signaler: "bg-azur", merci: "bg-orange", prevenu: "bg-azur" }[etape];
  return (
    <main className={cn("relative min-h-svh text-nuit", fond)}>
      <Entete nom={e.restaurant.nom} retour={etape === "avis" || etape === "signaler" ? () => setEtape("choix") : undefined} />
      <div className="mx-auto w-full max-w-3xl px-5 pt-28 pb-16">
        {etape === "choix" && (
          <>
            <h1 ref={titre} tabIndex={-1} className="titre-pub text-[clamp(3.2rem,16vw,7rem)] leading-[0.86] outline-none">Alors, c’était comment&nbsp;?</h1>
            <p className="mt-5 text-xl font-semibold">Table {visite.table}, servie à {heureDe(visite.servieLe)}{serveur ? ` par ${serveur}` : ""}. {plats.map((p) => p.nom).join(", ")}.</p>
            <div className="mt-9 grid gap-4 sm:grid-cols-2">
              <Carte icone={<IconBulle size={34} strokeWidth={2} />} titre="Donner mon avis" texte="Un mot par plat. Votre avis sera public." className="bg-bleu text-white" onClick={() => { setSplash("charge"); setEtape("avis"); }} />
              <Carte icone={<IconAlerte size={34} strokeWidth={2} />} titre="Signaler un problème" texte="En privé. Seule la direction le lira." className="bg-white" onClick={() => setEtape("signaler")} />
            </div>
            <p className="mt-6 font-semibold">{places > 1 ? `Chacun peut répondre avec ce même QR : il reste ${pluriel(places, "avis", "avis")}. Pas besoin de compte.`.replace(" :", "\u00a0:") : "Pas besoin de compte."}</p>
          </>
        )}
        {etape === "avis" && <FormulaireAvis jeton={jeton} plats={plats} titre={titre} occupe={splash === "joue"} onPublie={publie} />}
        {etape === "signaler" && <FormulaireSignalement jeton={jeton} titre={titre} onEnvoye={() => setEtape("prevenu")} />}
        {etape === "prevenu" && (
          <>
            <h1 ref={titre} tabIndex={-1} className="titre-pub text-[clamp(3rem,15vw,6.5rem)] leading-[0.88] outline-none">La direction est prévenue</h1>
            <p className="mt-5 max-w-[44ch] text-xl font-semibold">Votre message reste entre vous et elle. Si vous avez laissé un contact, on vous répondra dessus.</p>
            <p className="mt-3 max-w-[44ch] text-lg">Vous êtes encore à table&nbsp;? Appelez quelqu’un de l’équipe, on peut sûrement arranger ça tout de suite.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {statut === "ouverte" && <button type="button" onClick={() => { setSplash("charge"); setEtape("avis"); }} className={cn(bouton, "bg-bleu text-white")}>Donner aussi mon avis</button>}
              <Link href="/salle" className={cn(bouton, "bg-white")}>Voir le restaurant</Link>
            </div>
          </>
        )}
        {etape === "merci" && (
          <>
            <h1 ref={titre} tabIndex={-1} className="titre-pub text-[clamp(3.6rem,18vw,8rem)] leading-[0.85] outline-none">Merci, c’est servi&nbsp;!</h1>
            <p className="mt-5 max-w-[40ch] text-xl font-semibold">Votre avis est en ligne. Les photos, s’il y en a, apparaissent après un contrôle de l’équipe.</p>
            {gagnes > 0 ? (
              <button type="button" onClick={() => setEtape("points")} className={cn(bouton, "mt-8 bg-nuit text-white")}>Voir ce que j’ai gagné</button>
            ) : e.session.clientId ? null : (
              <FormulaireCompte points={e.restaurant.fidelite.pointsParVisite} onConnecte={(p) => { setGagnes(p); if (p > 0) setEtape("points"); }} />
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/salle/commentaires" className={cn(bouton, "bg-white")}>Voir mon avis en ligne</Link>
              {places > 0 && <button type="button" onClick={() => { setGagnes(0); setEtape("choix"); }} className={cn(bouton, "border-2 border-nuit")}>Passer à la personne suivante</button>}
            </div>
          </>
        )}
      </div>
      {splash !== "non" && (
        <div className="pointer-events-none fixed inset-0 z-50">
          <Scene3D charger={chargerSplash} onPrete={(a) => { api.current = a; }} />
        </div>
      )}
    </main>
  );
}

function Entete({ nom, retour }: { nom: string; retour?: () => void }) {
  return (
    <header className="absolute inset-x-0 top-0 z-20 px-3 pt-3">
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-2.5 rounded-full bg-white p-1.5 pr-3 text-nuit shadow-flottant">
        <Link href="/salle" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full no-underline">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-jaune font-extrabold tracking-tight">{initiales(nom)}</span>
          <span className="truncate font-extrabold tracking-tight [font-variation-settings:'wdth'_84]">{nom}</span>
        </Link>
        {retour && <button type="button" onClick={retour} className="min-h-11 cursor-pointer rounded-full px-3 font-bold underline">Retour</button>}
      </div>
    </header>
  );
}

function Carte({ icone, titre, texte, className, onClick }: { icone: ReactNode; titre: string; texte: string; className: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn("cursor-pointer rounded-bloc p-6 text-left transition-transform duration-150 ease-sortie active:scale-[0.97] sm:min-h-56", className)}>
      {icone}
      <span className="mt-4 block text-[1.9rem] leading-none font-extrabold tracking-tight [font-variation-settings:'wdth'_80] sm:mt-14">{titre}</span>
      <span className="mt-2 block text-[1.05rem] font-semibold">{texte}</span>
    </button>
  );
}

const MESSAGES: Record<Exclude<EtatVisite, "ouverte">, [string, string]> = {
  inconnue: ["Ce QR ne marche pas", "Le lien est incomplet. Scannez à nouveau le QR, ou demandez au serveur de l’afficher."],
  expiree: ["Ce ticket est passé", "Un ticket reste valable cinq heures après le repas. Au prochain passage, demandez votre QR avant de partir."],
  annulee: ["Ce ticket a été annulé", "Le serveur l’a remplacé ou retiré. Demandez-lui le bon QR."],
  complete: ["Toute la table a répondu", "Chaque personne servie a déjà donné son avis avec ce ticket. Merci à vous."],
};
function Ferme({ statut }: { statut: EtatVisite }) {
  const { restaurant } = useEtat();
  const [titre, texte] = MESSAGES[statut === "ouverte" ? "inconnue" : statut];
  return (
    <main className="min-h-svh bg-azur text-nuit">
      <Entete nom={restaurant.nom} />
      <div className="mx-auto w-full max-w-3xl px-5 pt-32 pb-16">
        <h1 className="titre-pub text-[clamp(3rem,15vw,6.5rem)] leading-[0.88]">{titre}</h1>
        <p className="mt-5 max-w-[42ch] text-xl font-semibold">{texte}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/salle/commentaires" className={cn(bouton, "bg-nuit text-white")}>Lire les commentaires</Link>
          {statut === "expiree" && <a href={lienWhatsApp(restaurant)} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-white")}>Écrire au restaurant</a>}
        </div>
      </div>
    </main>
  );
}
