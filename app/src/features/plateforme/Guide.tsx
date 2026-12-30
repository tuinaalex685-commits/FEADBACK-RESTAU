"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { unParRestaurant } from "@/domain/equite";
import { action, cadre, Disque, grand } from "@/features/site/base";
import { pluriel } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { IconFleche } from "@/ui/icons";
import { Etapes, TitreEtape } from "./Etapes";
import { GrilleRepas, type RepasTuile } from "./GrilleRepas";

type Repas = RepasTuile & { restaurant: RepasTuile["restaurant"] & { ville: string } };
const BUDGETS = [["1 500 FCFA au plus", 1500], ["3 000 FCFA au plus", 3000], ["Peu importe le prix", Infinity]] as const;
const FONDS = ["bg-orange", "bg-jaune", "bg-azur"];

/** « Je mange où ? » en deux choix. Un geste suffit pour passer à la suite ; les réponses viennent des menus. */
export function Guide({ repas }: { repas: Repas[] }) {
  const [etape, setEtape] = useState(0);
  const [ville, setVille] = useState<string | null>(null);
  const [budget, setBudget] = useState(Infinity);
  const reduit = useReducedMotion();
  const [bouge, setBouge] = useState(false);
  const servis = repas.filter((p) => p.disponible);
  const ici = ville ? servis.filter((p) => p.restaurant.ville === ville) : servis;
  const trouves = ici.filter((p) => p.prix <= budget);
  const villes = [...new Set(servis.map((p) => p.restaurant.ville))].sort((a, b) => a.localeCompare(b, "fr"));
  const aller = (n: number) => { setBouge(true); setEtape(n); };

  const choix = etape === 0
    ? [...villes.map((v) => ({ nom: v, n: servis.filter((p) => p.restaurant.ville === v).length, choisir: () => setVille(v) })), ...(villes.length > 1 ? [{ nom: "Partout", n: servis.length, choisir: () => setVille(null) }] : [])]
    : BUDGETS.map(([nom, max]) => ({ nom, n: ici.filter((p) => p.prix <= max).length, choisir: () => setBudget(max) })).filter((c) => c.n);

  return (
    <section aria-labelledby="t-guide" className={cn("text-nuit transition-colors duration-700", FONDS[etape])}>
      <div className={cn(cadre, "grid gap-x-16 gap-y-7 py-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:py-16")}>
        <div>
          <h2 id="t-guide" className={grand}>Deux questions, et vous passez à table</h2>
          <p className="mt-3 max-w-[38ch]">Dites où vous êtes et combien vous voulez dépenser. On sort les plats servis aujourd’hui.</p>
        </div>
        <div className="min-w-0 lg:min-h-80">
          <Etapes noms={["Où", "Budget", "Les plats"]} etape={etape} onAller={aller} />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={etape} initial={reduit ? false : { opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={reduit ? { opacity: 1 } : { opacity: 0, x: -28, transition: { duration: 0.14 } }} transition={{ duration: reduit ? 0 : 0.38, ease: [0.16, 1, 0.3, 1] }} className="mt-6">
              <TitreEtape niveau="h3" suivre={bouge} className="text-[1.35rem]">{["Vous mangez dans quelle ville ?", "Combien pour un plat ?", `${pluriel(trouves.length, "plat")} pour vous${ville ? ` à ${ville}` : ""}`][etape]}</TitreEtape>
              {etape < 2 ? (
                <ul aria-label="Choix" className="mt-4 grid gap-2.5 sm:grid-cols-3">
                  {choix.map((c) => (
                    <li key={c.nom}><button type="button" onClick={() => { c.choisir(); aller(etape + 1); }} className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] bg-white p-4 text-left transition-[background-color,color,transform] duration-200 ease-sortie hover:bg-nuit hover:text-white active:scale-97 sm:min-h-34 sm:flex-col sm:items-start">
                      <span><span className="block text-[1.1rem] leading-tight font-semibold">{c.nom}</span><span className="mt-1 block text-[0.92rem]">{pluriel(c.n, "plat")}</span></span>
                      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-jaune text-nuit transition-transform duration-300 ease-sortie group-hover:translate-x-1"><IconFleche size={18} strokeWidth={2} /></span>
                    </button></li>
                  ))}
                </ul>
              ) : (
                <>
                  <GrilleRepas chez groupes={[{ repas: unParRestaurant(trouves.filter((p) => p.photo).length >= 3 ? trouves.filter((p) => p.photo) : trouves, 6) }]} className="mt-4 grid-cols-3 gap-1.5 lg:grid-cols-6" />
                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <Link href="/repas" className={cn(action, "bg-nuit text-white")}>Voir tous les repas<Disque /></Link>
                    <button type="button" onClick={() => aller(0)} className="min-h-11 cursor-pointer font-medium underline">Recommencer</button>
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
