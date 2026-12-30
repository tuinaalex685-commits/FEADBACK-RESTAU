import type { Metadata } from "next";
import { Infos } from "@/features/site/Infos";

export const metadata: Metadata = { title: "Infos et horaires" };
export default function Page() {
  return <Infos />;
}
