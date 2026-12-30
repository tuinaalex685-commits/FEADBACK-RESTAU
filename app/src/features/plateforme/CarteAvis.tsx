import Link from "next/link";
import { motDe } from "@/domain/appreciations";
import type { AvisPublic } from "@/donnees/lire";
import { Avatar, VisiteVerifiee } from "@/features/site/base";
import { ilYa } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { Aimer } from "./Aimer";

/** Un commentaire : qui parle, ce qu'il dit, le cœur au bout de la ligne, la réponse du restaurant en retrait. */
export function CarteAvis({ a, maintenant, situer, className }: { a: AvisPublic; maintenant: string; situer?: boolean; className?: string }) {
  const chez = `/r/${a.restaurant.slug}`;
  return (
    <article className={cn("grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 py-5", className)}>
      <Avatar nom={a.nom} src={a.avatar} />
      <div className="min-w-0">
        <p className="text-[0.95rem] leading-snug"><span className="font-semibold">{a.nom}</span>{situer && <> chez <Link href={chez} className="font-medium underline">{a.restaurant.nom}</Link></>}</p>
        <p className="mt-1 text-[1.08rem] leading-normal break-words">{a.commentaire}</p>
        <ul className="mt-2.5 flex flex-wrap gap-1.5">
          {a.plats.map((p) => (
            <li key={p.slug} className="min-w-0">
              <Link href={p.retire ? chez : `${chez}/${p.slug}`} className="inline-flex min-h-8 flex-wrap items-center gap-x-1.5 rounded-full bg-azur px-3 py-1 text-[0.86rem] leading-tight text-nuit no-underline transition-colors hover:bg-nuit hover:text-white">{p.nom}{p.note && <strong>{motDe(p.note)}</strong>}</Link>
            </li>
          ))}
        </ul>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 text-[0.85rem] text-taupe"><time dateTime={a.cree_le}>{ilYa(a.cree_le, maintenant)}</time><VisiteVerifiee />{a.globale && <span>En tout : {motDe(a.globale)}</span>}</p>
        {a.reponse && (
          <div className="mt-4 flex gap-2.5">
            <Avatar nom={a.restaurant.nom} src={a.restaurant.photo} taille="size-8 text-[0.75rem]" />
            <div className="min-w-0"><p className="text-[0.9rem] font-semibold">{a.restaurant.nom} répond</p><p className="text-[0.98rem] leading-normal">{a.reponse}</p></div>
          </div>
        )}
      </div>
      <Aimer id={`avis-${a.id}`} libelle={`le commentaire de ${a.nom}`} />
    </article>
  );
}
