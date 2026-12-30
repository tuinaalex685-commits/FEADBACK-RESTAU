"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { APPRECIATIONS } from "@/domain/appreciations";
import { appreciationPlat } from "@/domain/indicateurs";
import { useEtat } from "@/magasin/magasin";
import { cn } from "@/ui/cn";
import { bouton, cadre, Photo } from "./base";
import { Commentaire } from "./Commentaire";
import { pluriel, prix } from "./format";
import { commentaires } from "./lecture";
import { PlatVedette } from "./PlatVedette";

export function FichePlat({ slug }: { slug: string }) {
  const e = useEtat();
  const plat = e.plats.find((p) => p.slug === slug);
  if (!plat) notFound();
  const lies = commentaires(e).filter((c) => c.plats.some((p) => p.plat.id === plat.id));
  const { bons, nombre } = appreciationPlat(e.avis, plat.id);
  const notes = e.avis.filter((a) => a.moderation === "publie").flatMap((a) => a.notesPlats.filter((n) => n.platId === plat.id && n.note).map((n) => n.note));
  const etat = <p className="text-2xl font-extrabold">{plat.disponible ? prix(plat.prix) : "Pas disponible aujourd’hui"}</p>;
  return (
    <>
      {plat.slug === "poulet-braise" ? (
        <PlatVedette><div><p className="max-w-[28ch] text-xl leading-snug font-semibold">{plat.description}</p>{etat}</div></PlatVedette>
      ) : (
        <header className="bg-bleu text-white">
          <div className={cn(cadre, "grid items-center gap-x-14 gap-y-8 pt-24 pb-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:pt-36 lg:pb-18", !plat.photo && "lg:grid-cols-1")}>
            {plat.photo && <span className="relative block aspect-[4/3] overflow-hidden rounded-bloc bg-nuit lg:order-2"><Photo src={plat.photo} alt={plat.nom} sizes="(min-width: 1024px) 530px, 92vw" priority /></span>}
            <div>
              <h1 className="titre-pub text-[clamp(2.9rem,12vw,6rem)] leading-[0.9] break-words">{plat.nom}</h1>
              <p className="mt-5 mb-4 max-w-[38ch] text-xl leading-snug font-semibold">{plat.description}</p>
              {etat}
            </div>
          </div>
        </header>
      )}
      <div className={cn(cadre, "grid gap-x-16 gap-y-6 py-14 lg:grid-cols-[20rem_minmax(0,1fr)] lg:py-20")}>
        <aside className="lg:sticky lg:top-28 lg:self-start">
          {nombre > 0 ? (
            <>
              <h2 className="text-[2.1rem]">Aimé par {bons} clients sur {nombre}</h2>
              <dl className="mt-5 grid gap-2.5">
                {[...APPRECIATIONS].reverse().map(({ note, mot }) => {
                  const n = notes.filter((x) => x === note).length;
                  return (
                    <div key={note} className="grid grid-cols-[6rem_1fr_2rem] items-center gap-3 font-semibold">
                      <dt>{mot}</dt>
                      <dd className="contents"><span aria-hidden className="h-3.5 overflow-hidden rounded-full bg-azur"><span className="block h-full rounded-full bg-orange" style={{ width: `${(n / nombre) * 100}%` }} /></span><span className="chiffres text-right">{n}</span></dd>
                    </div>
                  );
                })}
              </dl>
            </>
          ) : <h2 className="text-[2.1rem]">Pas encore goûté</h2>}
          <Link href="/avis" className={cn(bouton, "mt-7 bg-nuit text-white")}>Donner mon avis</Link>
          {plat.credit && <p className="mt-6 text-[0.9rem] text-taupe">Photo : <a href={plat.credit.source} target="_blank" rel="noopener noreferrer">{plat.credit.auteur}</a>, {plat.credit.licence}</p>}
        </aside>
        <section aria-label={`Commentaires sur ${plat.nom}`} className="max-w-2xl">
          <h2 className="text-[2.1rem]">{lies.length ? pluriel(lies.length, "commentaire") : "Aucun commentaire pour l’instant"}</h2>
          <div className="divide-y divide-filet">{lies.slice(0, 8).map((c) => <Commentaire key={c.avis.id} c={c} />)}</div>
          {lies.length > 8 && <Link href="/salle/commentaires" className="inline-flex min-h-11 items-center font-bold underline">Lire tous les commentaires</Link>}
        </section>
      </div>
    </>
  );
}
