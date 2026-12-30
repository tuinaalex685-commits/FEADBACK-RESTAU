import type { Metadata } from "next";
import { Compte } from "@/features/compte/Compte";

export const metadata: Metadata = { title: "Mon compte", robots: { index: false } };
export default function Page() {
  return <Compte />;
}
