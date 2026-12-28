// Mesure les images par seconde réelles pendant chaque moment 3D (vraie horloge, vraie carte graphique).
// node scripts/mesurer-fluidite.mjs [ordi|tel]
import { chromium, devices } from "@playwright/test";
const appareil = process.argv[2] ?? "ordi";
const nav = await chromium.launch({ channel: "chromium", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await nav.newContext(appareil === "tel" ? { ...devices["Pixel 7"] } : { viewport: { width: 1440, height: 810 } });
const page = await ctx.newPage();
await page.goto(process.env.ADRESSE ?? "http://localhost:3100/univers", { waitUntil: "load", timeout: 60_000 });
const mesurer = async (nom, id, bouton, ms) => {
  await page.locator(`#${id}`).evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
  await page.locator(`#${id} [data-scene="vivante"]`).waitFor({ timeout: 45_000 });
  await page.waitForTimeout(2500);
  const r = await page.evaluate(async ([id, bouton, ms]) => {
    [...document.querySelectorAll(`#${id} button`)].find((b) => b.textContent.includes(bouton)).click();
    const t = [];
    const debut = performance.now();
    await new Promise((ok) => {
      let avant = debut;
      const f = (n) => { t.push([n - debut, n - avant]); avant = n; if (n - debut < ms) requestAnimationFrame(f); else ok(); };
      requestAnimationFrame(f);
    });
    const d = t.slice(1).map((x) => x[1]).sort((a, b) => a - b);
    const pires = t.slice(1).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([q, x]) => `${Math.round(x)} ms à ${Math.round(q)}`);
    return { ips: Math.round((d.length * 1000) / d.reduce((a, b) => a + b, 0)), mediane: Math.round(d[d.length >> 1]), p95: Math.round(d[Math.floor(d.length * 0.95)]), pires, canvas: document.querySelector(`#${id} canvas`).width };
  }, [id, bouton, ms]);
  console.log(nom.padEnd(12), JSON.stringify(r));
};
await mesurer("plat", "plat", "Revoir", 3500);
await mesurer("splash", "avis", "Publier", 2600);
await mesurer("cadeau", "cadeau", "Ouvrir", 3500);
await mesurer("passage", "passage", "Story Time", 3000);
await mesurer("retour", "passage", "Commentaires", 2300);
await nav.close();
