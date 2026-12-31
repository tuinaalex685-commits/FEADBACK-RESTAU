import { Menu } from "@/features/espace/Menu";
import { exigerEspace, lireMien } from "@/features/espace/lire";
import type { CategorieGeree } from "@/features/espace/type";

export default async function Page() {
  const [e, menu] = await Promise.all([exigerEspace(), lireMien<CategorieGeree[]>("mon_menu")]);
  return <Menu slug={e.slug} menu={menu} />;
}
