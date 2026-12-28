/** Recherche de plats tolérante aux accents, à l'ordre des mots et aux petites fautes de frappe. */
export const normaliser = (s: string) =>
  s.toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** Distance d'édition avec transposition : « poluet » est à 1 de « poulet ». */
export function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

const tolerance = (n: number) => (n <= 3 ? 0 : n <= 6 ? 1 : 2);

function scoreMot(mot: string, texte: string[]): number {
  let mieux = 0;
  for (const t of texte) {
    if (t === mot) return 1;
    if (t.startsWith(mot)) mieux = Math.max(mieux, 0.9);
    else if (mot.length > 2 && t.includes(mot)) mieux = Math.max(mieux, 0.6);
    else {
      const max = tolerance(mot.length);
      if (!max) continue;
      // On compare aussi au début du mot : la personne n'a peut-être pas fini d'écrire.
      const ecart = Math.min(distance(mot, t), distance(mot, t.slice(0, mot.length)));
      if (ecart <= max) mieux = Math.max(mieux, 0.55 - ecart * 0.1);
    }
  }
  return mieux;
}

export function chercher<T extends { nom: string; description: string }>(plats: T[], requete: string): T[] {
  const mots = normaliser(requete).split(" ").filter(Boolean);
  if (mots.length === 0) return [];
  return plats
    .map((p) => {
      const nom = normaliser(p.nom).split(" ");
      const desc = normaliser(p.description).split(" ");
      let total = 0;
      for (const m of mots) {
        const s = Math.max(scoreMot(m, nom), scoreMot(m, desc) * 0.4);
        if (s === 0) return { p, s: 0 };
        total += s;
      }
      return { p, s: total / mots.length };
    })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.p.nom.localeCompare(b.p.nom, "fr"))
    .map((x) => x.p);
}
