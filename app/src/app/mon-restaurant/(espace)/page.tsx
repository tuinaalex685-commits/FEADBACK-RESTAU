import { Accueil } from "@/features/espace/Accueil";
import { exigerEspace, lireMien } from "@/features/espace/lire";
import type { Tableau } from "@/features/espace/type";

export default async function Page() {
  const [e, t] = await Promise.all([exigerEspace(), lireMien<Tableau>("mon_tableau")]);
  return <Accueil e={e} t={t} />;
}
