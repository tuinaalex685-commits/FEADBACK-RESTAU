"use client";

import Link from "next/link";
import { motDe } from "@/domain/appreciations";
import { useEtat, useMaintenant } from "@/magasin/magasin";
import { Avatar, Photo, VisiteVerifiee } from "./base";
import { Coeur } from "./Coeur";
import { ilYa } from "./format";
import type { Commentaire as C } from "./lecture";
import { Signaler } from "./Signaler";

/** Le nom n'ouvre un profil que pour un membre connecté, et si son auteur l'a permis. */
export function NomAuteur({ auteur, nom, className }: { auteur: C["auteur"]; nom: string; className?: string }) {
  const { session } = useEtat();
  return auteur && session.clientId && auteur.profilVisible ? <Link href={`/membre/${auteur.id}`} className={className}>{nom}</Link> : <span className={className}>{nom}</span>;
}

export function Commentaire({ c, signalable = true }: { c: C; signalable?: boolean }) {
  const maintenant = useMaintenant();
  const { restaurant } = useEtat();
  const { avis } = c;
  return (
    <article className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 py-6 lg:gap-x-4">
      <Avatar nom={c.nom} src={c.auteur?.avatar} />
      <div className="min-w-0">
        <p className="leading-snug">
          <NomAuteur auteur={c.auteur} nom={c.nom} className="font-semibold" />
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[0.88rem]">
            <VisiteVerifiee />
            <time dateTime={avis.creeLe} className="text-taupe">{ilYa(avis.creeLe, maintenant)}</time>
          </span>
        </p>
        {c.texte && <p className="mt-2.5 text-[1.18rem] leading-relaxed break-words">{c.texte}</p>}
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {c.plats.map(({ plat, note }) => (
            <li key={plat.id} className="min-w-0">
              <Link href={`/salle/repas/${plat.slug}`} className="inline-flex min-h-9 flex-wrap items-center gap-x-1.5 rounded-full bg-azur px-3.5 py-1 text-[0.92rem] leading-tight no-underline transition-colors hover:bg-jaune">
                {plat.nom}
                {note && <strong>{motDe(note)}</strong>}
              </Link>
            </li>
          ))}
        </ul>
        {c.photos.length > 0 && (
          <div className="mt-4 flex gap-2">
            {c.photos.map((src) => (
              <span key={src} className="relative block aspect-[4/5] w-full max-w-60 min-w-0 overflow-hidden rounded-bloc bg-azur">
                <Photo src={src} alt={`Photo du repas de ${c.nom}`} sizes="240px" />
              </span>
            ))}
          </div>
        )}
        {avis.reponse && (
          <div className="mt-4 rounded-bloc bg-azur p-4">
            <p className="text-[0.92rem] font-semibold">{restaurant.nom} répond</p>
            <p className="mt-1">{avis.reponse.texte}</p>
          </div>
        )}
        {signalable && <div className="mt-1"><Signaler type="avis" id={avis.id} /></div>}
      </div>
      <Coeur type="avis" id={avis.id} likes={avis.likes} libelle={`le commentaire de ${c.nom}`} vertical className="self-start" />
    </article>
  );
}
