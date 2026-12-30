/**
 * L'adresse de la base et le service de connexion. Adresse et clé publiable sont publiques par nature : elles n'ouvrent que
 * ce que les règles de `supabase/migrations` autorisent. Sans « server-only », car `proxy.ts` s'en sert aussi.
 */
export const URL_BASE = process.env.SUPABASE_URL ?? "https://qdhqgtbjkabmrhpzliar.supabase.co";
export const CLE_PUBLIABLE = process.env.SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_E2F3zbQkdajOK86ldM6rZw_2wcVBRwe";

/** `acces` : une heure. `suite` : sert à en obtenir un autre, une seule fois. `la` : seul lisible par la page, il ne contient rien. */
export const COOKIES = { acces: "tp_a", suite: "tp_r", la: "tp_la", salle: "tp_salle", avis: "tp_avis" } as const;
export const cookie = (jours: number, lisible = false) => ({ httpOnly: !lisible, secure: process.env.VERCEL === "1", sameSite: "lax" as const, path: "/", maxAge: Math.round(jours * 86_400) });

export type Session = { access_token: string; refresh_token: string; user?: { email?: string; user_metadata?: { nom?: unknown } } };

/** Rend le code d'erreur du service, jamais son message : c'est à l'écran de parler français. `reseau` : pas de réponse. */
export async function authentifier<T = Session>(chemin: string, corps: object, jeton?: string): Promise<{ ok: true; valeur: T } | { ok: false; code: string }> {
  try {
    const r = await fetch(`${URL_BASE}/auth/v1/${chemin}`, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(10_000), body: JSON.stringify(corps),
      headers: { apikey: CLE_PUBLIABLE, "content-type": "application/json", ...(jeton && { authorization: `Bearer ${jeton}` }) },
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok) return { ok: true, valeur: j };
    return { ok: false, code: r.status >= 500 ? "reseau" : r.status === 429 ? "trop" : String(j.error_code ?? r.status) };
  } catch {
    return { ok: false, code: "reseau" };
  }
}

/** Lit seulement la date de fin. La signature est vérifiée par la base à chaque appel : ce n'est pas ici qu'on accorde un droit. */
export function perime(acces: string | undefined, marge = 60) {
  try {
    return JSON.parse(atob(acces!.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).exp < Date.now() / 1000 + marge;
  } catch {
    return true;
  }
}

type Boite = { set: (nom: string, valeur: string, options: ReturnType<typeof cookie>) => unknown };
export function poserSession(boite: Boite, s: Pick<Session, "access_token" | "refresh_token"> | null) {
  const jours = s ? 180 : 0;
  boite.set(COOKIES.acces, s?.access_token ?? "", cookie(jours));
  boite.set(COOKIES.suite, s?.refresh_token ?? "", cookie(jours));
  boite.set(COOKIES.la, s ? "1" : "", cookie(jours, true));
}
