import { Accueil } from "@/features/administration/Accueil";
import { exigerAdmin, lireAdmin, un } from "@/features/administration/lire";
import type { Tableau } from "@/features/administration/type";
import { absolu } from "@/site";

export default async function Page({ searchParams }: PageProps<"/administration">) {
  const p = await searchParams, ville = un(p.ville);
  const [attentes, t] = await Promise.all([exigerAdmin(), lireAdmin<Tableau>("admin_tableau", { p_jours: Number(un(p.jours, 3)) === 7 ? 7 : Number(un(p.jours, 3)) === 90 ? 90 : 30, p_ville: ville || null })]);
  return <Accueil t={t} attentes={attentes} ville={ville} lien={absolu("/mon-restaurant")} />;
}
