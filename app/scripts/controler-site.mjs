// `node scripts/controler-site.mjs [adresse]` : chaque page répond, avec la vraie base. À lancer avant et après une mise en ligne :
// la base de test locale imite l'API de lecture, elle ne la remplace pas. Lecture seule.
const B = (process.argv[2] ?? "http://127.0.0.1:3100").replace(/\/$/, "");
const lire = (u) => fetch(B + u, { redirect: "manual" });
const [resto] = await (await lire("/api/restaurants?q=")).json(), [plat] = await (await lire("/api/repas")).json();
const profil = `/r/${resto.slug}`, fiche = `/r/${plat.restaurant.slug}/${plat.slug}`;
const attendus = {
  200: ["/", "/repas", "/repas/recherche?q=poluet&tri=prix&n=48", "/restaurants", "/restaurants/recherche?q=ouaga", "/commentaires", `/commentaires/recherche?restaurant=${resto.slug}`, "/story", `/story/recherche?restaurant=${resto.slug}`, "/avis", "/credits", "/regles", "/confidentialite", "/a-propos", profil, `${profil}/avis`, fiche, "/compte", "/equipe", "/mon-restaurant/entrer", "/sitemap.xml", "/robots.txt", "/api/repas?max=1500"],
  307: ["/repas?q=poulet", "/restaurants?q=ouaga"], 400: ["/api/repas?max=abc"], 404: ["/r/nexiste-pas", "/restaurants/nulle-part"],
};
for (const lien of new Set((await (await lire("/")).text()).match(/\/restaurants\/[a-z0-9-]+/g))) attendus[200].push(lien);
let fautes = 0;
await Promise.all(Object.entries(attendus).flatMap(([statut, pages]) => pages.map(async (u) => {
  const t = Date.now(), r = await lire(u), corps = await r.text(), ms = Date.now() - t;
  const bon = r.status === Number(statut) && !/\b(supabase|prototype|fictif)\b/i.test(corps.replace(/<script[\s\S]*?<\/script>|<[^>]*>/g, " "));
  if (!bon) fautes++;
  console.log(bon ? "ok   " : "FAUTE", r.status, `${ms} ms`, u);
})));
console.log(fautes ? `${fautes} page(s) en faute` : "Tout répond.");
process.exitCode = fautes ? 1 : 0;
