/** Décide si l'appareil peut recevoir une scène WebGL. Sinon la page garde sa version simple, complète. */
export function peutAnimer3D(): boolean {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  if (n.connection?.saveData || /2g/.test(n.connection?.effectiveType ?? "")) return false;
  if (n.deviceMemory !== undefined && n.deviceMemory < 3) return false;
  if (n.hardwareConcurrency && n.hardwareConcurrency < 4) return false;
  try {
    return !!document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  } catch {
    return false;
  }
}

/** Même image optimisée que next/image : le navigateur ne la télécharge pas deux fois en deux formats. */
export const srcTexture = (src: string, largeur: 640 | 828 | 1200) => (src.startsWith("data:") ? src : `/_next/image?url=${encodeURIComponent(src)}&w=${largeur}&q=70`);

export function chargerImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, ko) => {
    const i = new Image();
    i.decoding = "async";
    i.onload = () => ok(i);
    i.onerror = () => ko(new Error("image"));
    i.src = src;
  });
}

/** Attend que le navigateur soit disponible : le contenu d'abord, l'effet ensuite. */
export function quandLibre(f: () => void) {
  if ("requestIdleCallback" in window) {
    const id = requestIdleCallback(f, { timeout: 1500 });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(f, 300);
  return () => clearTimeout(id);
}
