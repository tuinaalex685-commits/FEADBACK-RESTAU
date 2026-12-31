import { MesCadeaux } from "@/features/espace/Cadeaux";
import { exigerEspace, lireMien } from "@/features/espace/lire";
import type { Cadeaux } from "@/features/espace/type";

export default async function Page() {
  const [e, c] = await Promise.all([exigerEspace(), lireMien<Cadeaux>("mes_cadeaux")]);
  return <MesCadeaux slug={e.slug} c={c} />;
}
