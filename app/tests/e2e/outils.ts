import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Erreurs de console, débordement horizontal et accessibilité (WCAG 2.2 AA) de la page affichée. */
export async function saine(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), "débordement").toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${v.id} : ${v.nodes.slice(0, 3).map((n) => n.html.slice(0, 140)).join(" | ")}`)).toEqual([]);
}
export function surveiller(page: Page) {
  const erreurs: string[] = [];
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text().slice(0, 300)));
  page.on("pageerror", (e) => erreurs.push(String(e).slice(0, 300)));
  return erreurs;
}
/** Le serveur crée un ticket ; rend l'adresse que porte le QR. */
export async function creerTicket(page: Page, personnes = 2) {
  await page.goto("/equipe");
  await page.getByRole("listitem").filter({ hasText: "Serveur" }).first().getByRole("button").click();
  await page.getByLabel("Votre code").fill("2468");
  await page.getByRole("button", { name: "Entrer" }).click();
  await page.getByLabel("Table").fill("12");
  for (let n = 2; n > personnes; n--) await page.getByRole("button", { name: "Moins : Personnes" }).click();
  await page.getByRole("button", { name: "Plus : Poulet bicyclette braisé" }).click();
  await page.getByRole("button", { name: "Plus : Jus de bissap" }).click();
  await page.getByRole("button", { name: /Créer le ticket/ }).click();
  await expect(page.getByRole("img", { name: "QR de la table 12" })).toBeVisible();
  return (await page.getByRole("link", { name: "Ouvrir la page du client" }).getAttribute("href"))!;
}
