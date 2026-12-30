import Link from "next/link";
import { ViewTransition } from "react";
import type { RestaurantListe } from "@/donnees/lire";
import { Avatar, Photo } from "@/features/site/base";
import { etatOuverture, pluriel, prix } from "@/features/site/format";
import { cn } from "@/ui/cn";

export type RestaurantCarte = Omit<RestaurantListe, "horaires"> & { ouverture: { ouvert: boolean; texte: string } };
export const enCarte = ({ horaires, ...r }: RestaurantListe, maintenant: string): RestaurantCarte => ({ ...r, ouverture: etatOuverture(horaires, maintenant) });

/** Trois assiettes, la photo du restaurant en médaillon : on voit ce qu'on y mange avant d'entrer. */
export function CarteRestaurant({ r, priority }: { r: RestaurantCarte; priority?: boolean }) {
  const photos = r.apercu.length === 3 ? r.apercu : [r.apercu[0] ?? r.photo].flatMap((x) => x ?? []);
  return (
    <Link href={`/r/${r.slug}`} prefetch className="group block overflow-hidden rounded-[18px] bg-white text-nuit no-underline">
      <span className={cn("grid h-44 gap-0.5 bg-azur lg:h-48", photos.length === 3 && "grid-cols-[2fr_1fr] grid-rows-2")}>
        {photos.map((src, i) => <span key={src} className={cn("relative overflow-hidden", i === 0 && "row-span-2")}><Photo src={src} alt="" sizes={i ? "140px" : "(min-width: 1024px) 270px, 65vw"} priority={priority && i === 0} className="transition-transform duration-1000 ease-sortie group-hover:scale-105" /></span>)}
      </span>
      <span className="relative flex gap-3.5 px-4 pt-3.5 pb-5">
        <ViewTransition name={`resto-${r.slug}`} share="morph" default="none"><span className="-mt-9 block shrink-0 self-start rounded-full ring-4 ring-white"><Avatar nom={r.nom} src={r.photo} taille="size-16" /></span></ViewTransition>
        <span className="min-w-0">
          <span className="block text-[1.2rem] leading-tight font-semibold underline-offset-4 group-hover:underline">{r.nom}</span>
          <span className="mt-1 block text-[0.95rem] leading-snug">{r.quartier}, {r.ville}</span>
          <span className="mt-0.5 flex items-center gap-2 text-[0.95rem]"><span aria-hidden className={cn("size-2 shrink-0 rounded-full", r.ouverture.ouvert ? "bg-bleu" : "border border-taupe")} />{r.ouverture.texte}</span>
          {r.prix && <span className="mt-0.5 block text-[0.95rem] text-taupe">{pluriel(r.nbPlats, "repas", "repas")}, de {prix(r.prix.min)} à {prix(r.prix.max)}</span>}
        </span>
      </span>
    </Link>
  );
}
