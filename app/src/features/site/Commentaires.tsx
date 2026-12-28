"use client";

import { useDeferredValue, useState } from "react";
import { useEtat } from "@/magasin/magasin";
import { cn } from "@/ui/cn";
import { bouton, cadre, Titre } from "./base";
import { Commentaire } from "./Commentaire";
import { pluriel } from "./format";
import { commentaires } from "./lecture";

const PAR_PAGE = 10;
export function Commentaires() {
  const e = useEtat();
  const [tri, setTri] = useState<"recents" | "aimes">("recents");
  const [plat, setPlat] = useState("");
  const [visibles, setVisibles] = useState(PAR_PAGE);
  const tous = commentaires(e);
  const choisi = useDeferredValue(plat);
  const liste = tous.filter((c) => !choisi || c.plats.some((p) => p.plat.id === choisi));
  if (tri === "aimes") liste.sort((a, b) => b.avis.likes.length - a.avis.likes.length);
  return (
    <>
      <Titre fond="bg-jaune text-nuit" phrase={`${pluriel(tous.length, "commentaire")}, tous écrits après un repas servi ici.`}>Ça parle à table</Titre>
      <section aria-label="Commentaires" className={cn(cadre, "grid gap-x-16 pb-16 lg:grid-cols-[16rem_minmax(0,1fr)] lg:pt-6")}>
        <div className="sticky top-0 z-10 -mx-5 grid gap-2 bg-white sm:grid-cols-[auto_1fr] px-5 py-3 lg:top-28 lg:mx-0 lg:block lg:self-start lg:px-0 lg:py-6">
          <div role="group" aria-label="Trier" className="flex rounded-full bg-azur p-1 lg:w-fit [&>button]:flex-1">
            {(["recents", "aimes"] as const).map((t) => (
              <button key={t} type="button" aria-pressed={tri === t} onClick={() => { setTri(t); setVisibles(PAR_PAGE); }} className="min-h-11 cursor-pointer rounded-full px-4 font-bold whitespace-nowrap transition-colors aria-pressed:bg-nuit aria-pressed:text-white">
                {t === "recents" ? "Récents" : "Les plus aimés"}
              </button>
            ))}
          </div>
          <label className="min-w-0 lg:mt-5 lg:block">
            <span className="sr-only lg:not-sr-only lg:mb-1.5 lg:block lg:font-bold">Un plat en particulier</span>
            <select value={plat} onChange={(ev) => { setPlat(ev.target.value); setVisibles(PAR_PAGE); }} className="min-h-13 w-full min-w-0 cursor-pointer rounded-full border-2 border-nuit bg-white px-3.5 font-bold text-ellipsis">
              <option value="">Tous les plats</option>
              {e.plats.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}
            </select>
          </label>
        </div>
        <div className="max-w-2xl">
          <p role="status" className="sr-only">{pluriel(liste.length, "commentaire")}</p>
          {liste.length === 0 && <p className="py-14 text-xl font-semibold">Personne n’a encore commenté ce plat. Vous l’avez goûté ? Scannez le QR de votre ticket.</p>}
          <div className="divide-y divide-filet">{liste.slice(0, visibles).map((c) => <Commentaire key={c.avis.id} c={c} />)}</div>
          {liste.length > visibles && <button type="button" onClick={() => setVisibles((v) => v + PAR_PAGE)} className={cn(bouton, "mt-6 w-full bg-nuit text-white sm:w-fit")}>Lire la suite</button>}
        </div>
      </section>
    </>
  );
}
