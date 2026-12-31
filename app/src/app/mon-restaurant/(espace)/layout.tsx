import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Cadre } from "@/features/espace/Cadre";
import { exigerEspace } from "@/features/espace/lire";

export const metadata: Metadata = { title: "Mon restaurant" };
export default async function Layout({ children }: { children: ReactNode }) {
  return <Cadre e={await exigerEspace()}>{children}</Cadre>;
}
