import { platsDemo } from "@/data/demo/plats";

/** Photo libre de droits et son crédit : les licences CC BY imposent de garder l'auteur visible. */
export function photoDemo(slug: string) {
  const p = platsDemo.find((x) => x.slug === slug);
  if (!p) throw new Error(`Photo de démo introuvable : ${slug}`);
  return { photo: p.photo, credit: p.credit };
}
export const PHOTOS_DEMO = platsDemo.map((p) => p.photo);
export const CREDITS_DEMO = platsDemo.map((p) => ({ photo: p.photo, nom: p.nom, ...p.credit }));
