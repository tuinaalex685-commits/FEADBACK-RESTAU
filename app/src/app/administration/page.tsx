import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { monJeton, operer } from "@/donnees/ecrire";
import { AValiderListe } from "@/features/espace/AValider";
import type { AValider } from "@/features/espace/type";
import { absolu } from "@/site";

export const metadata: Metadata = { title: "Restaurants" };
/** La base réserve cette liste à TablePulse. Pour toute autre personne, la page n'existe pas. */
export default async function Page() {
  if (!(await monJeton())) redirect("/compte");
  const r = await operer<AValider[]>("restaurants_a_valider", {});
  if (!r.ok) notFound();
  return <AValiderListe restaurants={r.valeur} lien={absolu("/mon-restaurant")} />;
}
