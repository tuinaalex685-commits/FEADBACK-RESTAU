import { notFound } from "next/navigation";
import { Fiche } from "@/features/administration/Fiche";
import { lireAdmin } from "@/features/administration/lire";
import type { Fiche as F } from "@/features/administration/type";

export default async function Page({ params }: PageProps<"/administration/restaurants/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const r = await lireAdmin<F | null>("admin_restaurant", { p_id: id });
  return r ? <Fiche r={r} aujourdhui={new Date().toISOString().slice(0, 10)} /> : notFound();
}
