// Photographie les scènes 3D à plusieurs instants, avec la carte graphique.
// node scripts/regarder-scenes.mjs <dossier> [ordi|tel] [plat,avis,cadeau,passage]
import { chromium, devices } from "@playwright/test";
import { mkdirSync } from "node:fs";

const [dossier, appareil = "ordi", liste = "plat,avis,cadeau,passage"] = process.argv.slice(2);
mkdirSync(dossier, { recursive: true });
const nav = await chromium.launch({ channel: "chromium", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await nav.newContext(appareil === "tel" ? { ...devices["Pixel 7"] } : { viewport: { width: 1440, height: 810 } });
const page = await ctx.newPage();
page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log(m.type(), m.text().slice(0, 600)));
page.on("pageerror", (e) => console.log("ERREUR", e.message));

await page.clock.install();
const url = process.env.ADRESSE ?? "http://localhost:3100/univers";
await page.goto(url, { waitUntil: "load", timeout: 90_000 });
console.log("carte graphique :", await page.evaluate(() => {
  const gl = document.createElement("canvas").getContext("webgl2");
  const x = gl?.getExtension("WEBGL_debug_renderer_info");
  return gl ? gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : "aucune";
}));

const photo = (nom) => page.screenshot({ path: `${dossier}/${appareil}-${nom}.jpg`, type: "jpeg", quality: 72, scale: "css" });
// Horloge simulée : l'animation avance exactement du temps voulu, même si la capture est lente.
let heures = 0;
const figer = () => page.clock.pauseAt(new Date(Date.now() + 3_600_000 * ++heures));
const suite = async (nom, instants) => {
  let ici = 0;
  for (const t of instants) {
    await page.clock.runFor(t - ici);
    ici = t;
    await photo(`${nom}-${String(t).padStart(4, "0")}`);
  }
  await page.clock.resume();
};
const aller = async (id) => {
  await page.locator(`#${id}`).evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
  await page.locator(`#${id} [data-scene="vivante"]`).waitFor({ state: "attached", timeout: 45_000 });
  await page.waitForTimeout(400);
};

// Images fixes des scènes, fond transparent : « repli » à la place de la liste.
if (liste === "repli") {
  await page.addStyleTag({ content: "html,body,section{background:transparent!important} body *{visibility:hidden!important} canvas{visibility:visible!important}" });
  const fond = (nom) => page.screenshot({ path: `${dossier}/${nom}-${appareil === "tel" ? "haut" : "large"}.png`, omitBackground: true, scale: "css" });
  await aller("plat"); await page.clock.runFor(5000); await fond("plat");
  await aller("cadeau"); await fond("cadeau");
  await aller("passage"); await fond("commentaires");
  await page.locator("#passage button").nth(1).evaluate((b) => b.click());
  await page.clock.runFor(4000); await fond("story");
}
for (const id of liste === "repli" ? [] : liste.split(",")) {
  await aller(id);
  if (id === "plat") {
    await figer();
    await page.getByRole("button", { name: "Revoir" }).click();
    await suite("plat", [500, 1000, 1500, 3800]);
  }
  if (id === "avis") {
    await photo("avis-0000");
    await figer();
    await page.getByRole("button", { name: "Publier mon avis" }).click();
    await suite("avis", [350, 600, 900, 1250, 1700, 2150, 3200]);
  }
  if (id === "cadeau") {
    await photo("cadeau-0000");
    await figer();
    await page.getByRole("button", { name: "Ouvrir le canari" }).click();
    await suite("cadeau", [750, 1100, 1600, 2300, 4200]);
  }
  if (id === "passage") {
    await photo("passage-0000");
    await figer();
    await page.getByRole("button", { name: "Story Time" }).click();
    await suite("passage", [600, 1000, 1350, 1700, 3600]);
  }
}
await nav.close();
