import type { Metadata } from "next";
import Link from "next/link";
import { tourDeRole, unParRestaurant } from "@/domain/equite";
import { organisation, site } from "@/domain/structure";
import { parVille } from "@/domain/villes";
import { lireAvis, lireStories, listerRepas, listerRestaurants } from "@/donnees/lire";
import { BandeStory } from "@/features/plateforme/BandeStory";
import { CarteAvis } from "@/features/plateforme/CarteAvis";
import { CarteRestaurant, enCarte } from "@/features/plateforme/CarteRestaurant";
import { Guide } from "@/features/plateforme/Guide";
import { Structure } from "@/features/plateforme/Structure";
import { Vitrine, type PlatVitrine } from "@/features/plateforme/Vitrine";
import { action, cadre, Disque, grand, titrePage } from "@/features/site/base";
import { prix } from "@/features/site/format";
import { absolu, fiche, toutReel } from "@/site";
import { cn } from "@/ui/cn";
import { IconLoupe } from "@/ui/icons";

export const dynamic = "force-dynamic";
const section = "py-12 lg:py-16";
const entete = "flex flex-wrap items-end justify-between gap-x-8 gap-y-4";

export async function generateMetadata(): Promise<Metadata> {
  return fiche({ titre: "TablePulse : restaurants du Burkina Faso, menus, prix et avis vérifiés", description: "Où manger à Ouagadougou et au Burkina Faso ? Les menus, les prix en francs CFA et les avis de clients qui ont vraiment mangé sur place.", chemin: "/", indexer: toutReel(await listerRestaurants()) });
}

export default async function Page() {
  const maintenant = new Date().toISOString();
  const [tous, repas, avis, stories] = await Promise.all([listerRestaurants(), listerRepas(), lireAvis({ limite: 30 }), lireStories({ limite: 30 })]);
  // Du plus cher au moins cher : l'avis d'une table parle d'abord du plat principal, pas de l'accompagnement.
  const enPhoto = repas.filter((p) => p.photo && p.disponible).sort((a, b) => b.prix - a.prix);
  // Chaque restaurant montre un plat, avec l'avis d'un client qui a aimé ce plat précis quand il y en a un.
  const vitrine = tourDeRole(tous, maintenant, 4).flatMap((r): PlatVitrine[] => {
    const ici = enPhoto.filter((p) => p.restaurant.slug === r.slug);
    const a = avis.find((x) => x.restaurant.slug === r.slug && x.commentaire.length < 150 && x.plats.some((c) => (c.note ?? 0) >= 4 && ici.some((p) => p.slug === c.slug)));
    const p = ici.find((x) => a?.plats.some((c) => c.slug === x.slug && (c.note ?? 0) >= 4)) ?? ici[0];
    return p ? [{ href: `/r/${r.slug}/${p.slug}`, nom: p.nom, prix: prix(p.prix), photo: p.photo!, chez: `${r.nom}, ${r.ville}`, avis: a && { nom: a.nom, avatar: a.avatar, texte: a.commentaire } }] : [];
  });
  return (
    <>
      <Structure noeuds={[organisation(absolu), site(absolu)]} />
      <header className="overflow-clip bg-jaune text-nuit">
        <div className={cn(cadre, "grid items-center gap-x-14 gap-y-8 pt-22 pb-9 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:pt-24 lg:pb-10")}>
          <div className="min-w-0">
            <h1 className={cn(titrePage, "max-w-[15ch]")}>Voyez le plat avant de choisir le restaurant</h1>
            <p className="mt-4 max-w-[42ch] text-[1.08rem] leading-relaxed">Les photos, les prix en francs CFA et les avis de clients servis en salle, au Burkina Faso.</p>
            <form action="/repas" role="search" className="relative mt-5 max-w-lg">
              <label htmlFor="envie" className="sr-only">Une envie de quoi ?</label>
              <IconLoupe size={22} strokeWidth={2.2} className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2" />
              <input id="envie" name="q" type="search" enterKeyHint="search" autoComplete="off" maxLength={60} placeholder="Poulet, tô, alloco…" className="h-15 w-full rounded-full bg-white pr-34 pl-13 text-lg placeholder:text-taupe" />
              <button type="submit" className="absolute top-1.5 right-1.5 h-12 cursor-pointer rounded-full bg-nuit px-6 font-medium text-white transition-colors hover:bg-bleu active:scale-95">Chercher</button>
            </form>
            {tous.length > 0 && <p className="mt-3 flex flex-wrap items-center gap-x-4">Ou par ville : {parVille(tous).map((v) => <Link key={v.slug} href={`/restaurants/${v.slug}`} className="inline-flex min-h-11 items-center font-semibold">{v.nom}</Link>)}</p>}
          </div>
          {vitrine.length > 0 && <Vitrine plats={vitrine} />}
        </div>
      </header>

      {repas.length > 0 && <Guide repas={repas} />}

      <section aria-labelledby="t-restos" className={cn("bg-azur", section)}>
        <div className={cadre}>
          <div className={entete}>
            <div><h2 id="t-restos" className={grand}>On va où ?</h2><p className="mt-2">{tous.length ? "Entrez, regardez les assiettes, lisez les avis." : "Les premières tables arrivent bientôt."}</p></div>
            {tous.length > 0 && <Link href="/restaurants" className={cn(action, "bg-bleu text-white")}>Voir les restaurants<Disque /></Link>}
          </div>
          <ul className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{tourDeRole(tous, maintenant, 6).map((r) => <li key={r.id}><CarteRestaurant r={enCarte(r, maintenant)} /></li>)}</ul>
        </div>
      </section>

      {stories.length > 0 && (
        <section aria-labelledby="t-story" className={cn("overflow-clip bg-nuit text-white", section)}>
          <div className={cn(cadre, entete)}>
            <div><h2 id="t-story" className={grand}>#StoryTime</h2><p className="mt-2">Des photos prises à table. Glissez, aimez, allez-y manger.</p></div>
            <Link href="/story" className={cn(action, "bg-white text-nuit")}>Voir les photos<Disque /></Link>
          </div>
          <BandeStory stories={unParRestaurant(stories, 10)} className="mt-7 flex snap-x scroll-px-5 gap-2.5 overflow-x-auto px-5 [scrollbar-width:none] lg:scroll-px-[max(2.5rem,calc((100vw-75rem)/2))] lg:px-[max(2.5rem,calc((100vw-75rem)/2))] [&>li]:w-40 [&>li]:shrink-0 [&>li]:snap-start lg:[&>li]:w-50" />
        </section>
      )}

      {avis.length > 0 && (
        <section aria-labelledby="t-avis" className={cn("bg-jaune", section)}>
          <div className={cadre}>
            <div className={entete}>
              <div><h2 id="t-avis" className={grand}>Ça parle à table</h2><p className="mt-2">Chaque avis part du QR d’un ticket servi en salle.</p></div>
              <Link href="/commentaires" className={cn(action, "bg-nuit text-white [--color-jaune:var(--color-orange)]")}>Lire les commentaires<Disque /></Link>
            </div>
            <ul className="mt-7 grid items-start gap-5 lg:grid-cols-3">{unParRestaurant(avis, 3).map((a) => <li key={a.id} className="rounded-[18px] bg-white px-4"><CarteAvis a={a} maintenant={maintenant} situer /></li>)}</ul>
          </div>
        </section>
      )}

      <div className="grid lg:grid-cols-2">
        {([
          ["Vous venez de manger ?", "Le QR de votre ticket ouvre votre avis. Un mot par plat suffit, sans créer de compte.", "/avis", "Essayer en trois gestes", "bg-bleu text-white", "bg-white text-nuit"],
          ["Vous tenez un restaurant ?", "Une page à votre nom : votre menu, vos prix, vos photos, et les avis de clients qui ont mangé chez vous.", "/a-propos", "Comprendre TablePulse", "bg-orange text-nuit", "bg-nuit text-white"],
        ] as const).map(([titre, texte, href, libelle, fond, teinte]) => (
          <section key={href} className={cn("flex flex-col items-start px-5 py-12 lg:px-14 lg:py-16", fond)}>
            <h2 className={grand}>{titre}</h2>
            <p className="mt-3 mb-6 max-w-[40ch] text-[1.05rem]">{texte}</p>
            <Link href={href} className={cn(action, "mt-auto", teinte)}>{libelle}<Disque /></Link>
          </section>
        ))}
      </div>
    </>
  );
}
