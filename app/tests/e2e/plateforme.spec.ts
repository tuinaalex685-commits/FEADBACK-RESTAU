import { expect, test } from "@playwright/test";
import { saine, surveiller } from "./outils";

for (const chemin of ["/", "/commentaires", "/story", "/repas", "/restaurants", "/avis", "/regles", "/confidentialite", "/credits", "/r/le-verger-de-koulouba", "/r/la-terrasse-de-gounghin", "/r/la-braise-de-koko"]) {
  test(`${chemin} : sans erreur, sans débordement, accessible`, async ({ page }) => {
    const erreurs = surveiller(page);
    expect((await page.goto(chemin))?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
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

test("l'accueil présente tous les restaurants, un avis chacun", async ({ page }) => {
  await page.goto("/");
  for (const nom of ["La Braise de Koko", "La Terrasse de Gounghin", "Le Verger de Koulouba"]) {
    await expect(page.getByRole("region", { name: "On va où ?" }).getByRole("link", { name: nom })).toBeVisible();
    await expect(page.getByRole("region", { name: "Ça parle à table" }).getByRole("link", { name: nom })).toBeVisible();
  }
});

test("chercher un repas malgré une faute, puis arriver sur ce repas chez le restaurant", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Chercher un repas" }).click();
  const champ = page.getByRole("searchbox");
  await expect(champ).toBeFocused();
  await champ.fill("brochète");
  const repas = page.getByRole("main").getByRole("link", { name: /brochettes/i });
  await expect(repas.first()).toContainText("La Braise de Koko");
  await repas.first().click();
  await expect(page).toHaveURL(/\/r\/la-braise-de-koko#plat-/);
  await expect(page.locator("li[data-vise]")).toBeInViewport();
  await page.goto("/repas");
  await page.getByRole("searchbox").fill("pizza quatre fromages");
  await expect(page.getByText(/Rien au menu/)).toBeVisible();
});

test("les commentaires se lisent par restaurant, et la suite s'ouvre", async ({ page }) => {
  await page.goto("/commentaires");
  const avis = page.getByRole("main").getByRole("article");
  await expect(avis).toHaveCount(12);
  await page.getByRole("link", { name: "Lire la suite" }).click();
  await expect(avis).toHaveCount(24);
  await page.getByLabel("Choisir un restaurant").selectOption({ label: "La Terrasse de Gounghin" });
  await expect(page).toHaveURL(/restaurant=la-terrasse-de-gounghin/);
  await expect(avis).toHaveCount(8);
  await expect(avis.getByRole("link", { name: "La Braise de Koko" })).toHaveCount(0);
  await page.goto("/commentaires?restaurant=%27%3Bdrop&n=-5");
  await expect(avis).toHaveCount(12);
});
