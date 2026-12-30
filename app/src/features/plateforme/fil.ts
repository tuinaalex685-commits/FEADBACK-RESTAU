import type { RestaurantListe } from "@/donnees/lire";

type Recherche = Record<string, string | string[] | undefined>;
const PAS = 12, MAX = 120;

/** Lit « ?restaurant=…&n=… » sans faire confiance à l'adresse : un nom inconnu montre tous les restaurants. */
export function lireFil(q: Recherche, restaurants: RestaurantListe[], base: string) {
  const restaurant = restaurants.find((r) => r.slug === q.restaurant);
  const n = Math.min(MAX, Math.max(PAS, Math.trunc(Number(q.n)) || PAS));
  const suite = new URLSearchParams({ ...(restaurant && { restaurant: restaurant.slug }), n: String(n + PAS) });
  return { restaurant, n, suite: n < MAX ? `${base}?${suite}` : null };
}
