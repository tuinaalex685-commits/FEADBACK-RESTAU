"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { chercher } from "@/domain/recherche";
import type { RepasPublic } from "@/donnees/lire";
import { bouton, cadre, Photo } from "@/features/site/base";
import { pluriel, prix } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { IconCroix, IconLoupe } from "@/ui/icons";

const PAR_PAGE = 24;
const TRIS = [["nom", "Par nom"], ["prix", "Les moins chers d’abord"]] as const;

/** « On mange quoi ? » : les repas de tous les restaurants, avec leur prix et l'endroit où les trouver. */
export function FilRepas({ repas }: { repas: RepasPublic[] }) {
  const [saisie, setSaisie] = useState("");
  const [tri, setTri] = useState<"nom" | "prix">("nom");
  const [visibles, setVisibles] = useState(PAR_PAGE);
  const champ = useRef<HTMLInputElement>(null);
  const requete = useDeferredValue(saisie).trim();
  const trouves = requete ? chercher(repas.map((r) => ({ ...r, description: `${r.description} ${r.restaurant.nom} ${r.restaurant.ville}` })), requete) : repas;
  const liste = tri === "prix" ? [...trouves].sort((a, b) => a.prix - b.prix) : trouves;

  // Ce qui a été tapé avant que la page soit prête (connexion lente) compte aussi.
  useEffect(() => {
    if (champ.current?.value) setSaisie(champ.current.value);
  }, []);

  // Arrivée par la loupe ou Ctrl K : le curseur est déjà dans le champ.
  useEffect(() => {
    if (location.search.includes("chercher")) champ.current?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <header className="bg-orange text-nuit">
        <div className={cn(cadre, "pt-28 pb-10 lg:pt-40 lg:pb-14")}>
          <h1 className="titre-pub text-[clamp(3.1rem,14.5vw,9rem)] leading-[0.86]">On mange quoi ?</h1>
          <form role="search" onSubmit={(ev) => { ev.preventDefault(); champ.current?.blur(); }} className="relative mt-8 max-w-2xl">
            <label htmlFor="chercher" className="sr-only">Chercher un repas</label>
            <IconLoupe size={24} strokeWidth={2.2} className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2" />
            <input ref={champ} id="chercher" type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} value={saisie} onChange={(ev) => { setSaisie(ev.target.value); setVisibles(PAR_PAGE); }} placeholder="Poulet, tô, alloco…" className="h-17 w-full rounded-full bg-white pr-16 pl-14 text-xl font-bold placeholder:font-semibold placeholder:text-taupe [&::-webkit-search-cancel-button]:hidden" />
            {saisie && <button type="button" onClick={() => { setSaisie(""); champ.current?.focus(); }} aria-label="Effacer la recherche" className="absolute top-1/2 right-3 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-azur"><IconCroix size={19} strokeWidth={2.2} /></button>}
          </form>
        </div>
      </header>
      <div className={cn(cadre, "min-h-[50svh] py-10 lg:py-14")}>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <p role="status" className="text-lg font-bold">{liste.length ? pluriel(liste.length, "repas", "repas") : requete ? `Rien au menu pour « ${requete} »` : "Les premiers menus arrivent bientôt."}</p>
          <div role="group" aria-label="Trier" className="flex rounded-full bg-azur p-1">
            {TRIS.map(([t, nom]) => <button key={t} type="button" aria-pressed={tri === t} onClick={() => setTri(t)} className="min-h-11 cursor-pointer rounded-full px-4 font-bold transition-colors aria-pressed:bg-nuit aria-pressed:text-white">{nom}</button>)}
          </div>
        </div>
        {!liste.length && requete && <p className="max-w-[44ch] text-lg">Vérifiez l’orthographe, ou essayez un mot plus court.</p>}
        <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {liste.slice(0, visibles).map((p) => (
            <li key={p.id}>
              <Link href={`/r/${p.restaurant.slug}#plat-${p.slug}`} className={cn("group flex items-center gap-4 no-underline", p.photo && "sm:block")}>
                {p.photo && <span className="relative block size-28 shrink-0 overflow-hidden rounded-3xl bg-azur sm:aspect-[4/3] sm:size-auto"><Photo src={p.photo} alt="" sizes="(min-width: 1024px) 350px, (min-width: 640px) 46vw, 112px" className="transition-transform duration-700 ease-sortie group-hover:scale-105" /></span>}
                <span className={cn("block min-w-0 flex-1", p.photo ? "sm:mt-3.5" : "rounded-3xl bg-azur p-5")}>
                  <span className="block text-[1.3rem] leading-tight font-extrabold tracking-tight [font-variation-settings:'wdth'_88]">{p.nom}</span>
                  <span className="chiffres mt-1 block text-[1.1rem] font-extrabold">{p.disponible ? prix(p.prix) : "Pas aujourd’hui"}</span>
                  <span className="mt-0.5 block font-semibold">{p.restaurant.nom}, {p.restaurant.ville}</span>
                  {p.aime && p.aime.nombre > 0 && <span className={cn("mt-0.5 block text-[0.95rem]", p.photo ? "text-taupe" : "")}>Aimé par {p.aime.bons} clients sur {p.aime.nombre}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {liste.length > visibles && <button type="button" onClick={() => setVisibles((v) => v + PAR_PAGE)} className={cn(bouton, "mt-10 w-full bg-nuit text-white sm:w-fit")}>Voir d’autres repas</button>}
      </div>
    </>
  );
}
