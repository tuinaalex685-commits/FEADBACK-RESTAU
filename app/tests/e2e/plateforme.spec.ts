import { expect, test } from "@playwright/test";
import { saine, surveiller } from "./outils";

// Déjà entré comme visiteur : le premier écran a son propre contrôle (bienvenue.spec.ts).
test.beforeEach(({ page }) => page.addInitScript(() => sessionStorage.setItem("tp_visiteur", "1")));

for (const chemin of ["/", "/commentaires", "/story", "/repas", "/restaurants", "/avis", "/regles", "/confidentialite", "/credits", "/r/le-verger-de-koulouba", "/r/la-terrasse-de-gounghin", "/r/la-braise-de-koko"]) {
  test(`${chemin} : sans erreur, sans débordement, accessible`, async ({ page }) => {
    const erreurs = surveiller(page);
    expect((await page.goto(chemin))?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    await saine(page);
    expect(erreurs).toEqual([]);
    expect(await page.locator("body").innerText()).not.toMatch(/\b(démo|démonstration|fictif|fictive|exemple|prototype|supabase)\b/i);
  });
}

test("trouver un restaurant par sa ville, puis lire son menu et ses prix", async ({ page }) => {
  await page.goto("/restaurants");
  const liste = page.getByRole("main").getByRole("listitem");
  await expect(liste).toHaveCount(3);
  await page.getByRole("searchbox").fill("bobo");
  await expect(liste).toHaveCount(1);
  // La liste a changé de page, le curseur n'a pas bougé : on continue de taper.
  await expect(page.getByRole("searchbox")).toBeFocused();
  await expect(page.getByRole("searchbox")).toHaveValue("bobo");
  await liste.getByRole("link").click();
  await expect(page).toHaveURL(/\/r\/la-braise-de-koko$/);
  await expect(page.getByRole("heading", { level: 1, name: "La Braise de Koko" })).toBeVisible();
  const poisson = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Poisson braisé entier" }) });
  await expect(poisson).toContainText(/7\s000\sFCFA/);
});

test("chaque restaurant garde ses repas et ses avis ; un plat absent n'a pas de prix", async ({ page }) => {
  await page.goto("/r/la-terrasse-de-gounghin");
  await expect(page.getByText("Poulet bicyclette braisé")).toHaveCount(0);
  await expect(page.getByText("Poisson braisé entier")).toHaveCount(0);
  await expect(page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Rognons sautés aux carottes" }) })).toContainText("Pas aujourd’hui");
  await page.getByRole("tab", { name: "Avis" }).click();
  await expect(page.getByText("La Terrasse de Gounghin répond").first()).toBeVisible();
});

test("une adresse inconnue répond 404", async ({ page }) => {
  expect((await page.goto("/r/nexiste-pas"))?.status()).toBe(404);
});

test("l'accueil présente tous les restaurants, un avis chacun", async ({ page }) => {
  await page.goto("/");
  for (const nom of ["La Braise de Koko", "La Terrasse de Gounghin", "Le Verger de Koulouba"]) {
    await expect(page.getByRole("region", { name: "On va où ?" }).getByRole("link", { name: nom })).toBeVisible();
    await expect(page.getByRole("region", { name: "Ça parle à table" }).getByRole("link", { name: nom })).toBeVisible();
  }
});

test("chercher un repas malgré une faute, puis arriver sur ce repas chez le restaurant", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Chercher un repas" }).click();
  const champ = page.getByRole("searchbox");
  await expect(champ).toBeFocused();
  await champ.fill("brochète");
  const repas = page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("link", { name: /brochettes/i }) });
  await expect(repas.first()).toContainText("La Braise de Koko");
  await repas.first().getByRole("link").click();
  // La photo s'ouvre en plein écran ; le bouton Retour la referme, sans quitter la page.
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(champ).toHaveValue("brochète");
  await repas.first().getByRole("link").click();
  await page.getByRole("dialog").getByRole("link", { name: "Voir le menu du restaurant" }).first().click();
  await expect(page).toHaveURL(/\/r\/la-braise-de-koko#plat-/);
  await expect(page.locator("li[data-vise]")).toBeInViewport();
  await page.goto("/repas");
  await page.getByRole("searchbox").fill("pizza quatre fromages");
  await expect(page.getByText(/Rien au menu/)).toBeVisible();
});

test("les commentaires se lisent par restaurant, et la suite s'ouvre", async ({ page }) => {
  await page.goto("/commentaires");
  const avis = page.getByRole("main").getByRole("article");
  await expect(avis).toHaveCount(12);
  await page.getByRole("link", { name: "Lire la suite" }).click();
  await expect(avis).toHaveCount(24);
  const choix = page.getByRole("combobox", { name: "Choisir un restaurant" }), trouves = page.getByRole("dialog", { name: "Restaurants trouvés" });
  await choix.click();
  await expect(trouves.getByRole("link")).toHaveCount(3);
  await choix.fill("terasse");
  await expect(trouves.getByRole("link")).toHaveCount(1);
  await trouves.getByRole("link", { name: /La Terrasse de Gounghin/ }).click();
  await expect(page).toHaveURL(/restaurant=la-terrasse-de-gounghin/);
  await expect(avis).toHaveCount(8);
  await expect(avis.getByRole("link", { name: "La Braise de Koko" })).toHaveCount(0);
  await page.getByRole("link", { name: /Revenir à tous les restaurants/ }).click();
  await expect(avis).toHaveCount(12);
  await page.goto("/commentaires?restaurant=%27%3Bdrop&n=-5");
  await expect(avis).toHaveCount(12);
});

test("les repas : la suite, le tri par prix et la recherche vivent dans l'adresse", async ({ page }) => {
  await page.goto("/repas");
  const repas = page.getByRole("main").getByRole("listitem").filter({ hasText: /FCFA|Pas aujourd’hui/ });
  await expect(repas).toHaveCount(24);
  await page.getByRole("link", { name: "Voir d’autres repas" }).click();
  await expect(page).toHaveURL(/n=48/);
  await expect.poll(() => repas.count()).toBeGreaterThan(24);
  await page.getByRole("link", { name: "Les moins chers d’abord" }).click();
  await expect(page).toHaveURL(/tri=prix/);
  await page.getByRole("searchbox").fill("poluet");
  await expect(page).toHaveURL(/q=poluet&tri=prix|tri=prix&q=poluet/);
  await expect(repas.first()).toContainText(/poulet/i);
  // La loupe du menu, depuis cette page même, repart sur une nouvelle recherche.
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await expect(page.getByRole("searchbox")).toBeFocused();
  await page.goto("/repas?ville=bobo-dioulasso&q=poluet&tri=prix");
  await expect(page.getByRole("status").first()).toContainText("à Bobo-Dioulasso");
  await page.getByRole("link", { name: "Toutes les villes" }).click();
  await expect(page).toHaveURL(/\/repas\/recherche\?q=poluet&tri=prix$/);
  // Une adresse partagée redonne la même page ; une adresse trafiquée ne casse rien.
  await page.reload();
  await expect(repas.first()).toContainText(/poulet/i);
  expect((await page.goto("/repas?q=%25%27%22%3B--&tri=x&n=99999999"))?.status()).toBe(200);
});

test("les adresses de recherche refusent les demandes invalides et ne livrent rien de privé", async ({ request }) => {
  for (const c of ["/api/repas?max=abc", "/api/repas?max=-1", "/api/repas?ville=..%2F..", "/api/repas?ville=a%27%20or%201"]) expect((await request.get(c)).status(), c).toBe(400);
  const repas = await (await request.get("/api/repas?ville=ouagadougou&max=1500")).json();
  expect(repas.length).toBeGreaterThan(0);
  expect(repas.length).toBeLessThanOrEqual(6);
  for (const p of repas) expect([p.restaurant.ville, p.prix <= 1500, p.disponible]).toEqual(["Ouagadougou", true, true]);
  const noms = await (await request.get("/api/restaurants?q=koko")).json();
  expect(noms).toEqual([{ slug: "la-braise-de-koko", nom: "La Braise de Koko", ville: "Bobo-Dioulasso" }]);
  expect((await request.get(`/api/restaurants?q=${"a".repeat(5000)}`)).status()).toBeLessThan(500);
});

test("le guide de l'accueil dit quand la connexion coupe, et reprend", async ({ page }) => {
  await page.goto("/");
  const guide = page.getByRole("region", { name: /Deux questions/ });
  await page.route("**/api/repas*", (r) => r.abort());
  await guide.getByRole("button", { name: /Partout/ }).click();
  await guide.getByRole("button", { name: /Peu importe/ }).click();
  await expect(guide.getByRole("alert")).toContainText("La connexion a coupé");
  await page.unroute("**/api/repas*");
  await guide.getByRole("button", { name: "Réessayer" }).click();
  await expect(guide.getByRole("listitem").filter({ hasText: "FCFA" })).toHaveCount(6);
});

test("Story Time : une photo par écran, on glisse, on aime, et c'est gardé", async ({ page }) => {
  await page.goto("/story");
  const photos = page.getByRole("list", { name: "Photos des clients" }), vues = photos.getByRole("listitem");
  await expect(vues.first()).toBeInViewport({ ratio: 0.9 });
  await photos.focus();
  await page.keyboard.press("ArrowDown");
  await expect(vues.nth(1)).toBeInViewport({ ratio: 0.9 });
  const coeur = vues.nth(1).getByRole("button", { name: /J’aime/ });
  await coeur.click();
  await expect(coeur).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(coeur).toHaveAttribute("aria-pressed", "true");
});

test("une photo touchée sur l'accueil s'ouvre dans Story Time", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("region", { name: "#StoryTime" }).getByRole("listitem").nth(2).getByRole("link").click();
  await expect(page).toHaveURL(/\/story\/recherche\?photo=/);
  const id = new URL(page.url()).searchParams.get("photo");
  await expect(page.locator(`[id="v-story-${id}"]`)).toBeInViewport({ ratio: 0.9 });
});

test("le guide de l'accueil trouve un plat selon la ville et le budget", async ({ page }) => {
  await page.goto("/");
  const guide = page.getByRole("region", { name: /Deux questions/ });
  await guide.getByRole("button", { name: /Ouagadougou/ }).click();
  await guide.getByRole("button", { name: /1\s500 FCFA au plus/ }).click();
  await expect(guide.getByRole("heading", { name: /pour vous à Ouagadougou/ })).toBeFocused();
  await expect(guide.getByText("La Braise de Koko")).toHaveCount(0);
  await guide.getByRole("listitem").filter({ hasText: "FCFA" }).first().getByRole("link").click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("la recherche de l'accueil arrive sur les repas trouvés", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox").fill("alloco");
  await page.getByRole("button", { name: "Chercher", exact: true }).click();
  await expect(page).toHaveURL(/\/repas\/recherche\?q=alloco/);
  await expect(page.getByRole("searchbox")).toHaveValue("alloco");
  await expect(page.getByRole("main").getByRole("link", { name: /alloco/i }).first()).toBeVisible();
});

test("essayer de donner son avis, sans rien publier", async ({ page }) => {
  await page.goto("/avis");
  await page.getByRole("button", { name: "J’ai mon ticket" }).click();
  await page.getByRole("button", { name: "C’est scanné" }).click();
  await expect(page.getByText("rien n’est publié")).toBeVisible();
  await page.getByRole("button", { name: "Excellent" }).click();
  await expect(page.getByRole("heading", { name: "Voilà, c’est tout" })).toBeFocused();
  await saine(page);
});
