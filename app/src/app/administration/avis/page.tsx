import { lireAdmin } from "@/features/administration/lire";
import { Signalements } from "@/features/administration/Signalements";
import type { Signalement } from "@/features/administration/type";

export default async function Page() {
  return <Signalements liste={await lireAdmin<Signalement[]>("admin_signalements")} />;
}
