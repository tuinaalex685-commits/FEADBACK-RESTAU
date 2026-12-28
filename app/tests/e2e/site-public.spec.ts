import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** Parcours d'un visiteur sur le site public, pour les deux identités visuelles de la démo. */
const RESTAURANTS = [
  { slug: "le-verger-de-koulouba", nom: "Le Verger de Koulouba" },
  { slug: "la-terrasse-de-gounghin", nom: "La Terrasse de Gounghin" },
];
const RUBRIQUES = ["", "/menu", "/story", "/avis", "/infos"];

for (const r of RESTAURANTS) {
  test.describe(r.nom, () => {
    test("accueil, menu, fiche plat : le parcours tient de bout en bout", async ({ page }) => {
      const erreurs: string[] = [];
      page.on("pageerror", (e) => erreurs.push(e.message));

      await page.goto(`/r/${r.slug}`);
      await expect(page.getByRole("heading", { level: 1, name: r.nom })).toBeVisible();

      await page.getByRole("link", { name: "Voir le menu" }).click();
      await expect(page).toHaveURL(new RegExp(`/r/${r.slug}/menu$`));
      await expect(page.getByRole("heading", { level: 1, name: "Le menu" })).toBeVisible();

      // Premier plat du menu : sa fiche s'ouvre et rappelle le chemin du retour.
      const premier = page.locator("#contenu section ul a").first();
      const nomPlat = (await premier.getByRole("heading", { level: 3 }).textContent())!.trim();
      await premier.click();
      await expect(page.getByRole("heading", { level: 1, name: nomPlat })).toBeVisible();
      await page.getByRole("link", { name: "Le menu" }).first().click();
      await expect(page).toHaveURL(new RegExp(`/r/${r.slug}/menu$`));

      expect(erreurs).toEqual([]);
    });

    test("les notes des plats, du service et de l'accueil restent séparées", async ({ page }) => {
      await page.goto(`/r/${r.slug}/avis`);
      for (const titre of ["Les plats", "Le service", "L'accueil"]) await expect(page.getByText(titre, { exact: true })).toBeVisible();
      await expect(page.getByText("Visite vérifiée").first()).toBeVisible();
    });

    for (const rubrique of RUBRIQUES)
      test(`aucune violation axe sur ${rubrique || "l'accueil"}`, async ({ page }) => {
        await page.goto(`/r/${r.slug}${rubrique}`);
        const resultat = await new AxeBuilder({ page }).analyze();
        expect(resultat.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
      });
  });
}

// Avec le prérendu partiel, l'en-tête HTTP part avant que le restaurant soit cherché : Next répond 200
// et ajoute « noindex », pour que la page ne soit jamais référencée. On vérifie donc le contenu et la balise.
test("un restaurant inconnu affiche une page introuvable non indexée", async ({ page }) => {
  await page.goto("/r/restaurant-inconnu");
  await expect(page.getByRole("heading", { level: 1, name: "Cette page est introuvable" })).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(1);
});
