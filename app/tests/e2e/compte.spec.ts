import { expect, test } from "@playwright/test";
import { creerTicket, saine, surveiller } from "./outils";

test("compte d’une habituée : points, cadeau, avis, profil", async ({ page }) => {
  const erreurs = surveiller(page);
  await page.goto("/compte");
  await saine(page);
  await page.getByLabel("Numéro de téléphone").fill("99 99 99 99");
  await page.getByRole("button", { name: "Me connecter" }).click();
  await expect(page.getByText(/Aucun compte avec ce numéro/)).toBeVisible();
  await page.getByLabel("Numéro de téléphone").fill("00 00 10 90");
  await page.getByRole("button", { name: "Me connecter" }).click();
  await expect(page.getByRole("heading", { name: "Ce que valent vos points" })).toBeVisible();
  await saine(page);
  for (const nom of ["Mes avis", "Mes photos", "Profil"]) {
    await page.getByRole("button", { name: nom, exact: true }).click();
    await saine(page);
  }
  await page.getByLabel("Nom affiché").fill("Nouveau Nom");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nouveau Nom");
  await page.getByRole("link", { name: "Voir mon profil comme les autres" }).click();
  await expect(page.getByText(/Membre depuis/)).toBeVisible();
  await saine(page);
  // Le numéro n'apparaît nulle part sur un profil.
  expect(await page.locator("body").innerText()).not.toContain("10 90");
  expect(erreurs).toEqual([]);
});

test("profil fermé aux visiteurs sans compte", async ({ page }) => {
  await page.goto("/membre/cl-1");
  await expect(page.getByRole("button", { name: "Me connecter" })).toBeVisible();
  await expect(page.getByText(/Membre depuis/)).toHaveCount(0);
});

test("publier une photo : visite et accord obligatoires, contrôle avant affichage, puis suppression du compte", async ({ page }) => {
  const lien = await creerTicket(page);
  await page.goto("/compte/photo");
  await page.getByRole("button", { name: "Je n’ai pas de compte" }).click();
  await page.getByLabel("Nom affiché").fill("Inès");
  await page.getByLabel("Numéro de téléphone").fill("76543210");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page.getByText(/Il faut d’abord une visite/)).toBeVisible();

  await page.goto(lien);
  await page.getByRole("button", { name: /Donner mon avis/ }).click();
  await page.getByText("Bon", { exact: true }).first().click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "Publier mon avis" }).click();
  await expect(page.getByRole("button", { name: "Voir ce que j’ai gagné" })).toBeVisible();

  await page.goto("/compte/photo");
  await page.getByLabel("Ajouter").setInputFiles("public/demo/gens/31412505.jpg");
  await page.getByLabel("La légende").fill("Trois amies et un poulet.");
  await page.getByRole("button", { name: "Envoyer ma photo" }).click();
  await expect(page.getByRole("heading", { name: "Photo reçue" })).toHaveCount(0);
  await page.getByLabel(/Les personnes visibles/).check();
  await saine(page);
  await page.getByRole("button", { name: "Envoyer ma photo" }).click();
  await expect(page.getByRole("heading", { name: "Photo reçue" })).toBeVisible();
  await page.goto("/salle/story");
  await expect(page.getByText("Trois amies et un poulet.")).toHaveCount(0);

  await page.goto("/compte");
  await page.getByRole("button", { name: "Mes photos" }).click();
  await expect(page.getByText("En attente de contrôle")).toBeVisible();
  await page.getByRole("button", { name: "Profil", exact: true }).click();
  await page.getByRole("button", { name: "Supprimer mon compte" }).click();
  await page.getByRole("button", { name: "Tout supprimer" }).click();
  await page.getByLabel("Numéro de téléphone").fill("76543210");
  await page.getByRole("button", { name: "Me connecter" }).click();
  await expect(page.getByText(/Aucun compte avec ce numéro/)).toBeVisible();
});
