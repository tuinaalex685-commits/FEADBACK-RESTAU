import type { Metadata } from "next";
import { Profil } from "@/features/compte/Profil";

export const metadata: Metadata = { title: "Profil", robots: { index: false } };
export default async function Page({ params }: PageProps<"/membre/[id]">) {
  return <Profil id={(await params).id} />;
}
