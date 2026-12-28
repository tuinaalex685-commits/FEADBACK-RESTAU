import type { Metadata } from "next";
import { CREDITS_DEMO } from "@/demo/photos";
import { cadre, Titre } from "@/features/site/base";

export const metadata: Metadata = { title: "Crédits photos" };
export default function Page() {
  return (
    <>
      <Titre fond="bg-orange text-nuit" phrase="Les photographes dont le travail illustre ce site.">Crédits photos</Titre>
      <div className={`${cadre} py-14 text-lg lg:py-20`}>
        <ul className="grid max-w-3xl divide-y divide-filet">
          {CREDITS_DEMO.map((c) => <li key={c.photo} className="py-3"><strong>{c.nom}</strong><br /><a href={c.source} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center">{c.auteur}, {c.licence}</a></li>)}
          <li className="py-3"><strong>Photos de personnes</strong><br /><a href="https://www.pexels.com/license/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center">Pexels, licence d’utilisation libre</a></li>
        </ul>
      </div>
    </>
  );
}
