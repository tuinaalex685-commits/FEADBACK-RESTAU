/** Découpe une liste en paquets : une adresse trop longue serait refusée par l'API. */
export function enLots<T>(liste: readonly T[], taille: number): T[][] {
  return Array.from({ length: Math.ceil(liste.length / taille) }, (_, i) => liste.slice(i * taille, (i + 1) * taille));
}

/**
 * Lit page après page jusqu'à la dernière : aucune ligne ne disparaît parce qu'un autre restaurant en a beaucoup.
 * `max` borne le travail d'une seule visite.
 */
export async function parPages<T>(page: (debut: number, taille: number) => Promise<T[]>, taille = 1000, max = 20): Promise<T[]> {
  const tout: T[] = [];
  for (let i = 0; i < max; i++) {
    const lignes = await page(i * taille, taille);
    tout.push(...lignes);
    if (lignes.length < taille) break;
  }
  return tout;
}
