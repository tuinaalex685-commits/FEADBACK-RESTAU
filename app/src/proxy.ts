import { NextResponse, type NextRequest } from "next/server";
import { authentifier, COOKIES, perime, poserSession } from "@/donnees/connexion";

/** Renouvelle la connexion avant les seules pages qui s'en servent : partout ailleurs, la page déjà prête part sans attendre. */
export async function proxy(req: NextRequest) {
  const suite = req.cookies.get(COOKIES.suite)?.value;
  if (!suite || !perime(req.cookies.get(COOKIES.acces)?.value)) return NextResponse.next();
  const r = await authentifier("token?grant_type=refresh_token", { refresh_token: suite });
  // Une panne ne déconnecte personne : on réessaiera à la page suivante.
  if (!r.ok && (r.code === "reseau" || r.code === "trop")) return NextResponse.next();
  const session = r.ok ? r.valeur : null;
  if (session) {
    req.cookies.set(COOKIES.acces, session.access_token);
    req.cookies.set(COOKIES.suite, session.refresh_token);
  } else req.cookies.delete([COOKIES.acces, COOKIES.suite]);
  const reponse = NextResponse.next({ request: { headers: req.headers } });
  poserSession(reponse.cookies, session);
  return reponse;
}

export const config = { matcher: ["/compte", "/equipe", "/x/:jeton", "/mon-restaurant/:p*", "/administration/:p*"] };
