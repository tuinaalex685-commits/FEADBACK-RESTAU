/** Un élément par restaurant d'abord, puis les suivants : aucun restaurant ne remplit l'accueil à lui seul. */
export function unParRestaurant<T extends { restaurant: { slug: string } }>(liste: T[], places: number): T[] {
  const vus = new Set<string>();
  const premiers = liste.filter((x) => !vus.has(x.restaurant.slug) && vus.add(x.restaurant.slug));
  return [...premiers, ...liste.filter((x) => !premiers.includes(x))].slice(0, places);
}
