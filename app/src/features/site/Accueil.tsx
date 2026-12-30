"use client";

import Link from "next/link";
import { popularitePlats } from "@/domain/indicateurs";
import { useEtat, useMaintenant } from "@/magasin/magasin";
import { cn } from "@/ui/cn";
import { bouton, cadre, Photo } from "./base";
import { Commentaire } from "./Commentaire";
import { etatOuverture, lienItineraire, lienWhatsApp, pluriel } from "./format";
import { commentaires, moments } from "./lecture";
import { ListeRepas } from "./ListeRepas";
import { PlatVedette } from "./PlatVedette";
import { proportions } from "@/demo/gens";

const grand = "titre-pub text-[clamp(2.9rem,12vw,7.5rem)] leading-[0.88]";

export function Accueil() {
  const e = useEtat();
  const { restaurant } = e;
  const pop = popularitePlats(e.avis, e.story);
  const aimes = pop.disponible ? pop.valeur.flatMap((v) => { const p = e.plats.find((x) => x.id === v.platId && x.photo); return p ? [{ href: `/salle/repas/${p.slug}`, nom: p.nom, sous: pluriel(v.commentaires, "commentaire"), photo: p.photo! }] : []; }).slice(0, 5) : [];
  const avis = commentaires(e);
  const enTete = avis.slice(0, 40).sort((a, b) => b.avis.likes.length - a.avis.likes.length).filter((c, i, l) => !c.photos[0] || l.findIndex((x) => x.photos[0] === c.photos[0]) === i).slice(0, 3);
  const gens = moments(e);
  const ouverture = etatOuverture(restaurant.horaires, useMaintenant());
  return (
    <>
      <PlatVedette avant={`${restaurant.nom},`}>
        <p className="max-w-[26ch] text-xl leading-snug font-semibold">{restaurant.accroche}</p>
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5">
          <Link href="/salle/commentaires" className={cn(bouton, "bg-jaune text-nuit")}>Lire les commentaires</Link>
          <Link href="/salle/repas" className={cn(bouton, "bg-white text-nuit max-lg:hidden")}>Voir les repas</Link>
        </div>
      </PlatVedette>

      <section className={cn(cadre, "py-18 lg:py-28")}>
        <h2 className={grand}>Ce que la salle redemande</h2>
        {aimes.length > 0 && <ListeRepas repas={aimes} />}
      </section>

      <section className="bg-jaune py-18 lg:py-28">
        <div className={cn(cadre, "grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]")}>
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className={grand}>Ça parle à table</h2>
            <p className="mt-5 max-w-[34ch] text-xl leading-snug font-semibold">Impossible d’écrire ici sans avoir mangé : chaque avis part du QR d’un ticket servi en salle.</p>
            <Link href="/salle/commentaires" className={cn(bouton, "mt-7 bg-nuit text-white")}>Lire les {pluriel(avis.length, "commentaire")}</Link>
          </div>
          <div className="grid gap-3">
            {enTete.map((c) => <div key={c.avis.id} className="rounded-[1.75rem] bg-white px-4 sm:px-6"><Commentaire c={c} signalable={false} /></div>)}
          </div>
        </div>
      </section>

      <section className="overflow-clip bg-nuit py-18 text-white lg:py-28">
        <div className={cn(cadre, "flex flex-wrap items-end justify-between gap-6")}>
          <h2 className={grand}>#StoryTime</h2>
          <Link href="/salle/story" className={cn(bouton, "bg-white text-nuit")}>Entrer dans Story Time</Link>
        </div>
        <ul aria-label="Dernières photos des clients" className="mt-9 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] lg:scroll-px-[max(2rem,calc((100vw-68rem)/2))] lg:gap-4 lg:px-[max(2rem,calc((100vw-68rem)/2))]">
          {gens.slice(0, 9).map((m) => (
            <li key={m.story.id} className="snap-start">
              <Link href={`/salle/story/${m.story.id}`} className="group block no-underline">
                <span className="relative block h-88 overflow-hidden rounded-[1.75rem] bg-bleu lg:h-115" style={{ aspectRatio: proportions(m.story.photos[0]) }}>
                  <Photo src={m.story.photos[0]} alt={`${m.nom} : ${m.story.legende}`} sizes="(min-width: 1024px) 690px, 530px" className="transition-transform duration-700 ease-sortie group-hover:scale-[1.04]" />
                </span>
                <span className="mt-3 block font-extrabold">{m.nom}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-orange py-18 text-nuit lg:py-28">
        <div className={cn(cadre, "grid items-end gap-8 lg:grid-cols-[1fr_auto]")}>
          <div>
            <h2 className={grand}>{ouverture.ouvert ? "On vous garde une table ?" : "À très vite à table"}</h2>
            <p className="mt-5 text-xl leading-snug font-semibold">{ouverture.texte}<br />{restaurant.adresse}</p>
          </div>
          <div className="flex flex-wrap gap-2.5 lg:flex-col">
            <a href={lienWhatsApp(restaurant)} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-nuit text-white")}>Écrire sur WhatsApp</a>
            <a href={lienItineraire(restaurant)} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-white text-nuit")}>Venir au restaurant</a>
          </div>
        </div>
      </section>
    </>
  );
}
