"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { chercher } from "@/domain/recherche";
import type { RepasPublic } from "@/donnees/lire";
import { bouton, cadre, Photo, Titre } from "@/features/site/base";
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
      <Titre photo="/ambiance/assiette.jpg" suite={
          <form role="search" onSubmit={(ev) => { ev.preventDefault(); champ.current?.blur(); }} className="relative mt-8 max-w-2xl">
            <label htmlFor="chercher" className="sr-only">Chercher un repas</label>
            <IconLoupe size={24} strokeWidth={2.2} className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-nuit" />
            <input ref={champ} id="chercher" type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} value={saisie} onChange={(ev) => { setSaisie(ev.target.value); setVisibles(PAR_PAGE); }} placeholder="Poulet, tô, alloco…" className="h-17 w-full rounded-full bg-white pr-16 pl-14 text-lg text-nuit placeholder:text-taupe [&::-webkit-search-cancel-button]:hidden" />
            {saisie && <button type="button" onClick={() => { setSaisie(""); champ.current?.focus(); }} aria-label="Effacer la recherche" className="absolute top-1/2 right-3 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-azur text-nuit"><IconCroix size={19} strokeWidth={2.2} /></button>}
          </form>
      }>On mange quoi ?</Titre>
      <div className={cn(cadre, "min-h-[50svh] py-10 lg:py-14")}>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <p role="status" className="text-lg font-medium">{liste.length ? pluriel(liste.length, "repas", "repas") : requete ? `Rien au menu pour « ${requete} »` : "Les premiers menus arrivent bientôt."}</p>
          <div role="group" aria-label="Trier" className="flex rounded-full bg-azur p-1">
            {TRIS.map(([t, nom]) => <button key={t} type="button" aria-pressed={tri === t} onClick={() => setTri(t)} className="min-h-11 cursor-pointer rounded-full px-4 font-medium transition-colors aria-pressed:bg-nuit aria-pressed:text-white">{nom}</button>)}
          </div>
        </div>
        {!liste.length && requete && <p className="max-w-[44ch] text-lg">Vérifiez l’orthographe, ou essayez un mot plus court.</p>}
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-14">
          {liste.slice(0, visibles).map((p) => (
            <li key={p.id}>
              <Link href={`/r/${p.restaurant.slug}#plat-${p.slug}`} className={"group block no-underline"}>
                {p.photo && <span className="relative block aspect-[4/5] overflow-hidden rounded-bloc bg-azur"><Photo src={p.photo} alt="" sizes="(min-width: 1024px) 25vw, 50vw" className="transition-transform duration-1200 ease-sortie group-hover:scale-[1.04]" /></span>}
                <span className={cn("block min-w-0 flex-1", p.photo ? "mt-4" : "border-t border-filet pt-4")}>
                  <span className="block text-[1.1rem] leading-tight font-medium tracking-tight [font-variation-settings:'wdth'_108]">{p.nom}</span>
                  <span className="chiffres mt-1 block font-medium">{p.disponible ? prix(p.prix) : "Pas aujourd’hui"}</span>
                  <span className="mt-1 block text-taupe">{p.restaurant.nom}, {p.restaurant.ville}</span>
                  {p.aime && p.aime.nombre > 0 && <span className={"mt-0.5 block text-[0.9rem] text-taupe"}>Aimé par {p.aime.bons} clients sur {p.aime.nombre}</span>}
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
