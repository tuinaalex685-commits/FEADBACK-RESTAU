import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { donnees } from "@/data";
import { popularitePlats } from "@/domain/indicateurs";
import { DefilementDoux } from "@/features/site-public/DefilementDoux";
import { cleTheme, etatOuverture, heure, lienItineraire, nomJour, prix } from "@/features/site-public/format";
import { NavRestaurant } from "@/features/site-public/NavRestaurant";
import { BandeauDemo } from "@/ui/Etats";

export async function generateStaticParams() {
  return (await donnees.listerRestaurants()).map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const r = await donnees.restaurant((await params).slug);
  if (!r) return {};
  return {
    title: { default: `${r.nom}, ${r.quartier}`, template: `%s | ${r.nom}` },
    description: `${r.accroche} ${r.description}`,
  };
}

export default async function LayoutRestaurant({ children, params }: { children: ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await donnees.restaurant(slug);
  if (!r) notFound();

  const [plats, categories, avis, story] = await Promise.all([
    donnees.plats(slug),
    donnees.categories(slug),
    donnees.avis(slug, { publicSeulement: true }),
    donnees.story(slug, { publicSeulement: true }),
  ]);
  const pop = popularitePlats(avis, story);
  const stats = new Map(pop.disponible ? pop.valeur.map((v) => [v.platId, v]) : []);
  const platsRecherche = plats
    .filter((p) => p.disponible)
    .map((p) => ({
      slug: p.slug,
      nom: p.nom,
      categorie: categories.find((c) => c.id === p.categorieId)?.nom ?? "",
      description: p.description,
      prix: prix(p.prix),
      photo: p.photo,
      resume: stats.get(p.id)?.commentaires ? `${stats.get(p.id)!.commentaires} commentaire${stats.get(p.id)!.commentaires > 1 ? "s" : ""}` : "Pas encore commenté",
    }));

  const theme = {
    "--r-accent": r.theme.accent,
    "--r-accent-texte": r.theme.accentTexte,
    "--r-sur-accent": r.theme.surAccent,
    "--r-surligne": r.theme.surligne,
  } as CSSProperties;
  const ouverture = etatOuverture(r.horaires, donnees.maintenant());

  return (
    <div style={theme} className="min-h-dvh">
      <DefilementDoux />
      <NavRestaurant
        infos={{ slug, nom: r.nom, quartier: r.quartier, whatsapp: r.whatsapp, adresse: r.adresse, itineraire: lienItineraire(r), cleTheme: cleTheme(r) }}
        plats={platsRecherche}
      />
      <div className="pt-[6.6rem] lg:pt-24">
        <BandeauDemo />
        {children}
      </div>

      <footer className="mt-24 bg-encre pb-28 pt-16 text-papier lg:pb-16">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <p className="text-[clamp(2.4rem,6vw,4.2rem)] font-extrabold leading-[0.95] tracking-tight [font-variation-settings:'wdth'_76]">{r.nom}</p>
            <p className="mt-4 max-w-[40ch] text-papier/70">{r.accroche}</p>
            <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-papier/10 px-3 py-1.5 text-[0.9rem]">
              <span aria-hidden className={`h-2 w-2 rounded-full ${ouverture.ouvert ? "bg-[#7ED3A4]" : "bg-papier/40"}`} />
              {ouverture.texte}
            </p>
          </div>
          <div>
            <h2 className="text-[1.05rem] font-bold tracking-normal [font-variation-settings:'wdth'_100]">Horaires</h2>
            <dl className="mt-3 space-y-1 text-[0.92rem] text-papier/75">
              {[1, 2, 3, 4, 5, 6, 0].map((j) => {
                const h = r.horaires.find((x) => x.jour === j)!;
                return (
                  <div key={j} className="flex justify-between gap-4">
                    <dt className="capitalize">{nomJour(j)}</dt>
                    <dd className="chiffres">{"ferme" in h ? "fermé" : `${heure(h.ouverture)} à ${heure(h.fermeture)}`}</dd>
                  </div>
                );
              })}
            </dl>
          </div>
          <div className="text-[0.92rem] text-papier/75">
            <h2 className="text-[1.05rem] font-bold tracking-normal text-papier [font-variation-settings:'wdth'_100]">Nous trouver</h2>
            <p className="mt-3">{r.adresse}</p>
            <p className="mt-6">
              Avis vérifiés par{" "}
              <Link href="/" className="font-semibold text-papier underline">
                TablePulse
              </Link>
              . Chaque avis vient d&apos;un repas servi et confirmé par le personnel.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
