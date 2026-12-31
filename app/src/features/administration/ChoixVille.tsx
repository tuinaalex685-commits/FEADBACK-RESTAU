"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** Change de ville sans perdre les autres choix, qui vivent dans l'adresse de la page. */
export function ChoixVille({ base, autres, ville, villes }: { base: string; autres: Record<string, string>; ville: string; villes: { slug: string; nom: string }[] }) {
  const router = useRouter(), [attente, lancer] = useTransition();
  if (villes.length < 2) return null;
  return (
    <select aria-label="Ville" aria-busy={attente} value={ville} onChange={(ev) => { const q = new URLSearchParams({ ...autres, ...(ev.target.value && { ville: ev.target.value }) }); lancer(() => router.push(`${base}?${q}`)); }} className="h-11 cursor-pointer rounded-full border-2 border-nuit bg-white px-4 font-medium text-nuit aria-busy:opacity-60">
      <option value="">Toutes les villes</option>
      {villes.map((v) => <option key={v.slug} value={v.slug}>{v.nom}</option>)}
    </select>
  );
}
