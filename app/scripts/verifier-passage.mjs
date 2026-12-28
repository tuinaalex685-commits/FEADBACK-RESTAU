// Accueil → Story Time par le menu : le passage 3D se joue, arrive au titre, et reste fluide.
// node scripts/verifier-passage.mjs <dossier> [ordi|tel]
import { chromium, devices } from "@playwright/test";
const [dossier, appareil = "ordi"] = process.argv.slice(2);
const nav = await chromium.launch({ channel: "chromium", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await (await nav.newContext(appareil === "tel" ? { ...devices["Pixel 7"] } : { viewport: { width: 1440, height: 810 } })).newPage();
page.on("console", (m) => m.type() === "error" && console.log("console :", m.text().slice(0, 300)));
page.on("pageerror", (e) => console.log("ERREUR", e.message));
await page.goto(process.env.ADRESSE ?? "http://localhost:3100/", { waitUntil: "load" });
await page.locator('[data-scene="vivante"]').first().waitFor({ timeout: 30_000 });
await page.waitForTimeout(3000);
await page.screenshot({ path: `${dossier}/passage-${appareil}-0.jpg`, type: "jpeg", scale: "css" });
await page.evaluate(() => { const t = (window.__t = []); let a = performance.now(); const f = (n) => { t.push([n, n - a]); a = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
const debut = await page.evaluate(() => performance.now());
await page.locator('header a[href="/story"]:visible, nav a[href="/story"]:visible').first().click();
await page.waitForURL("**/story");
const titre = page.locator("h1");
await page.waitForFunction(() => { const p = document.querySelector("h1")?.parentElement; return p && getComputedStyle(p).opacity === "1"; }, null, { timeout: 15_000 });
const fin = await page.evaluate(() => performance.now());
console.log(appareil, await titre.innerText(), "arrivé en", Math.round(fin - debut), "ms, scène", await page.locator("[data-scene]").count() ? "3D" : "image fixe");
await page.waitForTimeout(600);
await page.screenshot({ path: `${dossier}/passage-${appareil}-1.jpg`, type: "jpeg", scale: "css" });
const t = (await page.evaluate(() => window.__t)).filter(([n]) => n > debut && n < fin).map(([, d]) => d).sort((a, b) => a - b);
console.log("images", t.length, "médiane", t[t.length >> 1]?.toFixed(1), "p95", t[Math.floor(t.length * 0.95)]?.toFixed(1), "pire", t.at(-1)?.toFixed(1), "ms, >50 ms :", t.filter((d) => d > 50).length);
await nav.close();
