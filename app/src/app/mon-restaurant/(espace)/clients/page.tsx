import { Clients } from "@/features/espace/Clients";
import { lireMien } from "@/features/espace/lire";
import type { Cadeaux, ClientFidele } from "@/features/espace/type";

export default async function Page({ searchParams }: PageProps<"/mon-restaurant/clients">) {
  const p = await searchParams, q = typeof p.q === "string" ? p.q.slice(0, 60) : "", n = Math.min(300, Math.max(50, Number(p.n) || 50));
  const [clients, cadeaux] = await Promise.all([lireMien<ClientFidele[]>("mes_clients", { p_texte: q, p_limite: n + 1 }), lireMien<Cadeaux>("mes_cadeaux")]);
  return <Clients clients={clients.slice(0, n)} cadeaux={cadeaux.proposes.filter((c) => c.actif)} q={q} suite={clients.length > n && n < 300 ? n + 50 : null} />;
}
