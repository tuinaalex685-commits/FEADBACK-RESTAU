import type { Metadata } from "next";
import { Parcours } from "@/features/visite/Parcours";

export const metadata: Metadata = { title: "Votre repas", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default async function Page({ params }: PageProps<"/x/[jeton]">) {
  return <Parcours jeton={(await params).jeton} />;
}
