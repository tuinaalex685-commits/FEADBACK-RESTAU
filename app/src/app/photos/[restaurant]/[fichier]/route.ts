import { URL_BASE } from "@/donnees/connexion";

/** Les photos déposées par les restaurants, à notre adresse. Un nom ne sert qu'une fois : la copie peut être gardée un an. */
export async function GET(_: Request, { params }: RouteContext<"/photos/[restaurant]/[fichier]">) {
  const { restaurant, fichier } = await params;
  if (!/^[0-9a-f-]{36}$/.test(restaurant) || !/^[0-9a-f-]{36}\.jpg$/.test(fichier)) return new Response(null, { status: 404 });
  const r = await fetch(`${URL_BASE}/storage/v1/object/public/photos/${restaurant}/${fichier}`, { cache: "no-store", signal: AbortSignal.timeout(10_000) }).catch(() => null);
  if (!r?.ok) return new Response(null, { status: r && r.status < 500 ? 404 : 502, headers: { "cache-control": "no-store" } });
  // Le type est imposé : jamais celui que le fichier annonce.
  return new Response(r.body, { headers: { "content-type": "image/jpeg", "x-content-type-options": "nosniff", "cache-control": "public, max-age=31536000, s-maxage=31536000, immutable" } });
}
