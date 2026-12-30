import { expect, test } from "@playwright/test";
import { surveiller } from "./outils";

const PROFIL = "/r/le-verger-de-koulouba";

test("les pages sans recherche sont gardées prêtes, les autres sont calculées", async ({ request }) => {
  for (const chemin of ["/", "/repas", "/restaurants", "/commentaires", "/story", PROFIL, `${PROFIL}/avis`, "/restaurants/ouagadougou"]) {
    await request.get(chemin);
    const r = await request.get(chemin);
    expect(r.status(), chemin).toBe(200);
    expect(r.headers()["x-nextjs-cache"], chemin).toMatch(/HIT|STALE/);
  }
  // Une ancienne adresse partagée mène à la nouvelle, sans rien perdre.
  const cherche = await request.get("/repas?q=poulet&tri=prix");
  expect(cherche.url()).toMatch(/\/repas\/recherche\?q=poulet&tri=prix$/);
  expect(cherche.status()).toBe(200);
  expect(cherche.headers()["x-nextjs-cache"]).toBeUndefined();
});

test("une page gardée depuis longtemps montre l'heure du téléphone, pas la sienne", async ({ page }) => {
  const erreurs = surveiller(page);
  await page.goto(`${PROFIL}/avis`);
  const age = page.getByRole("article").first().locator("time");
  await expect(age).not.toHaveText(/^le /);
  await page.clock.setFixedTime(Date.now() + 60 * 24 * 3_600_000);
  await page.reload();
  await expect(age).toHaveText(/^le \d/);
  expect(erreurs).toEqual([]);
});

test("un bouton touché avant que la page soit prête répond quand même, une seule fois", async ({ page }) => {
  const erreurs = surveiller(page);
  // Une connexion lente : le code de la page arrive après le toucher.
  let ouvrir = () => {};
  const porte = new Promise<void>((r) => { ouvrir = r; });
  await page.route("**/_next/static/**/*.js*", async (r) => { await porte; await r.continue(); });
  await page.goto("/commentaires", { waitUntil: "commit" });
  const coeur = page.getByRole("button", { name: /^J’aime/ }).first();
  await coeur.click();
  await expect(coeur).toHaveAttribute("aria-pressed", "false");
  ouvrir();
  await expect(coeur).toHaveAttribute("aria-pressed", "true");
  // La page vivante, un toucher compte pour un.
  await coeur.click();
  await expect(coeur).toHaveAttribute("aria-pressed", "false");
  expect(erreurs).toEqual([]);
});
