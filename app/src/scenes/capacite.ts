export type Niveau = "haut" | "leger" | "aucun";

/** Choisit la version des scènes selon l'appareil. « aucun » : l'image fixe suffit, la page reste complète. */
export function niveau3D(): Niveau {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return "aucun";
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  if (n.connection?.saveData || /2g/.test(n.connection?.effectiveType ?? "")) return "aucun";
  if (n.deviceMemory !== undefined && n.deviceMemory < 2) return "aucun";
  try {
    if (!document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true })) return "aucun";
  } catch {
    return "aucun";
  }
  const petit = Math.min(screen.width, screen.height) < 700;
  return petit || (n.deviceMemory ?? 8) < 4 || (n.hardwareConcurrency ?? 8) < 4 ? "leger" : "haut";
}
