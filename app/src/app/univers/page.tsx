import type { Metadata } from "next";
import { Univers } from "@/features/univers/Univers";

export const metadata: Metadata = {
  title: "L’univers",
  description: "Le plat, l’avis, la récompense et le passage vers Story Time.",
  robots: { index: false, follow: false },
};

export default function PageUnivers() {
  return <Univers />;
}
