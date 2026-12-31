import { expect, test } from "@playwright/test";

const titre = "Bienvenue à table";
const vue = (page: import("@playwright/test").Page, nom: string) => process.env.VUES ? page.screenshot({ path: `${process.env.VUES}/${test.info().project.name}-${nom}.png` }) : null;

test("le visiteur choisit une fois et entre directement sur le site", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: titre })).toBeVisible();
  // Le site attend derrière : ni lu, ni atteignable tant que le choix n'est pas fait.
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(0);
  await page.waitForTimeout(1200);
  await vue(page, "bienvenue");
  await page.getByRole("button", { name: /Je suis visiteur/ }).click();
  await expect(page.getByRole("heading", { name: titre })).toBeHidden();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("contentinfo").getByText(/espace|équipe/i)).toHaveCount(0);
  await vue(page, "accueil");
  await page.reload();
  await expect(page.getByRole("heading", { name: titre })).toBeHidden();
});

test("le client crée son compte, entre sur le site, et n'est plus interrogé", async ({ page, context }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /J’ai déjà mangé/ }).click();
  await expect(page).toHaveURL(/\/compte\?entree=client/);
  await expect(page.getByRole("heading", { name: "Bon retour à table" })).toBeVisible();
  await vue(page, "client");
  await page.goBack();
  await expect(page.getByRole("heading", { name: titre })).toBeVisible();
  await page.getByRole("link", { name: /J’ai déjà mangé/ }).click();
  await page.getByRole("button", { name: "Créer un compte" }).click();
  await page.getByLabel("Nom affiché").fill("Mariam");
  await page.getByLabel("Adresse e-mail").fill(`client-${Date.now()}@tablepulse.test`);
  await page.getByLabel("Mot de passe", { exact: true }).fill("motdepasse");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: titre })).toBeHidden();
  const autre = await context.newPage();
  await autre.goto("/");
  await expect(autre.getByRole("heading", { level: 1 })).toBeVisible();
});

test("un lien partagé ouvre sa page sans passer par le choix", async ({ page }) => {
  await page.goto("/restaurants");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: titre })).toHaveCount(0);
});
