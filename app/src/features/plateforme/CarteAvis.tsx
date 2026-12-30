import Link from "next/link";
import { motDe } from "@/domain/appreciations";
import type { AvisPublic } from "@/donnees/lire";
import { Avatar, VisiteVerifiee } from "@/features/site/base";
import { ilYa } from "@/features/site/format";
import { cn } from "@/ui/cn";

/** Un commentaire. `situer` : dit dans quel restaurant, sur les fils communs. */
export function CarteAvis({ a, maintenant, situer, className }: { a: AvisPublic; maintenant: string; situer?: boolean; className?: string }) {
  const chez = `/r/${a.restaurant.slug}`;
  return (
    <article className={cn("grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 py-6 lg:gap-x-4", className)}>
      <Avatar nom={a.nom} src={a.avatar} />
      <div className="min-w-0">
        <p className="leading-snug font-semibold">{a.nom}</p>
        <p className="flex flex-wrap items-center gap-x-2.5 text-[0.88rem]"><VisiteVerifiee />{a.globale && <span className="font-normal">En tout : {motDe(a.globale)}</span>}<time dateTime={a.cree_le} className="opacity-85">{ilYa(a.cree_le, maintenant)}</time></p>
        {situer && <Link href={chez} className="inline-flex min-h-11 items-center font-medium">{a.restaurant.nom}</Link>}
        <p className={cn("text-[1.2rem] leading-relaxed break-words", !situer && "mt-2.5")}>{a.commentaire}</p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {a.plats.map((p) => (
            <li key={p.slug} className="min-w-0">
              <Link href={p.retire ? chez : `${chez}/${p.slug}`} className="inline-flex min-h-9 flex-wrap items-center gap-x-1.5 rounded-full border border-current/30 px-3.5 py-1 text-[0.92rem] leading-tight no-underline transition-colors hover:bg-nuit hover:text-white">{p.nom}{p.note && <strong>{motDe(p.note)}</strong>}</Link>
            </li>
          ))}
        </ul>
        {a.reponse && <div className="mt-4 border-t border-current/25 pt-4"><p className="text-[0.92rem] font-semibold">{a.restaurant.nom} répond</p><p className="mt-1">{a.reponse}</p></div>}
      </div>
    </article>
  );
}
