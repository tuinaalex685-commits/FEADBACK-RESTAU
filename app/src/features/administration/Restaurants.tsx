import Form from "next/form";
import Link from "next/link";
import { Tete, Vide } from "@/features/espace/base";
import { Avatar, bouton, saisie } from "@/features/site/base";
import { dateLongue, pluriel } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { IconLoupe } from "@/ui/icons";
import { Etat, puce } from "./base";
import { ETATS, type Ligne, type Liste, type Statut } from "./type";

const R = "/administration/restaurants";
export const PAR_PAGE = 40;
type Choix = { q: string; etat: string; ville: string; n: number };

export function Restaurants({ l, choix }: { l: Liste; choix: Choix }) {
  const vers = (x: Partial<Choix>) => {
    const c = { ...choix, n: 0, ...x };
    return `${R}?${new URLSearchParams(Object.entries(c).filter(([, v]) => v).map(([k, v]) => [k, String(v)]))}`;
  };
  const tous = Object.values(l.par_statut).reduce((a, b) => a + b, 0);
  return (
    <>
      <Tete titre="Restaurants" />
      <Form action={R} role="search" className="relative max-w-xl">
        <input type="search" name="q" defaultValue={choix.q} key={choix.q} aria-label="Chercher un restaurant" placeholder="Nom, quartier ou ville" className={cn(saisie, "h-13 pr-14")} />
        {choix.etat && <input type="hidden" name="etat" value={choix.etat} />}
        {choix.ville && <input type="hidden" name="ville" value={choix.ville} />}
        <button aria-label="Chercher" className="absolute top-1 right-1 grid size-11 cursor-pointer place-items-center rounded-tuile"><IconLoupe size={22} /></button>
      </Form>
      <nav aria-label="État" className="-mx-5 mt-4 flex gap-1 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
        {[["", "Tous", tous] as const, ...(Object.keys(ETATS) as Statut[]).map((s) => [s, ETATS[s], l.par_statut[s] ?? 0] as const)].map(([s, nom, n]) => (
          <Link key={s} href={vers({ etat: s })} scroll={false} aria-current={choix.etat === s ? "page" : undefined} className={cn(puce, "shrink-0 bg-azur")}>{nom}<span className="chiffres">{n}</span></Link>
        ))}
      </nav>
      {(choix.q || choix.ville) && <p className="mt-4">{pluriel(l.total, "restaurant")}{choix.q && <> pour «&nbsp;{choix.q}&nbsp;»</>}{choix.ville && !choix.q && l.liste[0] && <> à {l.liste[0].ville}</>}. <Link href={R} className="font-medium">Tout voir</Link></p>}
      {l.liste.length === 0 ? <div className="mt-6"><Vide>{tous ? "Aucun restaurant ici." : "Aucun restaurant ne correspond."}</Vide></div> : <ul className="mt-4 divide-y divide-filet border-y border-filet">{l.liste.map((r) => <li key={r.id}><Un r={r} /></li>)}</ul>}
      {l.total > l.liste.length && l.liste.length < 200 && <p className="mt-6 text-center"><Link href={vers({ n: l.liste.length + PAR_PAGE })} scroll={false} className={cn(bouton, "bg-azur text-nuit")}>Voir la suite</Link></p>}
      {l.total > 200 && l.liste.length >= 200 && <p className="mt-6 text-taupe">Les 200 premiers sont affichés. Cherchez un nom pour trouver les autres.</p>}
    </>
  );
}

function Un({ r }: { r: Ligne }) {
  return (
    <Link href={`${R}/${r.id}`} prefetch={false} className="flex items-center gap-4 py-4 no-underline">
      <Avatar nom={r.nom} src={r.photo} taille="size-13" />
      <span className="min-w-0 flex-1">
        <span className="block text-[1.15rem] font-medium break-words">{r.nom}</span>
        <span className="block text-taupe">{[r.quartier, r.ville].filter(Boolean).join(", ")}</span>
        <span className="block text-taupe">{r.statut === "en_attente" ? `Inscrit le ${dateLongue(r.le)}, ${pluriel(r.plats, "plat")}` : `${pluriel(r.tickets, "ticket")} en 30 jours`}{r.fin && (r.statut === "essai" || r.statut === "actif") && `, jusqu’au ${dateLongue(r.fin)}`}</span>
      </span>
      <Etat s={r.statut} />
    </Link>
  );
}
