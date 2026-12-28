"use client";

import { useEtat, useMaintenant } from "@/magasin/magasin";
import { cn } from "@/ui/cn";
import { bouton, cadre, Titre } from "./base";
import { etatOuverture, heure, lienItineraire, lienWhatsApp, nomJour, telephoneLisible } from "./format";

export function Infos() {
  const { restaurant: r } = useEtat();
  const maintenant = useMaintenant();
  const jour = new Date(maintenant).getUTCDay();
  return (
    <>
      <Titre fond="bg-bleu text-white" phrase={r.description}>{etatOuverture(r.horaires, maintenant).texte}</Titre>
      <div className={cn(cadre, "grid gap-14 py-14 lg:grid-cols-2 lg:py-20")}>
        <section>
          <h2 className="text-[2.3rem]">Venir</h2>
          <p className="mt-4 text-xl leading-snug font-semibold">{r.adresse}</p>
          <p className="mt-2 text-lg"><a href={`tel:${r.telephone}`} className="inline-flex min-h-11 items-center">{telephoneLisible(r.telephone)}</a></p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <a href={lienItineraire(r)} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-nuit text-white")}>Ouvrir l’itinéraire</a>
            <a href={lienWhatsApp(r)} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-jaune text-nuit")}>Écrire sur WhatsApp</a>
          </div>
        </section>
        <section>
          <h2 className="text-[2.3rem]">Horaires</h2>
          <dl className="mt-4">
            {[1, 2, 3, 4, 5, 6, 0].map((j) => {
              const h = r.horaires.find((x) => x.jour === j);
              return (
                <div key={j} className={cn("flex min-h-12 items-center justify-between rounded-full px-5 text-lg", j === jour && "bg-jaune font-extrabold")}>
                  <dt className="first-letter:uppercase">{nomJour(j)}</dt>
                  <dd className="chiffres">{!h || "ferme" in h ? "Fermé" : `${heure(h.ouverture)} à ${heure(h.fermeture)}`}</dd>
                </div>
              );
            })}
          </dl>
        </section>
      </div>
    </>
  );
}
