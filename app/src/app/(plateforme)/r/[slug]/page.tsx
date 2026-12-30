import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lireProfil } from "@/donnees/lire";
import { ProfilRestaurant } from "@/features/plateforme/ProfilRestaurant";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/r/[slug]">): Promise<Metadata> {
  const r = await lireProfil((await params).slug);
  return r ? { title: { absolute: `${r.nom}, ${r.ville} : menu et prix` }, description: `${r.accroche} Menu, prix et avis vérifiés.` } : { title: { absolute: "Restaurant introuvable, TablePulse" } };
}

export default async function Page({ params }: PageProps<"/r/[slug]">) {
  const r = await lireProfil((await params).slug);
  if (!r) notFound();
  return <ProfilRestaurant r={r} maintenant={new Date().toISOString()} />;
}
