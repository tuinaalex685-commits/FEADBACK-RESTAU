import { expect, test, type APIRequestContext } from "@playwright/test";
import { saine, surveiller } from "./outils";

// Dans la base de test, seule La Braise de Koko (Bobo-Dioulasso) passe pour un vrai restaurant.
const VRAI = "/r/la-braise-de-koko", EXEMPLE = "/r/le-verger-de-koulouba", SITE = "https://tablepulse-three.vercel.app";
const lire = async (request: APIRequestContext, chemin: string, robot = "Mozilla/5.0 (compatible; OAI-SearchBot/1.4; +https://openai.com/searchbot)") => {
  const r = await request.get(chemin, { headers: { "user-agent": robot } });
  const html = await r.text();
  return {
    statut: r.status(), html, robots: html.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? "", canonique: html.match(/<link rel="canonical" href="([^"]*)"/)?.[1],
    titre: html.match(/<title>([^<]*)/)?.[1], noeuds: [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].flatMap((m) => JSON.parse(m[1])["@graph"] as Record<string, unknown>[]),
  };
};

for (const chemin of ["/a-propos", "/restaurants/ouagadougou", "/restaurants/bobo-dioulasso", `${VRAI}/avis`, `${EXEMPLE}/avis`]) {
  test(`${chemin} : sans erreur, sans débordement, accessible`, async ({ page }) => {
    const erreurs = surveiller(page);
    expect((await page.goto(chemin))?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await saine(page);
    expect(erreurs).toEqual([]);
  });
}

test("du menu à la fiche d'un repas, puis à tous les avis", async ({ page }) => {
  const erreurs = surveiller(page);
  await page.goto(VRAI);
  await page.locator("#menu").getByRole("link", { name: "Poisson braisé entier" }).click();
  await page.locator('[id^="v-plat-"]').filter({ hasText: "Poisson braisé entier" }).getByRole("link", { name: "Tout sur ce repas" }).click();
  await expect(page).toHaveURL(new RegExp(`${VRAI}/[a-z-]+$`));
  await expect(page.getByRole("heading", { level: 1, name: "Poisson braisé entier" })).toBeVisible();
  await expect(page.locator("header").filter({ has: page.locator("h1") })).toContainText(/7\s000\sFCFA/);
  await saine(page);
  await page.goto(VRAI);
  await page.getByRole("tab", { name: "Avis" }).click();
  await page.getByRole("link", { name: /Lire tous les avis/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Avis sur La Braise de Koko");
  await expect(page.getByText(/Recommandé par \d+ clients sur \d+/)).toBeVisible();
  expect(erreurs).toEqual([]);
});

test("un vrai restaurant est lisible par les robots, sans JavaScript", async ({ request }) => {
  for (const robot of ["Googlebot/2.1", "bingbot/2.0", "OAI-SearchBot/1.4", "ChatGPT-User/1.0", "GPTBot/1.4", "ClaudeBot/1.0", "Claude-SearchBot/1.0", "Claude-User/1.0", "PerplexityBot/1.0", "Google-Extended"]) {
    const p = await lire(request, VRAI, `Mozilla/5.0 (compatible; ${robot})`);
    expect(p.statut, robot).toBe(200);
    expect(p.html, robot).toContain("Poisson braisé entier");
  }
  const p = await lire(request, VRAI);
  expect(p.robots).toContain("index, follow");
  expect(p.canonique).toBe(SITE + VRAI);
  expect(p.titre).toBe("La Braise de Koko, Bobo-Dioulasso : menu, prix et avis");
  const r = p.noeuds.find((n) => n["@type"] === "Restaurant")!;
  expect(r.address).toMatchObject({ addressLocality: "Bobo-Dioulasso", addressCountry: "BF" });
  // La note déclarée est celle que le visiteur lit.
  const note = r.aggregateRating as { ratingValue: number; ratingCount: number };
  expect(p.html.replace(/<!-- -->/g, "")).toMatch(new RegExp(`Recommandé par \\d+ clients sur ${note.ratingCount} \\(${note.ratingValue}.%\\)`));
  expect(JSON.stringify(r.hasMenu)).toContain('"priceCurrency":"XOF"');
});

test("un contenu d'exemple reste invisible des moteurs, et n'est jamais déclaré comme vrai", async ({ request }) => {
  for (const chemin of [EXEMPLE, `${EXEMPLE}/avis`, "/", "/restaurants", "/repas", "/commentaires", "/story", "/restaurants/ouagadougou"]) {
    const p = await lire(request, chemin);
    expect(p.robots, chemin).toContain("noindex");
    expect(p.noeuds.filter((n) => ["Restaurant", "MenuItem", "ItemList"].includes(String(n["@type"]))), chemin).toEqual([]);
  }
});

test("le plan du site ne liste que des pages réelles, ouvertes et à leur adresse officielle", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const adresses = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
  expect(adresses).toEqual(expect.arrayContaining([`${SITE}/a-propos`, SITE + VRAI, `${SITE}${VRAI}/avis`, `${SITE}/restaurants/bobo-dioulasso`]));
  expect(new Set(adresses).size).toBe(adresses.length);
  expect(xml).not.toMatch(/verger|terrasse|ouagadougou|salle|compte|equipe/);
  for (const a of adresses) {
    const p = await lire(request, a.replace(SITE, ""));
    expect([a, p.statut, p.canonique, p.robots.startsWith("index")]).toEqual([a, 200, a, true]);
  }
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  expect(robots).not.toMatch(/Disallow: \/\s/);
  // Sans cette balise à l'accueil, Google retire l'accès à Search Console.
  expect(await (await request.get("/")).text()).toContain('name="google-site-verification"');
});

test("les adresses inventées répondent 404 ; l'espace privé reste fermé", async ({ request }) => {
  for (const c of [`${VRAI}/nexiste-pas`, `${VRAI}/avis?page=999`, `${VRAI}/avis?page=abc`, "/r/nexiste-pas/avis", "/restaurants/paris"]) expect((await request.get(c)).status(), c).toBe(404);
  for (const c of ["/compte", "/equipe", "/salle"]) expect((await lire(request, c)).robots, c).toContain("noindex");
});
