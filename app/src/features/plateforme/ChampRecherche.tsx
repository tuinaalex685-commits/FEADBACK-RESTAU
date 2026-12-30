"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useEffectEvent, useRef, useTransition } from "react";
import { cn } from "@/ui/cn";
import { IconCroix, IconLoupe } from "@/ui/icons";
import { adresseListe } from "./fil";

const PAUSE = 280;

/**
 * La recherche vit dans l'adresse et se fait dans la base : elle reste rapide avec des milliers de restaurants, se partage,
 * et marche sans JavaScript (le formulaire est envoyé). `garder` : les autres choix de l'adresse, à conserver.
 * Le champ est posé dans une enveloppe commune à la liste et à la recherche, donc il ne connaît l'adresse que par `Suivre`.
 */
export function ChampRecherche({ base, garder = [], etiquette, invite, className }: { base: string; garder?: string[]; etiquette: string; invite: string; className?: string }) {
  const router = useRouter();
  const [attente, transition] = useTransition();
  const champ = useRef<HTMLInputElement>(null);
  const minuterie = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lancer = (texte: string) => {
    clearTimeout(minuterie.current);
    const ici = new URLSearchParams(location.search), choix = Object.fromEntries(garder.map((c) => [c, ici.get(c) ?? undefined]));
    transition(() => router.replace(adresseListe(base, { ...choix, q: texte.trim().slice(0, 60) }), { scroll: false }));
  };
  useEffect(() => () => clearTimeout(minuterie.current), []);

  const suivre = (demande: string, appelee: boolean, arrivee: boolean) => {
    const c = champ.current;
    if (!c) return;
    // Ce qui a été tapé avant que la page soit prête (connexion lente) compte aussi.
    if (arrivee && c.value.trim() && c.value.trim() !== demande) lancer(c.value);
    // La loupe ou Ctrl K : le curseur va dans le champ, pour une nouvelle recherche.
    else if (appelee) { clearTimeout(minuterie.current); c.value = ""; }
    // Le bouton Retour change l'adresse : le champ suit, sauf si la personne est en train d'écrire.
    else if (document.activeElement !== c) c.value = demande;
    if (appelee) c.focus({ preventScroll: true });
  };

  return (
    <form action={`${base}/recherche`} role="search" onSubmit={(e) => { e.preventDefault(); lancer(champ.current?.value ?? ""); champ.current?.blur(); }} className={cn("relative max-w-2xl", className)}>
      <Suspense><Suivre faire={suivre} /></Suspense>
      <label htmlFor="chercher" className="sr-only">{etiquette}</label>
      <IconLoupe size={24} strokeWidth={2.2} className={cn("pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-nuit", attente && "animate-pulse")} />
      <input ref={champ} id="chercher" name="q" type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={60} aria-busy={attente} placeholder={invite}
        onChange={(e) => { const texte = e.target.value; clearTimeout(minuterie.current); minuterie.current = setTimeout(() => lancer(texte), PAUSE); }}
        className="peer h-14 w-full rounded-full border border-nuit/40 bg-white pr-16 pl-14 text-lg text-nuit placeholder:text-taupe [&::-webkit-search-cancel-button]:hidden" />
      <button type="button" onClick={() => { if (champ.current) { champ.current.value = ""; champ.current.focus(); } lancer(""); }} aria-label="Effacer la recherche" className="absolute top-1/2 right-3 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-azur text-nuit peer-placeholder-shown:hidden"><IconCroix size={19} strokeWidth={2.2} /></button>
    </form>
  );
}

/** À part, pour que le reste de la page soit prêt d'avance : seul ce morceau attend de connaître l'adresse. */
function Suivre({ faire }: { faire: (demande: string, appelee: boolean, arrivee: boolean) => void }) {
  const q = useSearchParams(), demande = q.get("q")?.trim().slice(0, 60) ?? "", appelee = q.has("chercher"), arrivee = useRef(true);
  const suivre = useEffectEvent(faire);
  useEffect(() => {
    suivre(demande, appelee, arrivee.current);
    arrivee.current = false;
  }, [demande, appelee]);
  return null;
}
