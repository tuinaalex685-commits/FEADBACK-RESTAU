import { devices, expect, test } from "@playwright/test";
import { creerTicket, saine, surveiller } from "./outils";

test("ticket du serveur, avis depuis un autre téléphone, compte puis points", async ({ page, browser, baseURL }) => {
  const lien = await creerTicket(page, 1);
  await saine(page);

  // Un autre téléphone : rien en commun avec celui du serveur.
  const client = await (await browser.newContext({ ...devices["Pixel 7"], baseURL, reducedMotion: "reduce" })).newPage();
  const erreurs = surveiller(client);
  await client.goto(lien);
  await expect(client.getByText(/Table 12/)).toBeVisible();
  await saine(client);
  await client.getByRole("button", { name: /Donner mon avis/ }).click();
  await client.getByRole("group", { name: "Poulet bicyclette braisé" }).getByText("Excellent").click();
  await saine(client);
  await client.getByRole("button", { name: "Continuer" }).click();
  await expect(client.getByRole("heading", { level: 1 })).toBeFocused();
  await client.getByRole("group", { name: "Le service" }).getByText("Bon", { exact: true }).click();
  await client.getByRole("button", { name: "Continuer" }).click();
  await client.getByLabel("Votre commentaire").fill("Essai du parcours complet : très bon poulet.");
  await client.getByLabel("Votre prénom").fill("Clarisse");
  await client.getByLabel("Ajouter").setInputFiles("public/demo/gens/31412505.jpg");
  await expect(client.getByRole("img", { name: "Photo 1" })).toBeVisible();
  await saine(client);
  await client.getByRole("button", { name: "Publier mon avis" }).click();
  await expect(client.getByRole("heading", { level: 1 })).toHaveText(/Merci/);
  await saine(client);

  // Le compte n'est proposé qu'ici.
  await client.getByLabel("Nom affiché").fill("Clarisse T.");
  await client.getByLabel("Numéro de téléphone").fill("70 11 22 33");
  await client.getByRole("button", { name: "Garder mes points" }).click();
  await client.getByRole("button", { name: "Ouvrir le canari" }).click();
  await expect(client.getByRole("heading", { level: 1 })).toHaveText(/\+10/);
  await client.getByRole("link", { name: "Lire les commentaires" }).click();
  await expect(client.getByText("Essai du parcours complet")).toBeVisible();

  // Une seule personne à table : le même QR ne sert pas deux fois.
  await client.goto(lien);
  await expect(client.getByRole("heading", { level: 1 })).toHaveText("Toute la table a répondu");
  expect(erreurs).toEqual([]);
});

test("espace de l’équipe : un mauvais code n’ouvre rien", async ({ page }) => {
  await page.goto("/equipe");
  await saine(page);
  await page.getByRole("listitem").first().getByRole("button").click();
  await page.getByLabel("Votre code").fill("0000");
  await page.getByRole("button", { name: "Entrer" }).click();
  await expect(page.getByText(/pas le bon/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Nouveau ticket" })).toHaveCount(0);
  await saine(page);
});

test("un problème signalé reste privé", async ({ page }) => {
  await page.goto(await creerTicket(page));
  await page.getByRole("button", { name: /Signaler un problème/ }).click();
  await page.getByRole("radiogroup").or(page.getByRole("group", { name: "Le sujet" })).getByText("Attente").click();
  await page.getByLabel("Ce qui s’est passé").fill("Message privé : une heure d’attente.");
  await saine(page);
  await page.getByRole("button", { name: "Prévenir la direction" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("La direction est prévenue");
  await page.goto("/salle/commentaires");
  await expect(page.getByText("Message privé")).toHaveCount(0);
});

test("QR inconnu, expiré ou annulé : la page explique quoi faire", async ({ page }) => {
  await page.goto("/x/nimporte-quoi");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ce QR ne marche pas");
  await saine(page);

  const lien = await creerTicket(page);
  const morceaux = new URL(lien).pathname.split("-");
  morceaux[4] = Math.floor((Date.now() - 6 * 3_600_000) / 60_000).toString(36);
  await page.goto(morceaux.join("-"));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ce ticket est passé");

  await page.goto("/equipe");
  await page.getByRole("button", { name: /Table 12/ }).first().click();
  await page.getByRole("button", { name: "Annuler ce ticket" }).click();
  await page.getByRole("button", { name: "Oui, annuler" }).click();
  await expect(page.getByText("Ce ticket est annulé")).toBeVisible();
  await page.goto(lien);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ce ticket a été annulé");
});
