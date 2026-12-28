"use client";

import { useRef, useState } from "react";
import { Scene3D } from "@/scenes/Scene3D";
import type { ApiPassage, Monde } from "@/scenes/passage";
import type { ApiPlat } from "@/scenes/plat";
import type { ApiRecompense } from "@/scenes/recompense";
import type { ApiSplash } from "@/scenes/splash";
import { cn } from "@/ui/cn";

const chargerPlat = () => import("@/scenes/plat");
const chargerSplash = () => import("@/scenes/splash");
const chargerRecompense = () => import("@/scenes/recompense");
const chargerPassage = () => import("@/scenes/passage");

const bouton =
  "inline-flex min-h-13 cursor-pointer items-center justify-center rounded-full px-7 text-lg font-extrabold transition-transform duration-150 ease-sortie active:scale-95 disabled:cursor-default disabled:opacity-60";
const lien = "min-h-11 cursor-pointer px-2 font-semibold underline";

export function Univers() {
  return (
    <main className="overflow-x-clip">
      <nav aria-label="Moments" className="fixed inset-x-0 top-3 z-50 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] gap-0.5 rounded-full bg-white p-1 text-nuit shadow-flottant">
        {[["plat", "Le plat"], ["avis", "L’avis"], ["cadeau", "Le cadeau"], ["passage", "Le passage"]].map(([id, nom]) => (
          <a key={id} href={`#${id}`} className="flex min-h-11 items-center rounded-full px-3 text-[0.95rem] font-bold whitespace-nowrap no-underline hover:bg-jaune sm:px-5">
            {nom}
          </a>
        ))}
      </nav>
      <Plat />
      <Avis />
      <Cadeau />
      <Passage />
    </main>
  );
}

/* ── Le plat vedette : premier écran de l'accueil ── */
function Plat() {
  const api = useRef<ApiPlat>(null);
  const [prete, setPrete] = useState(false);
  return (
    <section id="plat" className="relative isolate h-svh min-h-160 overflow-clip bg-bleu text-white">
      <h1 className="titre-pub absolute inset-x-0 top-[13svh] text-center text-[23vw] leading-[0.8] lg:top-[14svh] lg:text-[14vw]">
        Poulet <br className="lg:hidden" />
        braisé
      </h1>
      <Scene3D charger={chargerPlat} onPrete={(a) => { api.current = a; setPrete(!!a); }} repli={{ large: "/3d/repli/plat-large.webp", haut: "/3d/repli/plat-haut.webp" }} className="cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 px-5 pb-8 text-center lg:flex-row lg:items-end lg:justify-between lg:px-14 lg:pb-12 lg:text-left">
        <p className="max-w-[26ch] text-xl leading-snug font-semibold">Mariné la veille, saisi sur la braise, servi avec citron et piment frais.</p>
        <div className="pointer-events-auto flex items-center gap-3">
          <a href="#avis" className={cn(bouton, "bg-jaune text-nuit no-underline")}>Donner mon avis</a>
          {prete && <button type="button" className={lien} onClick={() => api.current?.rejouer()}>Revoir</button>}
        </div>
      </div>
    </section>
  );
}

/* ── L'avis publié : le liquide recouvre le formulaire et découvre le merci ── */
const MOTS = ["Décevant", "Moyen", "Correct", "Bon", "Excellent"];
function Avis() {
  const api = useRef<ApiSplash>(null);
  const [mot, setMot] = useState("Excellent");
  const [enCours, setEnCours] = useState(false);
  const [publie, setPublie] = useState(false);
  const merci = useRef<HTMLHeadingElement>(null);
  const publier = () => {
    const montrer = () => {
      setPublie(true);
      requestAnimationFrame(() => merci.current?.focus({ preventScroll: true }));
    };
    if (!api.current) return montrer();
    setEnCours(true);
    api.current.jouer({ couvert: montrer, fini: () => setEnCours(false) });
  };
  return (
    <section id="avis" className={cn("relative isolate grid min-h-svh items-center overflow-clip px-5 pt-24 pb-14 lg:px-14", publie ? "bg-orange text-nuit" : "bg-white text-nuit")}>
      {publie ? (
        <div className="mx-auto max-w-5xl text-center">
          <h2 ref={merci} tabIndex={-1} className="titre-pub text-[17vw] leading-[0.85] outline-none lg:text-[11rem]">Merci, c’est servi !</h2>
          <p className="mx-auto mt-6 max-w-[34ch] text-xl font-semibold">Votre avis sur le poulet braisé est en ligne.</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a href="#cadeau" className={cn(bouton, "bg-nuit text-white no-underline")}>Voir mes points</a>
            <button type="button" className={lien} disabled={enCours} onClick={() => setPublie(false)}>Écrire un autre avis</button>
          </div>
        </div>
      ) : (
        <form className="mx-auto grid w-full max-w-6xl gap-8 lg:grid-cols-[1fr_1fr] lg:gap-16" onSubmit={(e) => { e.preventDefault(); publier(); }}>
          <h2 className="titre-pub text-[14vw] leading-[0.88] lg:self-center lg:text-[7rem]">Alors, ce poulet ?</h2>
          <div className="grid content-start gap-6">
            <fieldset>
              <legend className="mb-3 text-lg font-bold">Votre appréciation</legend>
              <div className="flex flex-wrap gap-2">
                {MOTS.map((m) => (
                  <label key={m} className="flex min-h-12 cursor-pointer items-center rounded-full border-2 border-nuit px-4 font-bold transition-colors has-checked:bg-jaune has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-bleu">
                    <input type="radio" name="appreciation" value={m} checked={mot === m} onChange={() => setMot(m)} className="sr-only" />
                    {m}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="grid gap-3 text-lg font-bold">
              Un mot de plus
              <textarea name="texte" rows={4} maxLength={600} placeholder="La peau, la sauce, l’accueil…" className="w-full resize-none rounded-tuile border-2 border-nuit bg-white p-4 text-lg font-medium placeholder:text-nuit/70" />
            </label>
            <button type="submit" disabled={enCours} className={cn(bouton, "w-full bg-bleu text-white sm:w-fit")}>Publier mon avis</button>
          </div>
        </form>
      )}
      {/* Collé à l'écran : le liquide couvre tout ce que la personne voit, où que la page soit défilée. */}
      <Scene3D charger={chargerSplash} onPrete={(a) => { api.current = a; }} className="pointer-events-none z-10" />
    </section>
  );
}

/* ── La récompense : le canari s'ouvre quand des points arrivent vraiment ── */
function Cadeau() {
  const api = useRef<ApiRecompense>(null);
  const [etat, setEtat] = useState<"ferme" | "ouvre" | "gagne" | "fini">("ferme");
  const gagne = etat === "gagne" || etat === "fini";
  const ouvrir = () => {
    if (!api.current) return setEtat("fini");
    setEtat("ouvre");
    api.current.ouvrir({ gagne: () => setEtat("gagne"), fini: () => setEtat("fini") });
  };
  return (
    <section id="cadeau" className="relative isolate h-svh min-h-160 overflow-clip bg-bleu text-white">
      <Scene3D charger={chargerRecompense} onPrete={(a) => { api.current = a; if (!a) setEtat("ferme"); }} repli={{ large: "/3d/repli/cadeau-large.webp", haut: "/3d/repli/cadeau-haut.webp" }} />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between px-5 pt-22 pb-8 text-center lg:items-start lg:justify-center lg:gap-8 lg:px-14 lg:text-left">
        <div aria-live="polite" className="lg:max-w-[38vw]">
          <h2 key={gagne ? "points" : "titre"} className={cn("titre-pub text-[15vw] leading-[0.86] lg:text-[8.2vw]", gagne && "gagne", "transition-opacity duration-300", etat === "ouvre" && "opacity-0 lg:opacity-100")}>
            {gagne ? "+10 points" : "Il y a un cadeau dedans"}
          </h2>
          {gagne && <p className="mt-4 text-xl font-semibold">Encore 40 et le dessert est pour nous.</p>}
        </div>
        <button type="button" onClick={ouvrir} disabled={etat === "ouvre" || etat === "gagne"} className={cn(bouton, "pointer-events-auto bg-nuit text-white transition-opacity lg:bg-jaune lg:text-nuit", (etat === "ouvre" || etat === "gagne") && "opacity-0!")}>
          {etat === "fini" ? "Ouvrir encore" : "Ouvrir le canari"}
        </button>
      </div>
    </section>
  );
}

/* ── Le passage : on plonge dans l'assiette pour entrer dans Story Time ── */
function Passage() {
  const api = useRef<ApiPassage>(null);
  const [monde, setMonde] = useState<Monde>("commentaires");
  const [cible, setCible] = useState<Monde>("commentaires");
  const [enRoute, setEnRoute] = useState(false);
  const aller = (m: Monde) => {
    if (m === monde || enRoute) return;
    setCible(m);
    if (!api.current) return setMonde(m);
    setEnRoute(true);
    api.current.aller(m, () => { setMonde(m); setEnRoute(false); });
  };
  const story = monde === "story";
  return (
    <section id="passage" className={cn("relative isolate h-svh min-h-160 overflow-clip", story ? "bg-nuit text-white" : "bg-jaune text-nuit")}>
      <Scene3D charger={chargerPassage} onPrete={(a) => { api.current = a; if (!a) { setMonde("commentaires"); setCible("commentaires"); setEnRoute(false); } }} repli={{ large: `/3d/repli/${monde}-large.webp`, haut: `/3d/repli/${monde}-haut.webp` }} />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between px-5 pt-22 pb-8 text-center">
        <h2 aria-live="polite" className={cn("titre-pub leading-[0.86] transition-opacity duration-200", enRoute && "opacity-0", story ? "my-auto text-[14vw] lg:text-[9vw]" : "text-[13vw] lg:my-auto lg:flex lg:w-full lg:justify-between lg:px-[3vw] lg:text-[7.6vw]")}>
          {story ? "#StoryTime" : <><span>Ça parle</span> <span>à table</span></>}
        </h2>
        <div role="group" aria-label="Changer d’espace" className="pointer-events-auto flex gap-1 rounded-full bg-white p-1 text-nuit shadow-flottant">
          {(["commentaires", "story"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={cible === m} disabled={enRoute} onClick={() => aller(m)} className="min-h-12 cursor-pointer rounded-full px-5 text-lg font-extrabold transition-colors aria-pressed:bg-nuit aria-pressed:text-white">
              {m === "story" ? "Story Time" : "Commentaires"}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
