type Recherche = Record<string, string | string[] | undefined>;

/** Lit « n » dans l'adresse sans lui faire confiance : jamais moins d'une page, jamais plus que `max`. */
export const lireNombre = (q: Recherche, pas: number, max: number) => Math.min(max, Math.max(pas, Math.trunc(Number(q.n)) || pas));
/** Un texte de l'adresse, borné. */
export const lireTexte = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim().slice(0, 60) : "");
export function adresse(base: string, params: Record<string, string | number | undefined>) {
  const q = new URLSearchParams(Object.entries(params).flatMap(([c, v]) => (v ? [[c, String(v)]] : []))).toString();
  return q ? `${base}?${q}` : base;
}

const PAS = 12, MAX = 120;
/** Les fils Commentaires et Story Time : douze de plus à chaque fois, `suite` est l'adresse de la page plus longue. */
export function lireFil(q: Recherche, base: string, restaurant?: { slug: string }) {
  const n = lireNombre(q, PAS, MAX);
  return { n, suite: n < MAX ? adresse(base, { restaurant: restaurant?.slug, n: n + PAS }) : null };
}
