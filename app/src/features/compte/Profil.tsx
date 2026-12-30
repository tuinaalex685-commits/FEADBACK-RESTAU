"use client";

import Link from "next/link";
import { Avatar, cadre, Photo } from "@/features/site/base";
import { Commentaire } from "@/features/site/Commentaire";
import { moisAnnee, pluriel } from "@/features/site/format";
import { commentaires, moments } from "@/features/site/lecture";
import { useEtat, usePret } from "@/magasin/magasin";
import { cn } from "@/ui/cn";
import { Connexion } from "./Connexion";

/** Profil d'un membre : réservé aux personnes connectées, et seulement si le membre l'a permis. */
export function Profil({ id }: { id: string }) {
  const e = useEtat();
  const pret = usePret();
  if (!pret) return <div className="min-h-svh bg-jaune" aria-busy="true"><h1 className="sr-only">Profil</h1></div>;
  if (!e.session.clientId) return <Connexion titre="Qui est-ce ?" phrase="Les profils se voient entre membres. Connectez-vous pour ouvrir celui-ci." />;
  const c = e.clients.find((x) => x.id === id);
  if (!c || (!c.profilVisible && c.id !== e.session.clientId))
    return <div className="min-h-svh bg-azur"><div className={cn(cadre, "pt-32 pb-20")}><h1 className="titre-pub text-[clamp(3rem,14vw,7rem)] leading-[0.88]">Profil privé</h1><p className="mt-5 text-xl font-semibold">Cette personne garde son profil pour elle.</p></div></div>;
  const avis = commentaires(e).filter((x) => x.avis.clientId === id);
  const photos = moments(e).filter((m) => m.story.clientId === id);
  return (
    <>
      <header className="bg-jaune">
        <div className={cn(cadre, "flex flex-wrap items-center gap-6 pt-28 pb-10 lg:pt-40")}>
          <span className="text-4xl"><Avatar nom={c.nomAffichage} src={c.avatar} taille="size-24 lg:size-32" /></span>
          <div>
            <h1 className="titre-pub text-[clamp(2.8rem,12vw,6.5rem)] leading-[0.88]">{c.nomAffichage}</h1>
            <p className="mt-3 text-xl font-semibold">Membre depuis {moisAnnee(c.creeLe)}</p>
          </div>
        </div>
      </header>
      <div className={cn(cadre, "pt-10 pb-20")}>
        {photos.length > 0 && (
          <section className="mb-14">
            <h2 className="text-[2.1rem]">{pluriel(photos.length, "photo")}</h2>
            <ul className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{photos.map((m) => <li key={m.story.id}><Link href={`/salle/story/${m.story.id}`} className="relative block aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-azur"><Photo src={m.story.photos[0]} alt={m.story.legende} sizes="(min-width: 1024px) 260px, 46vw" /></Link></li>)}</ul>
          </section>
        )}
        <section className="max-w-3xl">
          <h2 className="text-[2.1rem]">{avis.length ? pluriel(avis.length, "commentaire") : "Pas encore de commentaire"}</h2>
          <div className="mt-2 divide-y divide-filet">{avis.map((x) => <Commentaire key={x.avis.id} c={x} />)}</div>
        </section>
      </div>
    </>
  );
}
