import "server-only";
import { authentifier, type Session } from "./connexion";
import { refus, type Resultat, texte } from "./ecrire";

/** Un compte qui n'existe pas et un mauvais mot de passe donnent la même réponse : on n'apprend à personne qui est inscrit. */
const MESSAGES: Record<string, string> = {
  invalid_credentials: "Adresse ou mot de passe incorrect.",
  email_not_confirmed: "Ouvrez l’e-mail de confirmation que nous vous avons envoyé, puis connectez-vous.",
  user_already_exists: "Impossible de créer ce compte. Si vous en avez déjà un, connectez-vous.",
  email_exists: "Impossible de créer ce compte. Si vous en avez déjà un, connectez-vous.",
  email_address_invalid: "Vérifiez votre adresse e-mail.",
  validation_failed: "Vérifiez votre adresse e-mail.",
  weak_password: "Choisissez un mot de passe plus difficile à deviner.",
  trop: "Beaucoup d’essais en peu de temps. Attendez quelques minutes.",
};
const erreur = (code: string) => refus(MESSAGES[code] ?? "La connexion n’a pas marché. Réessayez dans un instant.");


/** Crée ou retrouve la connexion d'une personne. `donnees` : ce qu'on garde avec elle à la création. */
export async function identifier(s: { nouveau: boolean; email: string; motDePasse: string }, donnees?: { nom: string }): Promise<Resultat<Session>> {
  const email = texte(s.email, 254).toLowerCase(), password = typeof s.motDePasse === "string" ? s.motDePasse : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return refus("Vérifiez votre adresse e-mail.");
  if (s.nouveau && password.length < 8) return refus("Il faut au moins 8 caractères dans le mot de passe.");
  if (!password || password.length > 72) return erreur("invalid_credentials");
  const r = await authentifier(s.nouveau ? "signup" : "token?grant_type=password", { email, password, ...(s.nouveau && donnees && { data: donnees }) });
  if (!r.ok) return erreur(r.code);
  return r.valeur.access_token ? r : erreur("email_not_confirmed");
}
