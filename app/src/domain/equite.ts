/**
 * TablePulse ne classe pas les restaurants (D-01) : quand la place manque, chacun passe à tour de rôle.
 * Le point de départ avance d'un rang par jour.
 */
export function tourDeRole<T>(liste: T[], jour: string, places: number): T[] {
  if (!liste.length) return [];
  const debut = Math.floor(Date.parse(jour) / 86_400_000) % liste.length;
  return [...liste.slice(debut), ...liste.slice(0, debut)].slice(0, places);
}

/** Un élément par restaurant d'abord, puis les suivants : aucun restaurant ne remplit l'accueil à lui seul. */
export function unParRestaurant<T extends { restaurant: { slug: string } }>(liste: T[], places: number): T[] {
  const vus = new Set<string>();
  const premiers = liste.filter((x) => !vus.has(x.restaurant.slug) && vus.add(x.restaurant.slug));
  return [...premiers, ...liste.filter((x) => !premiers.includes(x))].slice(0, places);
}
