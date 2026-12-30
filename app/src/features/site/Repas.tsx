"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { appreciationPlat, popularitePlats } from "@/domain/indicateurs";
import { chercher } from "@/domain/recherche";
import type { Plat } from "@/domain/types";
import { useEtat } from "@/magasin/magasin";
import { cn } from "@/ui/cn";
import { IconCroix, IconLoupe } from "@/ui/icons";
import { cadre, Photo } from "./base";
import { pluriel, prix } from "./format";

export function Repas() {
  const e = useEtat();
  const [saisie, setSaisie] = useState("");
  const champ = useRef<HTMLInputElement>(null);
  const requete = useDeferredValue(saisie).trim();
  const trouves = chercher(e.plats, requete);
  const pop = popularitePlats(e.avis, e.story);
  const idees = (pop.disponible ? pop.valeur : []).flatMap((v) => e.plats.find((p) => p.id === v.platId && p.disponible) ?? []).slice(0, 4);

  // Arrivée par la loupe ou Ctrl K : le curseur est déjà dans le champ.
  useEffect(() => {
    if (location.search.includes("chercher")) champ.current?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <header className="bg-nuit text-white">
        <div className={cn(cadre, "pt-28 pb-10 lg:pt-40 lg:pb-14")}>
          <h1 className="titre-pub text-[clamp(2rem,8vw,3.25rem)] leading-[1.05]">On mange quoi ?</h1>
          <form role="search" onSubmit={(ev) => { ev.preventDefault(); champ.current?.blur(); }} className="relative mt-8 max-w-2xl">
            <label htmlFor="chercher" className="sr-only">Chercher un repas</label>
            <IconLoupe size={24} strokeWidth={2.2} className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2" />
            <input ref={champ} id="chercher" type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} value={saisie} onChange={(ev) => setSaisie(ev.target.value)} placeholder="Poulet, tô, arachide…" className="h-17 w-full rounded-full bg-white pr-16 pl-14 text-xl font-medium placeholder:font-normal placeholder:text-taupe [&::-webkit-search-cancel-button]:hidden" />
            {saisie && <button type="button" onClick={() => { setSaisie(""); champ.current?.focus(); }} aria-label="Effacer la recherche" className="absolute top-1/2 right-3 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-azur"><IconCroix size={19} strokeWidth={2.2} /></button>}
          </form>
          {!requete && (
            <ul aria-label="Suggestions" className="mt-4 flex flex-wrap gap-2">
              {idees.map((p) => <li key={p.id}><Link href={`/salle/repas/${p.slug}`} className="inline-flex min-h-11 items-center rounded-full bg-nuit px-4 font-medium text-white no-underline">{p.nom}</Link></li>)}
            </ul>
          )}
        </div>
      </header>
      <div className={cn(cadre, "min-h-[50svh] py-12 lg:py-16")}>
        <p role="status" className={cn("mb-6 text-lg font-medium", !requete && "sr-only")}>{requete && (trouves.length ? `${pluriel(trouves.length, "repas", "repas")} pour « ${requete} »` : `Rien à la carte pour « ${requete} »`)}</p>
        {requete ? (
          trouves.length ? <Grille plats={trouves} /> : (
            <>
              <p className="max-w-[44ch] text-lg">Vérifiez l’orthographe, ou essayez un mot plus court. En attendant, voici ce que la salle redemande :</p>
              <div className="mt-8"><Grille plats={idees} /></div>
            </>
          )
        ) : (
          [...e.categories].sort((a, b) => a.ordre - b.ordre).map((c) => {
            const plats = e.plats.filter((p) => p.categorieId === c.id);
            return plats.length ? (
              <section key={c.id} className="mb-16 last:mb-0 lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-x-10">
                <h2 className="mb-6 text-[2.2rem] lg:text-[2.6rem]">{c.nom}</h2>
                <Grille plats={plats} />
              </section>
            ) : null;
          })
        )}
      </div>
    </>
  );
}

function Grille({ plats }: { plats: Plat[] }) {
  const { avis } = useEtat();
  return (
    <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
      {plats.map((p) => {
        const a = appreciationPlat(avis, p.id);
        return (
          <li key={p.id}>
            <Link href={`/salle/repas/${p.slug}`} className={cn("group flex items-center gap-4 no-underline", p.photo && "sm:block")}>
              {p.photo && <span className="relative block size-28 shrink-0 overflow-hidden rounded-bloc bg-azur sm:aspect-[4/3] sm:size-auto"><Photo src={p.photo} alt="" sizes="(min-width: 1024px) 350px, (min-width: 640px) 46vw, 112px" className="transition-transform duration-700 ease-sortie group-hover:scale-105" /></span>}
              <span className={cn("block min-w-0 flex-1", p.photo ? "sm:mt-3.5" : "rounded-bloc bg-azur p-5")}>
                <span className="block text-[1.3rem] leading-tight font-semibold tracking-tight [font-variation-settings:'wdth'_108]">{p.nom}</span>
                <span className="mt-1 block font-normal">{p.disponible ? prix(p.prix) : "Pas disponible aujourd’hui"}</span>
                {a.nombre > 0 && <span className="mt-0.5 block text-[0.95rem] text-taupe">Aimé par {a.bons} clients sur {a.nombre}</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
