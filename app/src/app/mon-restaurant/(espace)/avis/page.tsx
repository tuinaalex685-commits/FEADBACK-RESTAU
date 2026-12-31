import { AvisRecus } from "@/features/espace/Avis";
import { exigerEspace, lireMien } from "@/features/espace/lire";
import type { AvisRecu } from "@/features/espace/type";

export default async function Page({ searchParams }: PageProps<"/mon-restaurant/avis">) {
  const q = await searchParams, aRepondre = q.a === "repondre", n = Math.min(300, Math.max(30, Number(q.n) || 30));
  const [e, avis] = await Promise.all([exigerEspace(), lireMien<AvisRecu[]>("mes_avis", { p_a_repondre: aRepondre, p_limite: n + 1 })]);
  return <AvisRecus e={e} avis={avis.slice(0, n)} aRepondre={aRepondre} suite={avis.length > n && n < 300 ? n + 30 : null} />;
}
