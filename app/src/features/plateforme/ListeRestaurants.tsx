"use client";

import { useDeferredValue, useEffect, useRef, useState } from "react";
import { chercher } from "@/domain/recherche";
import { cadre } from "@/features/site/base";
import { pluriel } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { IconLoupe } from "@/ui/icons";
import { CarteRestaurant, type RestaurantCarte } from "./CarteRestaurant";

export function ListeRestaurants({ restaurants }: { restaurants: RestaurantCarte[] }) {
  const [saisie, setSaisie] = useState("");
  const champ = useRef<HTMLInputElement>(null);
  // Ce qui a été tapé avant que la page soit prête (connexion lente) compte aussi.
  useEffect(() => {
    if (champ.current?.value) setSaisie(champ.current.value);
  }, []);
  const requete = useDeferredValue(saisie).trim();
  const vus = requete ? chercher(restaurants.map((r) => ({ ...r, description: `${r.quartier} ${r.ville} ${r.accroche}` })), requete) : restaurants;
  return (
    <div className={cn(cadre, "py-10 lg:py-16")}>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="relative max-w-2xl">
        <label htmlFor="chercher" className="sr-only">Chercher un restaurant, un quartier ou une ville</label>
        <IconLoupe size={24} strokeWidth={2.2} className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2" />
        <input ref={champ} id="chercher" type="search" autoComplete="off" value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder="Un nom, un quartier, une ville" className="h-16 w-full rounded-full bg-azur pr-6 pl-14 text-lg font-bold placeholder:font-semibold placeholder:text-taupe" />
      </form>
      <p role="status" className="mt-4 font-semibold text-taupe">{vus.length ? pluriel(vus.length, "restaurant") : requete ? `Aucun restaurant pour « ${requete} ». Essayez un quartier ou une ville.` : "Les premiers restaurants arrivent bientôt."}</p>
      <ul className="mt-6 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {vus.map((r, i) => (
          <li key={r.id}>
            <CarteRestaurant r={r} priority={i < 2} />
          </li>
        ))}
      </ul>
    </div>
  );
}
