import { lireAdmin, un } from "@/features/administration/lire";
import { PAR_PAGE, Restaurants } from "@/features/administration/Restaurants";
import { ETATS, type Liste } from "@/features/administration/type";

export default async function Page({ searchParams }: PageProps<"/administration/restaurants">) {
  const p = await searchParams, e = un(p.etat), n = Math.trunc(Number(un(p.n, 4))) || PAR_PAGE;
  const choix = { q: un(p.q).trim(), etat: Object.hasOwn(ETATS, e) ? e : "", ville: un(p.ville), n };
  const l = await lireAdmin<Liste>("admin_restaurants", { p_texte: choix.q, p_statut: choix.etat || null, p_ville: choix.ville || null, p_limite: n });
  return <Restaurants l={l} choix={choix} />;
}
