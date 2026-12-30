import type { Metadata } from "next";
import { Story } from "@/features/site/Story";

export const metadata: Metadata = { title: "Story Time" };
export default function Page() {
  return <Story />;
}
