import { Argent } from "@/features/administration/Argent";
import { lireAdmin } from "@/features/administration/lire";
import type { Argent as A } from "@/features/administration/type";

export default async function Page() {
  return <Argent a={await lireAdmin<A>("admin_argent")} aujourdhui={new Date().toISOString().slice(0, 10)} />;
}
