import { expect, test, type Page } from "@playwright/test";

/** TablePulse pilote tout depuis son tableau de bord : activer, encaisser, suspendre, trancher, compter. */
const vue = (page: Page, nom: string) => (process.env.VUES ? page.screenshot({ path: `${process.env.VUES}/${test.info().project.name}-a-${nom}.png`, fullPage: true }) : null);
const large = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("l'administration active, encaisse, suspend et compte", async ({ browser, page }) => {
  test.setTimeout(150_000);
  const suffixe = `${test.info().project.name}-${Date.now()}`, nom = `Maquis ${test.info().project.name.slice(0, 4)} ${Date.now() % 100000}`;
  for (const p of ["", "/restaurants", "/avis", "/argent"]) {
    await page.goto(`/administration${p}`);
    await expect(page).toHaveURL(/\/compte/);
  }
  await page.goto("/mon-restaurant/entrer");
  await page.getByRole("button", { name: "Créer un compte" }).click();
  await page.getByLabel("Adresse e-mail").fill(`maquis-${suffixe}@tablepulse.test`);
  await page.getByLabel("Mot de passe", { exact: true }).fill("motdepasse");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await page.getByLabel("Nom du restaurant").fill(nom);
  await page.getByLabel("Quartier").fill("Pissy");
  await page.getByLabel("Téléphone du restaurant").fill("70 44 55 66");
  await page.getByRole("button", { name: "Créer mon restaurant" }).click();
  await expect(page.getByRole("heading", { name: "Préparez votre ouverture" })).toBeVisible();
  for (const p of ["", "/restaurants", "/avis", "/argent"]) expect((await page.goto(`/administration${p}`))!.status()).toBe(404);

  const chef = await (await browser.newContext({ ...test.info().project.use })).newPage();
  const erreurs: string[] = [];
  chef.on("pageerror", (e) => erreurs.push(e.message));
  await chef.goto("/compte");
  await chef.getByLabel("Adresse e-mail").fill("admin@tablepulse.test");
  await chef.getByLabel("Mot de passe", { exact: true }).fill("motdepasse");
  await chef.locator("form").getByRole("button", { name: "Me connecter" }).click();
  await expect(chef.locator("form")).toHaveCount(0);

  await chef.goto("/administration");
  await expect(chef.getByRole("heading", { name: "Tableau de bord" })).toBeVisible();
  await expect(chef.getByRole("link", { name: "Envoyer sur WhatsApp" })).toHaveAttribute("href", /mon-restaurant$/);
  await vue(chef, "1-accueil");
  expect(await large(chef)).toBeLessThanOrEqual(0);
  await chef.getByRole("link", { name: "7 jours" }).click();
  await expect(chef).toHaveURL(/jours=7/);
  await chef.getByRole("button", { name: "Nouveaux clients" }).click();
  await chef.getByRole("figure").getByRole("button").last().click();
  await expect(chef.getByRole("figure").locator("[aria-live] strong")).toHaveText(/^\d/);

  await chef.getByRole("link", { name: /à activer/ }).first().click();
  await expect(chef.getByRole("heading", { name: "Restaurants", level: 1 })).toBeVisible();
  await vue(chef, "2-restaurants");
  expect(await large(chef)).toBeLessThanOrEqual(0);
  await chef.getByLabel("Chercher un restaurant").fill(nom);
  await chef.getByLabel("Chercher un restaurant").press("Enter");
  await chef.getByRole("link", { name: new RegExp(nom) }).click();
  await chef.getByRole("button", { name: "Ouvrir son mois d’essai" }).click();
  await expect(chef.getByText(/Mois d’essai jusqu’au/)).toBeVisible();
  const page_ = await chef.getByRole("link", { name: "Voir sa page" }).getAttribute("href");
  expect((await page.goto(page_!))!.status()).toBe(200);
  await page.goto("/restaurants/ouagadougou");
  await expect(page.getByText(nom).first()).toBeVisible();

  await chef.getByRole("button", { name: "Enregistrer un paiement" }).click();
  await chef.getByLabel("Montant reçu en FCFA").fill("15 000");
  await chef.getByLabel("Mois payés").selectOption("3");
  await chef.getByLabel("Moyen de paiement").selectOption({ label: "Orange Money" });
  await vue(chef, "3-paiement");
  await chef.getByRole("button", { name: "Enregistrer ce paiement" }).click();
  await expect(chef.locator("dialog")).toHaveCount(0);
  await expect(chef.getByText(/^Abonnement jusqu’au/)).toBeVisible();
  await chef.getByLabel("Votre note").fill("Rappeler lundi");
  await chef.getByRole("button", { name: "Garder cette note" }).click();
  await expect(chef.getByRole("button", { name: "Garder cette note" })).toHaveCount(0);
  await vue(chef, "4-fiche");
  expect(await large(chef)).toBeLessThanOrEqual(0);

  // Suspendu : il quitte le site tout de suite, puis revient avec son abonnement.
  await chef.getByRole("button", { name: "Suspendre ce restaurant" }).click();
  await chef.getByLabel("Pourquoi").fill("Vérification en cours");
  await chef.locator("dialog").getByRole("button", { name: "Suspendre ce restaurant" }).click();
  await expect(chef.getByRole("button", { name: "Rétablir ce restaurant" })).toBeVisible();
  expect((await page.goto(page_!))!.status()).toBe(404);
  await page.goto("/restaurants/ouagadougou");
  await expect(page.getByText(nom)).toHaveCount(0);
  await page.goto("/mon-restaurant");
  await expect(page.getByText(/est suspendu/)).toBeVisible();
  await chef.getByRole("button", { name: "Rétablir ce restaurant" }).click();
  await expect(chef.getByText(/^Abonnement jusqu’au/)).toBeVisible();
  expect((await page.goto(page_!))!.status()).toBe(200);

  await chef.goto("/administration/argent");
  await chef.getByRole("button", { name: "Ajouter une dépense" }).click();
  await chef.getByLabel("À quoi elle a servi").fill(`Affiches ${suffixe}`);
  await chef.getByLabel("Montant en FCFA").fill("4000");
  await chef.getByRole("button", { name: "Enregistrer cette dépense" }).click();
  await expect(chef.locator("dialog")).toHaveCount(0);
  await expect(chef.getByText(`Affiches ${suffixe}`)).toBeVisible();
  await vue(chef, "5-argent");
  expect(await large(chef)).toBeLessThanOrEqual(0);
  const depense = chef.getByRole("listitem").filter({ hasText: `Affiches ${suffixe}` });
  await depense.getByRole("button", { name: "Annuler" }).click();
  await depense.getByRole("button", { name: "Oui, annuler" }).click();
  await expect(depense.getByText(/Annulé/)).toBeVisible();
  expect(erreurs).toEqual([]);
});

test("un avis signalé se tranche depuis l'administration", async ({ page }) => {
  await page.goto("/compte");
  await page.getByLabel("Adresse e-mail").fill("admin@tablepulse.test");
  await page.getByLabel("Mot de passe", { exact: true }).fill("motdepasse");
  await page.locator("form").getByRole("button", { name: "Me connecter" }).click();
  await expect(page.locator("form")).toHaveCount(0);
  await page.goto("/administration/avis");
  const un = page.getByRole("article").filter({ hasText: `Signalé ${test.info().project.name}` });
  await expect(un).toBeVisible();
  await vue(page, "6-signales");
  await un.getByRole("button", { name: "Retirer", exact: true }).click();
  await un.getByLabel("Raison du retrait").fill("Insulte");
  await un.getByRole("button", { name: "Retirer du site" }).click();
  await expect(un).toHaveCount(0);
});
