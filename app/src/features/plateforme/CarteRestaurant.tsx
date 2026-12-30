import Link from "next/link";
import type { RestaurantListe } from "@/donnees/lire";
import { Photo } from "@/features/site/base";
import { etatOuverture, pluriel, prix } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { IconFleche } from "@/ui/icons";

export type RestaurantCarte = Omit<RestaurantListe, "horaires"> & { ouverture: { ouvert: boolean; texte: string } };
export const enCarte = ({ horaires, ...r }: RestaurantListe, maintenant: string): RestaurantCarte => ({ ...r, ouverture: etatOuverture(horaires, maintenant) });

export function CarteRestaurant({ r, priority }: { r: RestaurantCarte; priority?: boolean }) {
  return (
    <Link href={`/r/${r.slug}`} className="group block no-underline">
      <span className="relative block aspect-[4/3] overflow-hidden rounded-bloc bg-azur">
        {r.photo && <Photo src={r.photo} alt="" sizes="(min-width: 1024px) 360px, (min-width: 640px) 46vw, 92vw" priority={priority} className="transition-transform duration-700 ease-sortie group-hover:scale-105" />}
        <span className={cn("absolute top-4 left-4 rounded-full px-3.5 py-1.5 text-[0.92rem] font-extrabold", r.ouverture.ouvert ? "bg-jaune text-nuit" : "bg-white text-nuit")}>{r.ouverture.texte}</span>
      </span>
      <span className="mt-4 flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block text-[1.75rem] leading-[1.05] font-extrabold tracking-tight [font-variation-settings:'wdth'_84]">{r.nom}</span>
          <span className="mt-1.5 block font-semibold">{r.quartier}, {r.ville}</span>
          {r.prix && <span className="mt-0.5 block text-taupe">{pluriel(r.nbPlats, "repas", "repas")}, de {prix(r.prix.min)} à {prix(r.prix.max)}</span>}
        </span>
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-jaune transition-transform duration-300 ease-sortie group-hover:-rotate-45"><IconFleche size={20} strokeWidth={2.2} /></span>
      </span>
    </Link>
  );
}
