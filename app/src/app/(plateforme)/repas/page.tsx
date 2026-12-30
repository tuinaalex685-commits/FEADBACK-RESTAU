import type { Metadata } from "next";
import { listerRepas } from "@/donnees/lire";
import { FilRepas } from "@/features/plateforme/FilRepas";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Repas" };

export default async function Page() {
  return <FilRepas repas={await listerRepas()} />;
}
