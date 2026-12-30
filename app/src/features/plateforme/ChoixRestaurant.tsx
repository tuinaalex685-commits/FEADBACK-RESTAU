"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { cn } from "@/ui/cn";

/** Le choix vit dans l'adresse : il se partage, et le bouton Retour le respecte. */
export function ChoixRestaurant({ base, choisi, restaurants, className }: { className?: string; base: string; choisi?: string; restaurants: { slug: string; nom: string }[] }) {
  const router = useRouter();
  const [attente, aller] = useTransition();
  return (
    <label className={cn("block max-w-sm text-nuit", className)}>
      <span className="sr-only">Choisir un restaurant</span>
      <select value={choisi ?? ""} aria-busy={attente} onChange={(e) => { const v = e.target.value; aller(() => router.push(v ? `${base}?restaurant=${v}` : base, { scroll: false })); }} className={cn("min-h-12 w-full cursor-pointer rounded-full border border-nuit/40 bg-white px-5 text-ellipsis transition-opacity", attente && "opacity-60")}>
        <option value="">Tous les restaurants</option>
        {restaurants.map((r) => <option key={r.slug} value={r.slug}>{r.nom}</option>)}
      </select>
    </label>
  );
}
