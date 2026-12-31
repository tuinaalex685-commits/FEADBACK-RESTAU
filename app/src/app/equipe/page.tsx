import type { Metadata } from "next";
import { cookies } from "next/headers";
import { COOKIES } from "@/donnees/connexion";
import { operer } from "@/donnees/ecrire";
import { Equipe } from "@/features/equipe/Equipe";
import type { Salle } from "@/features/equipe/type";

export const metadata: Metadata = { title: "Service", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default async function Page() {
  const cle = (await cookies()).get(COOKIES.salle)?.value;
  const r = await operer<Salle>("lire_service", { p_cle: cle ?? null });
  return <Equipe salle={r.ok ? r.valeur : null} refuse={!r.ok && cle ? r.erreur : null} parLien={!!cle} />;
}
