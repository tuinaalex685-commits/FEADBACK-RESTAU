import { expect, test } from "@playwright/test";
import { saine, surveiller } from "./outils";

for (const chemin of ["/salle", "/salle/commentaires", "/salle/story", "/salle/repas", "/salle/repas/poulet-braise", "/salle/repas/jus-de-bissap", "/salle/infos", "/avis", "/regles", "/confidentialite", "/credits"]) {
  test(`${chemin} : sans erreur, sans débordement, accessible`, async ({ page }) => {
    const erreurs = surveiller(page);
    const r = await page.goto(chemin);
    if (chemin !== "/salle/repas/jus-de-bissap") expect(r?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    if (r?.status() === 200) {
      await saine(page);
      expect(erreurs).toEqual([]);
    }
    // Aucune mention de maquette sur le site.
    expect(await page.locator("body").innerText()).not.toMatch(/\b(démo|démonstration|fictif|fictive|lorem|prototype)\b/i);
  });
}

test("chercher un repas malgré une faute, et état vide", async ({ page }) => {
  await page.goto("/salle");
  await page.getByRole("link", { name: "Chercher un repas" }).click();
  const champ = page.getByRole("searchbox").or(page.getByRole("combobox"));
  await expect(champ).toBeFocused();
  await champ.fill("poulé");
  await expect(page.getByRole("link", { name: /Poulet bicyclette braisé/ }).first()).toBeVisible();
  await champ.fill("pizza quatre fromages");
  await expect(page.getByText(/Vérifiez l’orthographe/)).toBeVisible();
});

test("aimer un commentaire sans compte, et le retrouver au retour", async ({ page }) => {
  await page.goto("/salle/commentaires");
  const coeur = page.getByRole("button", { name: /Aimer/ }).first();
  const nom = await coeur.getAttribute("aria-label");
  await coeur.click();
  const aimes = page.locator('button[aria-pressed="true"]').filter({ has: page.locator("svg") });
  await expect(aimes.first()).toBeVisible();
  await page.reload();
  await expect(aimes.first(), nom ?? "").toBeVisible();
});

test("menu du téléphone : s’ouvre, garde le focus, se ferme avec Échap", async ({ page, isMobile }) => {
  test.skip(!isMobile, "le menu n’existe que sur téléphone");
  await page.goto("/salle");
  await page.getByRole("button", { name: "Ouvrir le menu" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await saine(page);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Ouvrir le menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: /Repas/ }).click();
  await expect(page).toHaveURL(/\/repas$/);
});
