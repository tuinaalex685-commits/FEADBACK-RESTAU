import type { Metadata } from "next";
import { FichePlat } from "@/features/site/FichePlat";
import { installation } from "@/installation";

export const generateStaticParams = () => installation.plats.map((p) => ({ slug: p.slug }));
export async function generateMetadata({ params }: PageProps<"/salle/repas/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = installation.plats.find((x) => x.slug === slug);
  return p ? { title: p.nom, description: p.description } : { title: "Repas" };
}
export default async function Page({ params }: PageProps<"/salle/repas/[slug]">) {
  return <FichePlat slug={(await params).slug} />;
}
