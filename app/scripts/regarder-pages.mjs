// Photographie des pages (ordinateur et téléphone), avec débordements et erreurs de console.
// node scripts/regarder-pages.mjs <dossier> <ordi|tel> /chemin[,/chemin...] [ecran]
import { chromium, devices } from "@playwright/test";
const [dossier, appareil, chemins, mode] = process.argv.slice(2);
const adresse = process.env.ADRESSE ?? "http://localhost:3100";
const nav = await chromium.launch();
const ctx = await nav.newContext({ ...(appareil === "tel" ? devices["Pixel 7"] : { viewport: { width: 1440, height: 810 } }), ...(appareil === "tel" ? { deviceScaleFactor: 1 } : {}), reducedMotion: "reduce", locale: "fr-FR" });
for (const c of chemins.split(",")) {
  const page = await ctx.newPage();
  const erreurs = [];
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text().slice(0, 260)));
  page.on("pageerror", (x) => erreurs.push(String(x).slice(0, 260)));
  const r = await page.goto(adresse + c, { waitUntil: "load", timeout: 55_000 });
  // Les images différées se chargent en descendant.
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((f) => setTimeout(f, 60)); } scrollTo(0, 0); });
  await page.waitForTimeout(900);
  const d = await page.evaluate(() => { const l = document.documentElement.clientWidth; return { trop: document.documentElement.scrollWidth - l, h: document.body.scrollHeight }; });
  await page.screenshot({ path: `${dossier}/${appareil}${c.replace(/\W/g, "_")}.jpg`, type: "jpeg", quality: 72, fullPage: mode !== "ecran" });
  console.log(appareil, c, r?.status(), "débordement", d.trop, "hauteur", d.h, erreurs.length ? erreurs : "");
  await page.close();
}
await nav.close();
