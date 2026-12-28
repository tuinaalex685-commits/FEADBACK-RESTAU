// Capture le ticket de démonstration (rendu d'impression) pour servir de texture dans Blender.
// Prérequis : serveur de dev lancé (npm run dev -- --port 3200). Lancer depuis app/ :
//   node scripts/blender/texture.mjs
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";

const url = process.env.URL ?? "http://localhost:3200/styleguide";
const sortie = fileURLToPath(new URL("./ticket-recto.png", import.meta.url));

const navigateur = await chromium.launch();
const page = await navigateur.newPage({ deviceScaleFactor: 3, viewport: { width: 900, height: 1200 } });
await page.goto(url, { waitUntil: "networkidle" });
await page.emulateMedia({ media: "print" });
await page.locator("[data-zone-impression] figure").first().screenshot({ path: sortie, omitBackground: true, animations: "disabled" });
await navigateur.close();
console.log("Texture écrite :", sortie);
