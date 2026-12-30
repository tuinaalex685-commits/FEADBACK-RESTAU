"use client";

import Link from "next/link";
import { useEtat } from "@/magasin/magasin";
import { cadre } from "./base";

export function Pied({ salle }: { salle?: boolean }) {
  const { restaurant } = useEtat();
  return (
    <footer className="bg-nuit pt-12 pb-30 text-white lg:pb-14">
      <div className={`${cadre} flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between`}>
        <p className="font-medium">{salle ? `${restaurant.nom}, ${restaurant.quartier}` : "TablePulse, les avis de ceux qui ont vraiment mangé"}</p>
        <ul className="flex flex-wrap gap-x-6 text-[0.98rem]">
          {[["/a-propos", "C’est quoi, TablePulse ?"], ["/regles", "Règles des avis"], ["/confidentialite", "Vie privée"], ["/credits", "Crédits photos"], ["/equipe", "Espace de l’équipe"]].map(([href, nom]) => (
            <li key={href}><Link href={href} className="inline-flex min-h-11 items-center underline">{nom}</Link></li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
