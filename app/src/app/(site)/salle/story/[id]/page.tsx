import type { Metadata } from "next";
import { StoryDetail } from "@/features/site/StoryDetail";

export const metadata: Metadata = { title: "Story Time" };
export default async function Page({ params }: PageProps<"/salle/story/[id]">) {
  return <StoryDetail key={(await params).id} id={(await params).id} />;
}
