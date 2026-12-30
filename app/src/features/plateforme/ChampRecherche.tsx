"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { cn } from "@/ui/cn";
import { IconCroix, IconLoupe } from "@/ui/icons";
import { adresse } from "./fil";

const PAUSE = 280;

/**
 * La recherche vit dans l'adresse et se fait dans la base : elle reste rapide avec des milliers de restaurants, se partage,
 * et marche sans JavaScript (le formulaire est envoyé). `garder` : les autres choix de la page, à conserver.
 */
export function ChampRecherche({ base, demande, garder = {}, etiquette, invite, className }: { base: string; demande: string; garder?: Record<string, string | undefined>; etiquette: string; invite: string; className?: string }) {
  const router = useRouter();
  const [attente, transition] = useTransition();
  const champ = useRef<HTMLInputElement>(null);
  const pret = useRef(false);
  const minuterie = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lancer = (texte: string) => transition(() => router.replace(adresse(base, { ...garder, q: texte.trim().slice(0, 60) }), { scroll: false }));

  // Ce qui a été tapé avant que la page soit prête (connexion lente) compte aussi.
  useEffect(() => {
    if (champ.current && champ.current.value.trim() !== demande) lancer(champ.current.value);
    return () => clearTimeout(minuterie.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois, à l'arrivée
  }, []);
  // La loupe ou Ctrl K : le curseur va dans le champ. Depuis cette page même, c'est une nouvelle recherche.
  const appelee = useSearchParams().has("chercher");
  useEffect(() => {
    if (appelee && champ.current) {
      if (pret.current) { clearTimeout(minuterie.current); champ.current.value = ""; }
      champ.current.focus({ preventScroll: true });
    }
    pret.current = true;
  }, [appelee]);
  // Le bouton Retour change l'adresse : le champ suit, sauf si la personne est en train d'écrire.
  useEffect(() => {
    if (champ.current && document.activeElement !== champ.current) champ.current.value = demande;
  }, [demande]);

  return (
    <form action={base} role="search" onSubmit={(e) => { e.preventDefault(); clearTimeout(minuterie.current); lancer(champ.current?.value ?? ""); champ.current?.blur(); }} className={cn("relative max-w-2xl", className)}>
      <label htmlFor="chercher" className="sr-only">{etiquette}</label>
      <IconLoupe size={24} strokeWidth={2.2} className={cn("pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-nuit", attente && "animate-pulse")} />
      {Object.entries(garder).map(([nom, v]) => v && <input key={nom} type="hidden" name={nom} value={v} />)}
      <input ref={champ} id="chercher" name="q" type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={60} defaultValue={demande} aria-busy={attente} placeholder={invite}
        onChange={(e) => { const texte = e.target.value; clearTimeout(minuterie.current); minuterie.current = setTimeout(() => lancer(texte), PAUSE); }}
        className="peer h-14 w-full rounded-full border border-nuit/40 bg-white pr-16 pl-14 text-lg text-nuit placeholder:text-taupe [&::-webkit-search-cancel-button]:hidden" />
      <button type="button" onClick={() => { clearTimeout(minuterie.current); if (champ.current) { champ.current.value = ""; champ.current.focus(); } lancer(""); }} aria-label="Effacer la recherche" className="absolute top-1/2 right-3 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-azur text-nuit peer-placeholder-shown:hidden"><IconCroix size={19} strokeWidth={2.2} /></button>
    </form>
  );
}
