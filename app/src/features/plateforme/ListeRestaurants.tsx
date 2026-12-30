"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { chercher } from "@/domain/recherche";
import type { RestaurantListe } from "@/donnees/lire";
import { cadre, Photo } from "@/features/site/base";
import { pluriel, prix } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { IconFleche, IconLoupe } from "@/ui/icons";

type R = Omit<RestaurantListe, "horaires"> & { ouverture: { ouvert: boolean; texte: string } };

export function ListeRestaurants({ restaurants }: { restaurants: R[] }) {
  const [saisie, setSaisie] = useState("");
  const requete = useDeferredValue(saisie).trim();
  const vus = requete ? chercher(restaurants.map((r) => ({ ...r, description: `${r.quartier} ${r.ville} ${r.accroche}` })), requete) : restaurants;
  return (
    <div className={cn(cadre, "py-10 lg:py-16")}>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="relative max-w-2xl">
        <label htmlFor="chercher" className="sr-only">Chercher un restaurant, un quartier ou une ville</label>
        <IconLoupe size={24} strokeWidth={2.2} className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2" />
        <input id="chercher" type="search" autoComplete="off" value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder="Un nom, un quartier, une ville" className="h-16 w-full rounded-full bg-azur pr-6 pl-14 text-lg font-bold placeholder:font-semibold placeholder:text-taupe" />
      </form>
      <p role="status" className="mt-4 font-semibold text-taupe">{vus.length ? pluriel(vus.length, "restaurant") : requete ? `Aucun restaurant pour « ${requete} ». Essayez un quartier ou une ville.` : "Les premiers restaurants arrivent bientôt."}</p>
      <ul className="mt-6 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {vus.map((r, i) => (
          <li key={r.id}>
            <Link href={`/r/${r.slug}`} className="group block no-underline">
              <span className="relative block aspect-[4/3] overflow-hidden rounded-bloc bg-azur">
                {r.photo && <Photo src={r.photo} alt="" sizes="(min-width: 1024px) 360px, (min-width: 640px) 46vw, 92vw" priority={i < 2} className="transition-transform duration-700 ease-sortie group-hover:scale-105" />}
                <span className={cn("absolute top-4 left-4 rounded-full px-3.5 py-1.5 text-[0.92rem] font-extrabold", r.ouverture.ouvert ? "bg-jaune text-nuit" : "bg-white text-nuit")}>{r.ouverture.texte}</span>
              </span>
              <span className="mt-4 flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block text-[1.75rem] leading-[1.05] font-extrabold tracking-tight [font-variation-settings:'wdth'_84]">{r.nom}</span>
                  <span className="mt-1.5 block font-semibold">{r.quartier}, {r.ville}</span>
                  {r.prix && <span className="mt-0.5 block text-taupe">{pluriel(r.nbPlats, "repas", "repas")}, de {prix(r.prix.min)} à {prix(r.prix.max)}</span>}
                </span>
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-jaune transition-transform duration-300 ease-sortie group-hover:-rotate-45"><IconFleche size={20} strokeWidth={2.2} /></span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
