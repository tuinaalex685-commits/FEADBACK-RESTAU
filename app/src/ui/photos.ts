/**
 * Prépare une photo choisie par la personne : 1 280 px au plus, JPEG.
 * La redessiner efface aussi les informations cachées du fichier (lieu, appareil).
 */
export async function preparerPhoto(fichier: File, max = 1280): Promise<string | null> {
  if (!fichier.type.startsWith("image/") || fichier.size > 25_000_000) return null;
  try {
    const image = await createImageBitmap(fichier);
    const r = Math.min(1, max / Math.max(image.width, image.height));
    const toile = document.createElement("canvas");
    toile.width = Math.round(image.width * r);
    toile.height = Math.round(image.height * r);
    toile.getContext("2d")!.drawImage(image, 0, 0, toile.width, toile.height);
    image.close();
    return toile.toDataURL("image/jpeg", 0.76);
  } catch {
    return null;
  }
}
