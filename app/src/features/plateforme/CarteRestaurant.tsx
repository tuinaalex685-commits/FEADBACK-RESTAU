import Link from "next/link";
import { ViewTransition } from "react";
import type { RestaurantListe } from "@/donnees/lire";
import { Photo } from "@/features/site/base";
import { etatOuverture, pluriel, prix } from "@/features/site/format";

export type RestaurantCarte = Omit<RestaurantListe, "horaires"> & { ouverture: { ouvert: boolean; texte: string } };
export const enCarte = ({ horaires, ...r }: RestaurantListe, maintenant: string): RestaurantCarte => ({ ...r, ouverture: etatOuverture(horaires, maintenant) });

export function CarteRestaurant({ r, priority }: { r: RestaurantCarte; priority?: boolean }) {
  return (
    <Link href={`/r/${r.slug}`} prefetch className="group block no-underline">
      <ViewTransition name={`resto-${r.slug}`} share="morph" default="none">
        <span className="relative block aspect-[4/5] overflow-hidden rounded-bloc bg-azur max-sm:-mx-5 max-sm:rounded-none">{r.photo && <Photo src={r.photo} alt="" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" priority={priority} className="transition-transform duration-1200 ease-sortie group-hover:scale-[1.04]" />}</span>
      </ViewTransition>
      <span className="mt-5 block text-[1.6rem] leading-[1.1] font-medium tracking-tight [font-variation-settings:'wdth'_110]">{r.nom}</span>
      <span className="mt-2 block">{r.quartier}, {r.ville}</span>
      <span className="mt-0.5 flex items-center gap-2"><span aria-hidden className={r.ouverture.ouvert ? "size-2 rounded-full bg-bleu" : "size-2 rounded-full border border-taupe"} />{r.ouverture.texte}</span>
      {r.prix && <span className="mt-0.5 block text-taupe">{pluriel(r.nbPlats, "repas", "repas")}, de {prix(r.prix.min)} à {prix(r.prix.max)}</span>}
    </Link>
  );
}
