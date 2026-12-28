import Image from "next/image";
import type { PlatDemo } from "@/data/demo/plats";
import { cn } from "./cn";

/**
 * Carrousel 3D des plats : défilement horizontal natif (doigt, molette, clavier),
 * arrêt sur chaque plat, et rotation 3D pilotée par le CSS selon la position.
 * Aucun JavaScript : rien à télécharger, fluide même sur un petit téléphone.
 */
export function CarrouselPlats({ plats, className }: { plats: PlatDemo[]; className?: string }) {
  return (
    <section aria-label="Plats signature" className={cn("relative", className)}>
      <ul
        tabIndex={0}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-[max(1.25rem,calc(50%-11rem))] pb-6 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline-offset-[-3px]"
      >
        {plats.map((p, i) => (
          <li key={p.slug} className="carte-3d w-[72vw] max-w-[22rem] shrink-0 snap-center">
            <figure>
              <div className="relative aspect-[4/5] overflow-hidden rounded-(--radius-bloc) bg-encre/10">
                <Image
                  src={p.photo}
                  alt={p.nom}
                  fill
                  sizes="(max-width: 640px) 72vw, 352px"
                  quality={70}
                  priority={i === 0}
                  className="object-cover"
                />
                <span className="absolute left-4 top-4 rounded-full bg-papier/95 px-3 py-1 text-[0.78rem] font-semibold text-encre">
                  {p.categorie}
                </span>
              </div>
              <figcaption className="px-1 pt-4">
                <p className="text-[1.35rem] font-extrabold leading-tight tracking-tight [font-variation-settings:'wdth'_80]">{p.nom}</p>
                <p className="mt-1 text-[0.95rem] text-taupe">{p.description}</p>
                <p className="mt-2 text-[0.72rem] text-taupe">
                  Photo :{" "}
                  <a href={p.credit.source} className="underline" rel="noopener noreferrer" target="_blank">
                    {p.credit.auteur}
                  </a>
                  , {p.credit.licence}
                </p>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
