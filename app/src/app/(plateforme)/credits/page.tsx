import type { Metadata } from "next";
import { CREDITS_DEMO } from "@/demo/photos";
import { listerRepas } from "@/donnees/lire";
import { cadre, Titre } from "@/features/site/base";

export const metadata: Metadata = { title: "Crédits photos", robots: { index: false, follow: true } };
export const dynamic = "force-dynamic";

export default async function Page() {
  const repas = (await listerRepas()).flatMap((p) => (p.credit ? [{ photo: p.photo ?? p.id, nom: p.nom, ...p.credit }] : []));
  // Les photos des menus, plus celles qui restent dans le parcours du QR, une seule fois chacune.
  const credits = [...new Map([...CREDITS_DEMO, ...repas].map((c) => [c.source, c])).values()];
  return (
    <>
      <Titre phrase="Les photographes dont le travail illustre ce site.">Crédits photos</Titre>
      <div className={`${cadre} py-14 text-lg lg:py-20`}>
        <ul className="grid max-w-3xl divide-y divide-filet">
          {credits.map((c) => <li key={c.source} className="py-3"><strong>{c.nom}</strong><br /><a href={c.source} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center">{c.auteur}, {c.licence}</a></li>)}
          <li className="py-3"><strong>Photos de personnes</strong><br /><a href="https://www.pexels.com/license/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center">Pexels, licence d’utilisation libre</a></li>
          <li className="py-3"><strong>Photos d’ambiance</strong><br />{[["https://stocksnap.io/photo/eat-food-EWWJV5R5RR", "Timur Saglambilek"], ["https://stocksnap.io/photo/grilled-food-FWJC3SUNGR", "Malidate Van"], ["https://www.rawpixel.com/image/5908431/image-public-domain-leaf-green", "rawpixel"]].map(([href, nom]) => <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="mr-5 inline-flex min-h-11 items-center">{nom}, CC0</a>)}</li>
        </ul>
      </div>
    </>
  );
}
