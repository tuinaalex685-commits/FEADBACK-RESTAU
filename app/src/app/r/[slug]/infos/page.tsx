import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { donnees } from "@/data";
import { ContenuPage } from "@/features/site-public/composants";
import { cleTheme, etatOuverture, heure, lienItineraire, nomJour } from "@/features/site-public/format";
import { IconItineraire, IconWhatsApp } from "@/ui/icons";

export const metadata: Metadata = { title: "Infos" };

export default async function InfosRestaurant({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await donnees.restaurant(slug);
  if (!r) notFound();

  const maintenant = donnees.maintenant();
  const ouverture = etatOuverture(r.horaires, maintenant);
  const aujourdhui = new Date(maintenant).getUTCDay();
  const whatsapp = `https://wa.me/${r.whatsapp.replace(/\D/g, "")}`;

  return (
    <ContenuPage className="mx-auto max-w-6xl px-5 sm:px-8">
      <div className="grid items-center gap-8 pb-10 pt-8 lg:grid-cols-[1.2fr_0.8fr] lg:pt-14">
        <header>
          <h1 className="text-[clamp(3rem,9vw,5.6rem)] font-extrabold leading-[0.9] tracking-tight [font-variation-settings:'wdth'_76]">Nous trouver</h1>
          <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-papier px-4 py-2">
            <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${ouverture.ouvert ? "bg-feuille" : "bg-taupe/50"}`} />
            {ouverture.texte}
          </p>
        </header>
        <div className="relative mx-auto aspect-square w-48 lg:w-72">
          <Image src={`/demo/3d/epingle-${cleTheme(r)}.webp`} alt="" fill sizes="288px" className="flotte object-contain" />
        </div>
      </div>

      <div className="grid gap-12 lg:grid-cols-2">
        <section aria-labelledby="titre-adresse">
          <h2 id="titre-adresse" className="text-[1.6rem] font-extrabold tracking-tight [font-variation-settings:'wdth'_86]">
            Adresse
          </h2>
          <p className="mt-3 max-w-[40ch] text-[1.1rem] leading-relaxed">{r.adresse}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={lienItineraire(r)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-encre px-5 font-semibold text-papier transition-transform duration-150 hover:-translate-y-0.5"
            >
              <IconItineraire size={18} />
              Ouvrir l&apos;itinéraire
            </a>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-resto px-5 font-semibold text-sur-resto transition-transform duration-150 hover:-translate-y-0.5">
              <IconWhatsApp size={18} />
              Écrire sur WhatsApp
            </a>
          </div>
          <p className="mt-4 text-[0.9rem] text-taupe">Pour réserver une table ou demander un plat, écrivez directement à la maison.</p>
        </section>

        <section aria-labelledby="titre-horaires">
          <h2 id="titre-horaires" className="text-[1.6rem] font-extrabold tracking-tight [font-variation-settings:'wdth'_86]">
            Horaires
          </h2>
          <dl className="mt-3">
            {[1, 2, 3, 4, 5, 6, 0].map((j) => {
              const h = r.horaires.find((x) => x.jour === j)!;
              const estAujourdhui = j === aujourdhui;
              return (
                <div key={j} className={`flex justify-between gap-4 border-t border-encre/12 py-3 ${estAujourdhui ? "font-bold" : ""}`}>
                  <dt className="capitalize">
                    {nomJour(j)}
                    {estAujourdhui && <span className="ml-2 rounded-full bg-surligne px-2 py-0.5 text-[0.75rem] font-semibold normal-case">aujourd&apos;hui</span>}
                  </dt>
                  <dd className="chiffres">{"ferme" in h ? "fermé" : `${heure(h.ouverture)} à ${heure(h.fermeture)}`}</dd>
                </div>
              );
            })}
          </dl>
        </section>
      </div>
    </ContenuPage>
  );
}
