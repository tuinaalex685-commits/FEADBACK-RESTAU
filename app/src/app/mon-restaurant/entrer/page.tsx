import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { monJeton } from "@/donnees/ecrire";
import { Entree } from "@/features/espace/Entree";
import { monEspace } from "@/features/espace/lire";

export const metadata: Metadata = { title: "Espace restaurant" };
export default async function Page() {
  const connecte = !!(await monJeton());
  if (connecte && (await monEspace())) redirect("/mon-restaurant");
  return <Entree connecte={connecte} />;
}
