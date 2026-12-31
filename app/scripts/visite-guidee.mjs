// Ouvre une vraie fenêtre et déroule tout le parcours lentement, puis laisse la main.
import { chromium } from "@playwright/test";
const nav = await chromium.launch({ headless: false, args: ["--start-maximized"] });
const page = await (await nav.newContext({ viewport: null, locale: "fr-FR", baseURL: process.env.ADRESSE ?? "http://localhost:3100" })).newPage();
const pause = (s) => page.waitForTimeout(s * 1000);
const clic = async (nom) => { await page.getByRole("button", { name: nom }).first().click(); await pause(1); };
const defiler = async (n) => { for (let i = 0; i < n * 25; i++) { await page.mouse.wheel(0, 28); await page.waitForTimeout(16); } await pause(0.8); };
try {
  await page.addInitScript(() => sessionStorage.setItem("tp_visiteur", "1"));
  await page.goto("/"); await pause(6); await defiler(3);
  await page.goto("/commentaires"); await pause(1.5); await defiler(1);
  await page.locator('header a[href="/story"]:visible').click({ timeout: 5000 }).catch(() => page.goto("/story")); await pause(7); await defiler(2);
  await page.goto("/repas?chercher"); await pause(1); await page.keyboard.type("poulé", { delay: 160 }); await pause(2);
  await page.goto("/equipe"); await pause(1.5);
  await page.getByRole("listitem").filter({ hasText: "Serveur" }).first().getByRole("button").click(); await pause(1);
  await page.getByLabel("Votre code").pressSequentially("2468", { delay: 200 }); await clic("Entrer");
  await page.getByLabel("Table").pressSequentially("12", { delay: 150 }); await clic("Plus : Poulet bicyclette braisé"); await clic("Plus : Jus de bissap"); await clic(/Créer le ticket/); await pause(3);
  await page.goto(await page.getByRole("link", { name: "Ouvrir la page du client" }).getAttribute("href")); await pause(2.5);
  await clic(/Donner mon avis/); await page.getByText("Excellent").first().click(); await pause(0.8); await clic("Continuer"); await clic("Continuer");
  await page.getByLabel("Votre commentaire").pressSequentially("Bien grillé, la peau craque. On revient.", { delay: 45 });
  await page.locator('[data-scene="vivante"]').waitFor({ state: "attached", timeout: 15000 }).catch(() => {});
  await clic("Publier mon avis"); await pause(5);
  await page.getByLabel("Nom affiché").pressSequentially("Awa T.", { delay: 80 }); await page.getByLabel("Numéro de téléphone").pressSequentially("70112234", { delay: 80 }); await clic("Garder mes points"); await pause(3);
  await clic("Ouvrir le canari"); await pause(7);
  await page.getByRole("link", { name: "Voir mon compte" }).click();
  console.log("visite terminée, la fenêtre reste ouverte");
} catch (e) { console.log("visite interrompue :", e.message.split("\n")[0]); }
if (nav.isConnected()) await new Promise((ok) => { nav.on("disconnected", ok); page.on("close", ok); });
await nav.close().catch(() => {});
