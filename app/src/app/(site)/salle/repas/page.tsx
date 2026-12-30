import type { Metadata } from "next";
import { Repas } from "@/features/site/Repas";

export const metadata: Metadata = { title: "Repas" };
export default function Page() {
  return <Repas />;
}
