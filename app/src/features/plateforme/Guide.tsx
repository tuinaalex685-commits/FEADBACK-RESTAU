"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { BUDGETS } from "@/domain/budgets";
import type { VilleResumee } from "@/donnees/lire";
import { action, cadre, Disque, grand } from "@/features/site/base";
import { pluriel, prix } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { IconFleche } from "@/ui/icons";
import { Etapes, TitreEtape } from "./Etapes";
import { adresse, adresseListe } from "./fil";
import { GrilleRepas, type RepasTuile } from "./GrilleRepas";

/** Au-delà, une liste de villes n'est plus un choix d'un geste : les autres passent par la recherche. */
const VILLES = 5;
const totaux = (v: VilleResumee[]) => v.reduce((t, x) => ({ servis: t.servis + x.servis, petit: t.petit + x.servis_petit, moyen: t.moyen + x.servis_moyen }), { servis: 0, petit: 0, moyen: 0 });
const FONDS = ["bg-orange", "bg-jaune", "bg-azur"];

/** « Je mange où ? » en deux choix. Un geste suffit pour passer à la suite ; les réponses viennent des menus, à la demande. */
export function Guide({ villes }: { villes: VilleResumee[] }) {
  const [etape, setEtape] = useState(0);
  const [ville, setVille] = useState<VilleResumee | null>(null);
  const [resultat, setResultat] = useState<{ n: number; repas?: RepasTuile[] | "panne"; relancer: () => void }>();
  const reduit = useReducedMotion();
  const [bouge, setBouge] = useState(false);
  const aller = (n: number) => { setBouge(true); setEtape(n); };
  const partout = totaux(villes), ici = ville ? totaux([ville]) : partout;
  const proposees = villes.filter((v) => v.servis).slice(0, VILLES).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

  async function proposer(max: number | undefined, n: number) {
    const relancer = () => void proposer(max, n);
    // Une réponse arrivée en retard ne remplace pas celle d’un choix plus récent.
    const recevoir = (repas: RepasTuile[] | "panne") => setResultat((r) => (r?.relancer === relancer ? { ...r, repas } : r));
    setResultat({ n, relancer });
    aller(2);
    try {
      const r = await fetch(adresse("/api/repas", { ville: ville?.slug, max }));
      if (!r.ok) throw new Error(String(r.status));
      recevoir(await r.json());
    } catch {
      recevoir("panne");
    }
  }
  const auChoix = (v: VilleResumee | null) => () => { setVille(v); aller(1); };
  const choix = etape === 0
    ? [...proposees.map((v) => ({ nom: v.nom, n: v.servis, choisir: auChoix(v) })), ...(villes.length > 1 ? [{ nom: "Partout", n: partout.servis, choisir: auChoix(null) }] : [])]
    : ([[`${prix(BUDGETS.petit)} au plus`, ici.petit, BUDGETS.petit], [`${prix(BUDGETS.moyen)} au plus`, ici.moyen, BUDGETS.moyen], ["Peu importe le prix", ici.servis, undefined]] as const)
      .flatMap(([nom, n, max]) => (n ? [{ nom, n, choisir: () => proposer(max, n) }] : []));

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
              <TitreEtape niveau="h3" suivre={bouge} className="text-[1.35rem]">{["Vous mangez dans quelle ville ?", "Combien pour un plat ?", `${pluriel(resultat?.n ?? 0, "plat")} pour vous${ville ? ` à ${ville.nom}` : ""}`][etape]}</TitreEtape>
              {etape < 2 ? (
                <ul aria-label="Choix" className="mt-4 grid gap-2.5 sm:grid-cols-3">
                  {choix.map((c) => (
                    <li key={c.nom}><button type="button" onClick={c.choisir} className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] bg-white p-4 text-left transition-[background-color,color,transform] duration-200 ease-sortie hover:bg-nuit hover:text-white active:scale-97 sm:min-h-34 sm:flex-col sm:items-start">
                      <span><span className="block text-[1.1rem] leading-tight font-semibold">{c.nom}</span><span className="mt-1 block text-[0.92rem]">{pluriel(c.n, "plat")}</span></span>
                      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-jaune text-nuit transition-transform duration-300 ease-sortie group-hover:translate-x-1"><IconFleche size={18} strokeWidth={2} /></span>
                    </button></li>
                  ))}
                </ul>
              ) : (
                <>
                  {resultat?.repas === "panne"
                    ? <p role="alert" className="mt-4">La connexion a coupé. <button type="button" onClick={resultat.relancer} className="min-h-11 cursor-pointer font-semibold underline">Réessayer</button></p>
                    : resultat?.repas
                      ? <GrilleRepas chez groupes={[{ repas: resultat.repas }]} className="mt-4 grid-cols-3 gap-1.5 lg:grid-cols-6" />
                      : <ul aria-label="Les plats arrivent" aria-busy="true" className="mt-4 grid grid-cols-3 gap-1.5 lg:grid-cols-6">{Array.from({ length: 6 }, (_, i) => <li key={i} className="aspect-[3/4] animate-pulse rounded-[4px] bg-nuit/15 motion-reduce:animate-none" />)}</ul>}
                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <Link href={adresseListe("/repas", { ville: ville?.slug })} className={cn(action, "bg-nuit text-white")}>Voir tous les repas<Disque /></Link>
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
