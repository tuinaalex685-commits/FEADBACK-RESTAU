import type { ReactNode } from "react";
import { cn } from "@/ui/cn";
import { ETATS, type Statut } from "./type";

const FONDS: Record<Statut, string> = { en_attente: "bg-jaune", essai: "bg-azur", actif: "bg-feuille text-white", expire: "bg-bissap-pale", suspendu: "bg-nuit text-white" };
export const Etat = ({ s }: { s: Statut }) => <span className={cn("inline-flex h-7 shrink-0 items-center rounded-full px-3 text-[0.92rem] font-medium", FONDS[s])}>{ETATS[s]}</span>;
export const sousTitre = "text-[1.5rem]";
export const puce = "inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 font-medium no-underline transition-colors aria-[current]:bg-nuit aria-[current]:text-white";

/** Les mêmes nombres que le graphique, pour qui préfère lire ou écoute l'écran. */
export function EnTableau({ titre, colonnes, lignes }: { titre: string; colonnes: string[]; lignes: ReactNode[][] }) {
  return (
    <details className="mt-3">
      <summary className="inline-flex min-h-11 cursor-pointer items-center underline">Voir les chiffres</summary>
      <div className="mt-2 max-h-80 overflow-auto rounded-tuile border border-filet">
        <table className="w-full text-left">
          <caption className="sr-only">{titre}</caption>
          <thead className="sticky top-0 bg-azur"><tr>{colonnes.map((c, i) => <th key={c} scope="col" className={cn("px-4 py-2.5 font-medium", i > 0 && "text-right")}>{c}</th>)}</tr></thead>
          <tbody className="divide-y divide-filet">{lignes.map((l, k) => <tr key={k}>{l.map((x, i) => i === 0 ? <th key={i} scope="row" className="px-4 py-2 font-normal">{x}</th> : <td key={i} className="chiffres px-4 py-2 text-right">{x}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}
