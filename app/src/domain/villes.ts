/** « Bobo-Dioulasso » devient « bobo-dioulasso » : l'adresse de la page d'une ville. */
export const slugVille = (ville: string) =>
  ville.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Les villes présentes, par ordre alphabétique, avec leurs restaurants. */
export function parVille<T extends { ville: string }>(restaurants: T[]) {
  const villes = new Map<string, { slug: string; nom: string; restaurants: T[] }>();
  for (const r of restaurants) {
    const slug = slugVille(r.ville);
    if (!slug) continue;
    const v = villes.get(slug) ?? { slug, nom: r.ville, restaurants: [] };
    v.restaurants.push(r);
    villes.set(slug, v);
  }
  return [...villes.values()].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
}
