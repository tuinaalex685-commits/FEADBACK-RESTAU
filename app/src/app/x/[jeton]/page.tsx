import type { Metadata } from "next";
import { JETON, operer } from "@/donnees/ecrire";
import { Parcours, QrFerme } from "@/features/visite/Parcours";
import type { Visite } from "@/features/visite/type";

export const metadata: Metadata = { title: "Votre repas", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default async function Page({ params }: PageProps<"/x/[jeton]">) {
  const { jeton } = await params;
  if (!JETON.test(jeton)) return <QrFerme statut="inconnue" />;
  const r = await operer<Visite | null>("lire_visite", { p_jeton: jeton });
  if (!r.ok) return <QrFerme statut="panne" />;
  return r.valeur ? <Parcours jeton={jeton} visite={r.valeur} /> : <QrFerme statut="inconnue" />;
}
