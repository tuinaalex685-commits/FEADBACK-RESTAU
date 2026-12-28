import type { Metadata } from "next";
import { Equipe } from "@/features/equipe/Equipe";

export const metadata: Metadata = { title: "Service", robots: { index: false, follow: false } };
export default function Page() {
  return <Equipe />;
}
