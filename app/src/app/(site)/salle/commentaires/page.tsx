import type { Metadata } from "next";
import { Commentaires } from "@/features/site/Commentaires";

export const metadata: Metadata = { title: "Commentaires" };
export default function Page() {
  return <Commentaires />;
}
