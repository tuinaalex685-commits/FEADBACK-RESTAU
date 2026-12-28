import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Design system /styleguide", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/styleguide");
  });

  test("aucune violation d'accessibilité détectée par axe", async ({ page }) => {
    const resultat = await new AxeBuilder({ page }).analyze();
    expect(resultat.violations).toEqual([]);
  });

  test("le ticket se retourne pour agrandir le QR, puis revient", async ({ page }) => {
    const bouton = page.getByRole("button", { name: "Agrandir le QR" });
    await bouton.click();
    await expect(page.getByRole("button", { name: "Revoir les plats" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("img", { name: "QR de la table 12" })).toBeVisible();
    await page.getByRole("button", { name: "Revoir les plats" }).click();
    await expect(page.getByRole("button", { name: "Agrandir le QR" })).toHaveAttribute("aria-pressed", "false");
  });

  test("le carrousel des plats affiche les 9 plats avec leur crédit photo", async ({ page }) => {
    const carrousel = page.getByRole("region", { name: "Plats signature" });
    await expect(carrousel.getByRole("listitem")).toHaveCount(9);
    await expect(carrousel.getByRole("img", { name: "Poulet bicyclette braisé" })).toBeVisible();
    await expect(carrousel.getByRole("link", { name: "Lionoor20" })).toHaveAttribute("href", /commons\.wikimedia\.org/);
  });

  test("à l'impression, seul le ticket sort", async ({ page }) => {
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("[data-zone-impression]")).toBeVisible();
    await expect(page.locator("main")).toBeHidden();
    await expect(page.locator("[data-zone-impression]")).toContainText("Pintade au dolo");
  });

  test("l'animation du parcours se charge sans erreur et décrit son contenu", async ({ page }) => {
    const erreurs: string[] = [];
    page.on("pageerror", (e) => erreurs.push(e.message));
    const scene = page.getByRole("img", { name: /un ticket flotte au-dessus d'une assiette/ });
    await scene.scrollIntoViewIfNeeded();
    await expect(scene).toBeVisible();
    // Le lecteur Remotion remplace l'image fixe une fois chargé.
    await expect(scene.locator("img[src*='ticket.webp']")).toBeAttached();
    expect(erreurs).toEqual([]);
  });

  test("la saisie serveur garde le bouton d'impression et l'affichage du QR", async ({ page }) => {
    const saisie = page.locator("#saisie");
    await expect(saisie.getByRole("button", { name: "Imprimer le ticket" })).toBeEnabled();
    await saisie.getByRole("button", { name: "Afficher le QR" }).click();
    await expect(saisie.getByRole("status")).toContainText("Valable 5 heures");
  });
});
