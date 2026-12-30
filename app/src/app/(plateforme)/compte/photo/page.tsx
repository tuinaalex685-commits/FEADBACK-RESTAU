import type { Metadata } from "next";
import { PublierPhoto } from "@/features/compte/PublierPhoto";

export const metadata: Metadata = { title: "Publier une photo", robots: { index: false } };
export default function Page() {
  return <PublierPhoto />;
}
