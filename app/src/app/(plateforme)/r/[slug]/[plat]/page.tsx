import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { filAriane, plat, platRacontable, restaurant } from "@/domain/structure";
import { slugVille } from "@/domain/villes";
import { lireAvis, lireProfil } from "@/donnees/lire";
import { FicheRepas } from "@/features/plateforme/FicheRepas";
import { Structure } from "@/features/plateforme/Structure";
import { pluriel, prix } from "@/features/site/format";
import { absolu, fiche } from "@/site";

export const revalidate = 60;
/** Aucune page fabriquée d'avance : chacune l'est à sa première visite, puis reste prête. */
export const generateStaticParams = () => [];

async function lire(params: PageProps<"/r/[slug]/[plat]">["params"]) {
  const { slug, plat: demande } = await params;
  const r = await lireProfil(slug);
  const categorie = r?.menu.find((c) => c.plats.some((p) => p.slug === demande));
  const p = categorie?.plats.find((x) => x.slug === demande);
  return r && categorie && p ? { r, categorie, p } : null;
}

export async function generateMetadata({ params }: PageProps<"/r/[slug]/[plat]">): Promise<Metadata> {
  const trouve = await lire(params);
  if (!trouve) return { title: { absolute: "Repas introuvable, TablePulse" } };
  const { r, p } = trouve;
  const aime = p.aime?.nombre ? ` Aimé par ${p.aime.bons} ${p.aime.nombre > 1 ? "clients" : "client"} sur ${p.aime.nombre}.` : "";
  return fiche({
    titre: `${p.nom} chez ${r.nom}, ${r.ville} : prix et avis`,
    description: `${p.nom} à ${prix(p.prix)} chez ${r.nom}, ${[r.quartier, r.ville].filter(Boolean).join(", ")}. ${p.description}${aime}`.trim(),
    chemin: `/r/${r.slug}/${p.slug}`, photo: p.photo ?? r.photo, indexer: !r.exemple && platRacontable(p),
  });
}

export default async function Page({ params }: PageProps<"/r/[slug]/[plat]">) {
  const trouve = await lire(params);
  if (!trouve) notFound();
  const { r, categorie, p } = trouve;
  const avis = await lireAvis({ restaurantId: r.id, platId: p.id, limite: 12 });
  return (
    <>
      {!r.exemple && <Structure noeuds={[{ ...plat(absolu, r, p), mainEntityOfPage: absolu(`/r/${r.slug}/${p.slug}`) }, restaurant(absolu, r), filAriane(absolu, [["Restaurants", "/restaurants"], [r.ville, `/restaurants/${slugVille(r.ville)}`], [r.nom, `/r/${r.slug}`], [p.nom, `/r/${r.slug}/${p.slug}`]])]} />}
      <FicheRepas r={r} p={p} voisins={categorie.plats.filter((x) => x.id !== p.id)} categorie={categorie.nom} avis={avis} maintenant={new Date().toISOString()} titreAvis={avis.length ? `${pluriel(avis.length, "avis", "avis")} sur ce repas` : ""} />
    </>
  );
}
