import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { monJeton, operer } from "@/donnees/ecrire";
import { Compte } from "@/features/compte/Compte";
import { Connexion } from "@/features/compte/Connexion";
import type { MonCompte } from "@/features/compte/type";

export const metadata: Metadata = { title: "Mon compte", robots: { index: false } };
export default async function Page({ searchParams }: PageProps<"/compte">) {
  const versAccueil = (await searchParams).entree === "client";
  if (!(await monJeton())) return <Connexion versAccueil={versAccueil} />;
  const r = await operer<MonCompte | null>("mon_compte", {});
  if (!r.ok) throw new Error("Compte illisible");
  if (r.valeur) return <Compte moi={r.valeur} />;
  const espace = await operer<object | null>("mon_espace", {});
  if (espace.ok && espace.valeur) redirect("/mon-restaurant");
  return <Connexion versAccueil={versAccueil} />;
}
