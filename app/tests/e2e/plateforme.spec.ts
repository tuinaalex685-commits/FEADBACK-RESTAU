import { expect, test } from "@playwright/test";
import { saine, surveiller } from "./outils";

for (const chemin of ["/restaurants", "/r/le-verger-de-koulouba", "/r/la-terrasse-de-gounghin", "/r/la-braise-de-koko"]) {
  test(`${chemin} : sans erreur, sans débordement, accessible`, async ({ page }) => {
    const erreurs = surveiller(page);
    expect((await page.goto(chemin))?.status()).toBe(200);
    await expect(page.locator("h1")).toBeVisible();
    await saine(page);
    expect(erreurs).toEqual([]);
    expect(await page.locator("body").innerText()).not.toMatch(/\b(démo|démonstration|fictif|fictive|exemple|prototype|supabase)\b/i);
  });
}

test("trouver un restaurant par sa ville, puis lire son menu et ses prix", async ({ page }) => {
  await page.goto("/restaurants");
  const liste = page.getByRole("main").getByRole("listitem");
  await expect(liste).toHaveCount(3);
  await page.getByRole("searchbox").fill("bobo");
  await expect(liste).toHaveCount(1);
  await liste.getByRole("link").click();
  await expect(page).toHaveURL(/\/r\/la-braise-de-koko$/);
  await expect(page.getByRole("heading", { level: 1, name: "La Braise de Koko" })).toBeVisible();
  const poisson = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Poisson braisé entier" }) });
  await expect(poisson).toContainText(/7\s000\sFCFA/);
});

test("chaque restaurant garde ses repas et ses avis ; un plat absent n'a pas de prix", async ({ page }) => {
  await page.goto("/r/la-terrasse-de-gounghin");
  await expect(page.getByText("Poulet bicyclette braisé")).toHaveCount(0);
  await expect(page.getByText("Poisson braisé entier")).toHaveCount(0);
  await expect(page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Rognons sautés aux carottes" }) })).toContainText("Pas aujourd’hui");
  await expect(page.getByText("La Terrasse de Gounghin répond").first()).toBeVisible();
});

test("une adresse inconnue répond 404", async ({ page }) => {
  expect((await page.goto("/r/nexiste-pas"))?.status()).toBe(404);
});
