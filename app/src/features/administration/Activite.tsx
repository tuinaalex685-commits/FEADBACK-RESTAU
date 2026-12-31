"use client";

import { useState } from "react";
import { dateCourte } from "@/features/site/format";
import { Barres } from "./Barres";
import { EnTableau, puce, sousTitre } from "./base";
import type { Point } from "./type";

const CHOIX = [["ticket", "Tickets"], ["avis", "Avis"], ["client", "Nouveaux clients"]] as const;
const nombre = (n: number) => n.toLocaleString("fr-FR");

export function Activite({ points, semaine }: { points: Point[]; semaine: boolean }) {
  const [m, setM] = useState<(typeof CHOIX)[number][0]>("ticket");
  const nom = CHOIX.find(([k]) => k === m)![1], quand = (p: Point) => (semaine ? `Semaine du ${dateCourte(p.jour)}` : dateCourte(p.jour));
  return (
    <section className="mt-12">
      <h2 className={sousTitre}>{semaine ? "Semaine après semaine" : "Jour après jour"}</h2>
      <div role="group" aria-label="Ce que montre le graphique" className="mt-3 mb-4 flex flex-wrap gap-1">
        {CHOIX.map(([k, n]) => <button key={k} type="button" aria-pressed={k === m} onClick={() => setM(k)} className={`${puce} cursor-pointer bg-azur aria-pressed:bg-nuit aria-pressed:text-white`}>{n}</button>)}
      </div>
      <Barres titre={`${nom}, ${semaine ? "par semaine" : "par jour"}`} series={[{ nom, fond: "bg-bleu" }]} format={nombre}
        colonnes={points.map((p) => ({ cle: p.jour, nom: quand(p), court: `${p.jour.slice(8)}/${p.jour.slice(5, 7)}`, valeurs: [p[m]] }))} />
      <EnTableau titre="Activité" colonnes={[semaine ? "Semaine" : "Jour", ...CHOIX.map(([, n]) => n)]} lignes={[...points].reverse().map((p) => [quand(p), nombre(p.ticket), nombre(p.avis), nombre(p.client)])} />
    </section>
  );
}
