import type { Metadata } from "next";
import { monJeton, operer } from "@/donnees/ecrire";
import { Compte } from "@/features/compte/Compte";
import { Connexion } from "@/features/compte/Connexion";
import type { MonCompte } from "@/features/compte/type";

export const metadata: Metadata = { title: "Mon compte", robots: { index: false } };
export default async function Page() {
  if (!(await monJeton())) return <Connexion />;
  const r = await operer<MonCompte | null>("mon_compte", {});
  if (!r.ok) throw new Error("Compte illisible");
  return r.valeur ? <Compte moi={r.valeur} /> : <Connexion />;
}
