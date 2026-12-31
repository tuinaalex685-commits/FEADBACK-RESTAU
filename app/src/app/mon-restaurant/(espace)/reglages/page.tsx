import { lireMien } from "@/features/espace/lire";
import { Reglages } from "@/features/espace/Reglages";
import type { FicheGeree } from "@/features/espace/type";

export default async function Page() {
  return <Reglages f={await lireMien<FicheGeree>("ma_fiche")} />;
}
