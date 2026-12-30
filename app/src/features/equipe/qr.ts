/** Les QR créés sur ce téléphone. La base n'en garde que l'empreinte : ailleurs, il faut en refaire un. */
const CLE = "tp:qr", GARDE = 6 * 3_600_000;
type Coffre = Record<string, { jeton: string; le: number }>;
const lire = (): Coffre => { try { return JSON.parse(localStorage.getItem(CLE) ?? "{}"); } catch { return {}; } };
export const jetonDe = (id: string): string | null => lire()[id]?.jeton ?? null;
export function garderJeton(id: string, jeton: string) {
  const vifs = Object.entries(lire()).filter(([, x]) => Date.now() - x.le < GARDE);
  // Mémoire pleine ou refusée : le QR reste affiché, il ne pourra juste pas être rouvert ici.
  try { localStorage.setItem(CLE, JSON.stringify({ ...Object.fromEntries(vifs), [id]: { jeton, le: Date.now() } })); } catch { /* voir ci-dessus */ }
}
