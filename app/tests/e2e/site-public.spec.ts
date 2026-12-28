import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** Parcours d'un visiteur sur le site public, pour les deux identités visuelles de la démo. */
const RESTAURANTS = [
  { slug: "le-verger-de-koulouba", nom: "Le Verger de Koulouba" },
  { slug: "la-terrasse-de-gounghin", nom: "La Terrasse de Gounghin" },
];
const RUBRIQUES = ["", "/story", "/plats", "/infos"];

for (const r of RESTAURANTS) {
  test.describe(r.nom, () => {
    test("l'accueil montre d'abord les commentaires, sans étoiles", async ({ page }) => {
      await page.goto(`/r/${r.slug}`);
      await expect(page.getByRole("heading", { level: 1, name: r.nom })).toBeVisible();
      const coeurs = page.getByRole("button", { name: /^Aimer le commentaire de / });
      await expect(coeurs.first()).toBeVisible();
      // Plus aucune note en étoiles sur le site public.
      await expect(page.getByRole("img", { name: /sur 5/ })).toHaveCount(0);
    });

    test("aimer un commentaire allume le cœur et augmente le compteur, puis on peut annuler", async ({ page }) => {
      await page.goto(`/r/${r.slug}`);
      const coeur = page.getByRole("button", { name: /^Aimer le commentaire de / }).first();
      const avant = Number((await coeur.getAttribute("aria-label"))!.match(/(\d+) j'aime$/)![1]);
      await coeur.click();
      const aime = page.getByRole("button", { name: new RegExp(`^Ne plus aimer .*, ${avant + 1} j'aime$`) }).first();
      await expect(aime).toHaveAttribute("aria-pressed", "true");
      await aime.click();
      await expect(page.getByRole("button", { name: new RegExp(`, ${avant} j'aime$`) }).first()).toHaveAttribute("aria-pressed", "false");
    });

    test("la recherche mène aux commentaires d'un plat", async ({ page }) => {
      await page.goto(`/r/${r.slug}`);
      await page.getByRole("main").getByRole("button", { name: "Chercher un plat et lire ce qu'on en dit" }).click();
      const options = page.getByRole("option");
      await expect(options.first()).toBeVisible();
      await options.first().click();
      await expect(page).toHaveURL(new RegExp(`/r/${r.slug}/plats/[a-z0-9-]+$`));
      await expect(page.getByRole("heading", { level: 2, name: "Ce qu'en disent les clients" })).toBeVisible();
    });

    test("les plats les plus aimés mènent à leur fiche", async ({ page }) => {
      await page.goto(`/r/${r.slug}/plats`);
      const premier = page.getByRole("main").getByRole("listitem").first().getByRole("link");
      const nom = (await premier.getByRole("heading", { level: 2 }).textContent())!.trim();
      await premier.click();
      await expect(page.getByRole("heading", { level: 1, name: nom })).toBeVisible();
    });

    for (const rubrique of RUBRIQUES)
      test(`aucune violation axe sur ${rubrique || "l'accueil"}`, async ({ page }) => {
        await page.goto(`/r/${r.slug}${rubrique}`);
        const resultat = await new AxeBuilder({ page }).analyze();
        expect(resultat.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
      });
  });
}

test("sur téléphone, les onglets passent des commentaires à Story Time", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/r/le-verger-de-koulouba");
  await page.getByRole("tab", { name: /Story Time/ }).click();
  await expect(page.getByRole("tab", { name: /Story Time/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: /^Aimer la photo de / }).first()).toBeVisible();
});

// Avec le prérendu partiel, l'en-tête HTTP part avant que le restaurant soit cherché : Next répond 200
// et ajoute « noindex », pour que la page ne soit jamais référencée. On vérifie donc le contenu et la balise.
test("un restaurant inconnu affiche une page introuvable non indexée", async ({ page }) => {
  await page.goto("/r/restaurant-inconnu");
  await expect(page.getByRole("heading", { level: 1, name: "Cette page est introuvable" })).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(1);
});
