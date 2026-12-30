import { expect, type Page, test } from "@playwright/test";
import { creerTicket, saine, surveiller } from "./outils";

async function entrer(page: Page, role: string) {
  await page.goto("/equipe");
  const quitter = page.getByRole("button", { name: "Quitter" });
  // La page se souvient peut-être de la dernière connexion : attendre de savoir avant de choisir.
  await expect(quitter.or(page.getByRole("listitem").filter({ hasText: role })).first()).toBeVisible();
  if (await quitter.isVisible()) await quitter.click();
  await page.getByRole("listitem").filter({ hasText: role }).first().getByRole("button").click();
  await page.getByLabel("Votre code").fill("2468");
  await page.getByRole("button", { name: "Entrer" }).click();
}

test("une story attend l’équipe, le responsable la publie, puis répond et suit un signalement", async ({ page }) => {
  const erreurs = surveiller(page);
  const lien = await creerTicket(page);

  // Le client donne son avis, crée son compte, publie une photo.
  await page.goto(lien);
  await page.getByRole("button", { name: /Donner mon avis/ }).click();
  await page.getByText("Bon", { exact: true }).first().click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByLabel("Votre commentaire").fill("Bon poulet, service un peu lent.");
  await page.getByRole("button", { name: "Publier mon avis" }).click();
  await page.getByLabel("Nom affiché").fill("Inès");
  await page.getByLabel("Numéro de téléphone").fill("76543211");
  await page.getByRole("button", { name: "Garder mes points" }).click();
  await page.goto("/compte/photo");
  await page.getByLabel("Ajouter").setInputFiles("public/demo/gens/31412505.jpg");
  await page.getByLabel("La légende").fill("Trois amies et un poulet.");
  await page.getByLabel(/Les personnes visibles/).check();
  await page.getByRole("button", { name: "Envoyer ma photo" }).click();
  await expect(page.getByRole("heading", { name: "Photo reçue" })).toBeVisible();

  // Signalement privé depuis le même QR.
  await page.goto(lien);
  await page.getByRole("button", { name: /Signaler un problème/ }).click();
  await page.getByLabel("Ce qui s’est passé").fill("Le jus est arrivé tiède.");
  await page.getByRole("button", { name: "Prévenir la direction" }).click();
  await expect(page.getByRole("button", { name: "Prévenir la direction" })).toHaveCount(0);

  await entrer(page, "Responsable");
  await expect(page.getByRole("heading", { name: "À vérifier" })).toBeVisible();
  await saine(page);
  await page.getByRole("listitem").filter({ hasText: "Trois amies et un poulet." }).getByRole("button", { name: "Publier" }).click();
  await expect(page.getByText("Trois amies et un poulet.")).toHaveCount(0);

  await page.getByRole("button", { name: /^Avis/ }).click();
  const avis = page.getByRole("listitem").filter({ hasText: "service un peu lent" });
  await avis.getByLabel("Répondre").fill("Merci Inès, on accélère le service.");
  await avis.getByRole("button", { name: "Publier la réponse" }).click();
  await expect(page.getByText("service un peu lent")).toHaveCount(0);
  await page.getByRole("button", { name: "Tous", exact: true }).click();
  await expect(page.getByText("Merci Inès, on accélère le service.")).toBeVisible();
  await saine(page);

  await page.getByRole("button", { name: /^Signalements/ }).click();
  const sig = page.getByRole("listitem").filter({ hasText: "arrivé tiède" });
  await sig.getByLabel(/Note interne/).fill("Frigo à vérifier.");
  await sig.getByRole("button", { name: "Marquer comme réglé" }).click();
  await expect(page.getByText("arrivé tiède")).toHaveCount(0);
  await saine(page);

  await page.goto("/salle/story");
  await expect(page.getByText("Trois amies et un poulet.").first()).toBeVisible();
  expect(erreurs).toEqual([]);
});

test("le serveur ne voit que ses tickets, le modérateur que la vérification et les avis", async ({ page }) => {
  await entrer(page, "Serveur");
  await expect(page.getByRole("navigation", { name: "Rubriques" })).toHaveCount(0);
  await entrer(page, "Modérateur");
  const nav = page.getByRole("navigation", { name: "Rubriques" });
  await expect(nav.getByRole("button")).toHaveText([/À vérifier/, /Avis/]);
  await saine(page);
});
