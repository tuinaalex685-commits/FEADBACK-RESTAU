// Prévient Bing et les moteurs reliés à IndexNow que les pages ont changé, sans attendre leur prochain passage.
// À lancer après une mise en ligne : node scripts/prevenir-moteurs.mjs [--essai]
// La clé est publique par principe : elle prouve seulement que l'envoi vient du propriétaire du site.
const SITE = (process.env.SITE_URL ?? "https://tablepulse-three.vercel.app").replace(/\/$/, "");
const CLE = "5acfe8c588f4f2c6678708a53c4cd720";

const plan = await fetch(`${SITE}/sitemap.xml`);
if (!plan.ok) throw new Error(`Plan du site illisible (${plan.status})`);
const urlList = [...(await plan.text()).matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]).slice(0, 10_000);
console.log(`${urlList.length} adresses`);
if (!urlList.length || process.argv.includes("--essai")) process.exit(0);
const r = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST", headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITE).host, key: CLE, keyLocation: `${SITE}/${CLE}.txt`, urlList }),
});
console.log("Réponse IndexNow :", r.status, r.ok ? "reçu" : await r.text());
