import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Cadre } from "@/features/administration/Cadre";
import { exigerAdmin } from "@/features/administration/lire";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };
export default async function Layout({ children }: { children: ReactNode }) {
  return <Cadre attentes={await exigerAdmin()}>{children}</Cadre>;
}
