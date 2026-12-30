"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/ui/cn";
import { IconCroix, IconLoupe } from "@/ui/icons";
import { adresse, adresseListe } from "./fil";

type Choix = { slug: string; nom: string; ville: string };

/**
 * Filtrer un fil par restaurant. Avec des milliers de restaurants, un menu déroulant est inutilisable : on tape quelques
 * lettres et la base propose. Le choix vit dans l'adresse : il se partage, et le bouton Retour le respecte.
 */
export function ChoixRestaurant({ base, choisi, className }: { className?: string; base: string; choisi?: { nom: string } }) {
  const [ouvert, setOuvert] = useState(false);
  const [texte, setTexte] = useState("");
  const [trouves, setTrouves] = useState<Choix[] | "panne">();
  const boite = useRef<HTMLDivElement>(null);
  const liste = useId();

  useEffect(() => {
    if (!ouvert) return;
    const arret = new AbortController();
    const minuterie = setTimeout(() => {
      fetch(adresse("/api/restaurants", { q: texte.trim() }), { signal: arret.signal })
        .then(async (r) => { if (!r.ok) throw new Error(String(r.status)); setTrouves(await r.json()); })
        .catch(() => { if (!arret.signal.aborted) setTrouves("panne"); });
    }, texte ? 250 : 0);
    return () => { clearTimeout(minuterie); arret.abort(); };
  }, [ouvert, texte]);

  const fermer = () => { setOuvert(false); setTexte(""); };
  if (choisi) return (
    <div className={cn("text-nuit", className)}>
      <Link href={base} scroll={false} aria-label={`${choisi.nom}. Revenir à tous les restaurants`} className="inline-flex min-h-12 max-w-full items-center gap-3 rounded-full border border-nuit/40 bg-white px-5 font-medium no-underline"><span className="truncate">{choisi.nom}</span><IconCroix size={18} strokeWidth={2.2} className="shrink-0" /></Link>
    </div>
  );
  return (
    <div ref={boite} onBlur={(e) => { if (!boite.current?.contains(e.relatedTarget)) fermer(); }} onKeyDown={(e) => { if (e.key === "Escape") fermer(); }} className={cn("relative max-w-sm text-nuit", className)}>
      <IconLoupe size={19} strokeWidth={2.2} className="pointer-events-none absolute top-3.5 left-4" />
      <input type="search" value={texte} onFocus={() => setOuvert(true)} onChange={(e) => { setTexte(e.target.value); setOuvert(true); }} aria-label="Choisir un restaurant" aria-controls={liste} aria-expanded={ouvert} role="combobox" aria-autocomplete="none" aria-haspopup="dialog" maxLength={60} autoComplete="off" spellCheck={false} placeholder="Quel resto ?" className="h-12 w-full rounded-full border border-nuit/40 bg-white pr-4 pl-11 text-ellipsis placeholder:text-taupe" />
      <div id={liste} role="dialog" aria-label="Restaurants trouvés" onMouseDown={(e) => e.preventDefault() /* Safari ne donne pas le focus à un lien : sans cela, la liste se fermerait avant le clic */} hidden={!ouvert} className="absolute top-14 right-0 z-20 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-[18px] bg-white shadow-xl lg:right-auto lg:left-0">
        {trouves === "panne" ? <p role="status" className="p-4">La connexion a coupé. Réessayez.</p>
          : !trouves ? <p role="status" className="p-4">On cherche…</p>
          : !trouves.length ? <p role="status" className="p-4">Aucun restaurant à ce nom.</p>
          : <ul className="max-h-72 divide-y divide-filet overflow-y-auto">{trouves.map((r) => <li key={r.slug}><Link href={adresseListe(base, { restaurant: r.slug })} scroll={false} onClick={fermer} className="block px-4 py-3 no-underline -outline-offset-4 hover:bg-azur"><span className="block leading-tight font-medium">{r.nom}</span><span className="block text-[0.9rem] text-taupe">{r.ville}</span></Link></li>)}</ul>}
      </div>
    </div>
  );
}
