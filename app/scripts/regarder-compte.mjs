// Photographie le compte d'une habituée. node scripts/regarder-compte.mjs <dossier> [ordi|tel]
import { chromium, devices } from "@playwright/test";
const [dossier, appareil = "tel"] = process.argv.slice(2);
const nav = await chromium.launch();
const page = await (await nav.newContext({ ...(appareil === "tel" ? devices["Pixel 7"] : { viewport: { width: 1440, height: 810 } }), deviceScaleFactor: 1, reducedMotion: "reduce", baseURL: process.env.ADRESSE ?? "http://localhost:3100" })).newPage();
page.on("console", (m) => m.type() === "error" && console.log("console :", m.text().slice(0, 300)));
page.on("pageerror", (e) => console.log("ERREUR", e.message));
let i = 0;
const photo = async (nom) => { await page.waitForTimeout(350); console.log(nom, "nœuds", await page.evaluate(() => document.querySelectorAll("*").length), "hauteur", await page.evaluate(() => document.body.scrollHeight)); await page.screenshot({ path: `${dossier}/${appareil}-${++i}-${nom}.jpg`, type: "jpeg", quality: 75, fullPage: true }); };
await page.goto("/compte"); await photo("connexion");
await page.getByLabel("Numéro de téléphone").fill("00 00 10 90"); await page.getByRole("button", { name: "Me connecter" }).click(); await photo("points");
for (const [n, f] of [["Mes avis", "avis"], ["Mes photos", "photos"], ["Profil", "profil"]]) { await page.getByRole("button", { name: n, exact: true }).click(); await photo(f); }
await page.getByRole("link", { name: "Voir mon profil comme les autres" }).click(); await page.getByText(/Membre depuis/).waitFor(); await photo("membre");
await page.goto("/compte/photo"); await photo("publier");
await nav.close();
