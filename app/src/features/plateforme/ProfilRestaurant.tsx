import Link from "next/link";
import { ViewTransition } from "react";
import { AVIS_MIN, pourcent } from "@/domain/structure";
import { slugVille } from "@/domain/villes";
import type { Profil } from "@/donnees/lire";
import { Avatar, bouton, titrePage } from "@/features/site/base";
import { etatOuverture, heure, lienItineraire, lienWhatsApp, nomJour, pluriel, prix, telephoneLisible } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { IconBulle, IconFleche, IconGrille, IconItineraire, IconPhoto } from "@/ui/icons";
import { BandeStory } from "./BandeStory";
import { CarteAvis } from "./CarteAvis";
import type { RestaurantCarte } from "./CarteRestaurant";
import { GrilleRepas } from "./GrilleRepas";
import { Onglets } from "./Onglets";

const page = "mx-auto w-full max-w-5xl lg:px-10";

/** Profil public, comme sur les applis de photos : qui c'est, trois chiffres, deux boutons, puis la grille des repas. */
export function ProfilRestaurant({ r, suivant, maintenant }: { r: Profil; suivant?: RestaurantCarte; maintenant: string }) {
  const ouverture = etatOuverture(r.horaires, maintenant);
  const whatsapp = r.whatsapp && lienWhatsApp({ whatsapp: r.whatsapp, nom: r.nom });
  const itineraire = r.lat !== null && r.lng !== null ? lienItineraire({ coordonnees: { lat: r.lat, lng: r.lng } }) : null;
  const plats = r.menu.flatMap((c) => c.plats);
  const credits = plats.filter((p) => p.credit);
  const chiffres = [
    [String(plats.length), "repas"],
    [String(r.nbAvis), "avis"],
    ...(plats.length ? [[prix(Math.min(...plats.map((p) => p.prix))), "le moins cher"]] : []),
  ];
  return (
    <>
      <header className="bg-bleu text-white">
        <div className={cn(page, "grid justify-items-center gap-x-10 gap-y-5 px-5 pt-22 pb-7 text-center lg:grid-cols-[auto_minmax(0,1fr)] lg:justify-items-start lg:pt-24 lg:text-left")}>
          <ViewTransition name={`resto-${r.slug}`} share="morph" default="none"><span className="block self-start rounded-full ring-4 ring-white"><Avatar nom={r.nom} src={r.photo} taille="size-26 text-[2rem] lg:size-40" /></span></ViewTransition>
          <div className="min-w-0">
            <h1 className={cn(titrePage, "break-words")}>{r.nom}</h1>
            <p className="mt-1.5">{r.quartier}, <Link href={`/restaurants/${slugVille(r.ville)}`}>{r.ville}</Link>. {ouverture.texte}.</p>
            <ul className="mt-4 flex justify-center gap-x-8 lg:justify-start">{chiffres.map(([n, nom]) => <li key={nom}><strong className="chiffres block text-[1.25rem] leading-tight font-semibold whitespace-nowrap">{n}</strong> <span className="text-[0.92rem]">{nom}</span></li>)}</ul>
            <p className="mx-auto mt-4 max-w-[46ch] text-[1.05rem] leading-snug lg:mx-0">{r.accroche}</p>
            {r.recommandation.nombre >= AVIS_MIN && <p className="mt-1 font-semibold">Recommandé par {r.recommandation.oui} clients sur {r.recommandation.nombre} ({pourcent(r.recommandation)} %)</p>}
            <div className="mt-5 flex flex-wrap justify-center gap-2.5 lg:justify-start">
              {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={cn(bouton, "min-h-12 bg-jaune text-nuit transition-colors hover:bg-white")}>Écrire sur WhatsApp</a>}
              {itineraire && <a href={itineraire} target="_blank" rel="noopener noreferrer" className={cn(bouton, "min-h-12 bg-white text-nuit transition-colors hover:bg-jaune")}>Itinéraire</a>}
            </div>
          </div>
        </div>
      </header>

      <Onglets onglets={[
        { id: "menu", nom: "Menu", icone: <IconGrille size={20} />, contenu: (
          <div className={cn(page, "pt-6 pb-14")}>
            {r.menu.length === 0 && <p className="px-5 text-lg lg:px-0">Le restaurant prépare son menu. Revenez bientôt.</p>}
            <h2 className="sr-only">Le menu</h2>
            <GrilleRepas className="grid-cols-3 gap-0.5 lg:grid-cols-5 lg:gap-1.5" groupes={r.menu.map((c) => ({ id: c.id, nom: c.nom, repas: c.plats.map((p) => ({ ...p, restaurant: { slug: r.slug, nom: r.nom, photo: r.photo } })) }))} />
          </div>
        ) },
        ...(r.avis.length ? [{ id: "avis", nom: "Avis", icone: <IconBulle size={20} />, contenu: (
          <div className={cn(page, "px-5 pt-6 pb-14")}>
            <div className="mx-auto max-w-2xl">
              <h2 className="text-[1.35rem]">Ça parle à table</h2>
              <p className="mt-1 text-taupe">Chaque avis part du QR d’un ticket servi en salle. Le restaurant peut répondre, il ne peut rien effacer.</p>
              <ul className="mt-2 divide-y divide-filet">{r.avis.map((a) => <li key={a.id}><CarteAvis a={a} maintenant={maintenant} /></li>)}</ul>
              <Link href={`/r/${r.slug}/avis`} className={cn(bouton, "mt-4 bg-nuit text-white transition-colors hover:bg-bleu")}>Lire tous les avis ({r.nbAvis})</Link>
            </div>
          </div>
        ) }] : []),
        ...(r.stories.length ? [{ id: "story", nom: "Story", icone: <IconPhoto size={20} />, contenu: (
          <div className={cn(page, "px-1 pt-6 pb-14")}>
            <h2 className="sr-only">Story Time</h2>
            <BandeStory stories={r.stories} dans={r.slug} className="grid grid-cols-3 gap-1 lg:grid-cols-5 lg:gap-1.5" />
          </div>
        ) }] : []),
        { id: "venir", nom: "Venir", icone: <IconItineraire size={20} />, contenu: (
          <div className={cn(page, "grid gap-x-14 gap-y-9 px-5 pt-7 pb-14 lg:grid-cols-2")}>
            <div>
              <h2 className="text-[1.35rem]">Où nous trouver</h2>
              <p className="mt-2">{r.adresse}</p>
              {r.telephone && <a href={`tel:${r.telephone}`} className="inline-flex min-h-11 items-center">{telephoneLisible(r.telephone)}</a>}
              <p className="mt-2 max-w-[50ch]">{r.description}</p>
              {r.recompenses.length > 0 && (
                <div className="mt-7 rounded-[18px] bg-jaune p-5">
                  <h2 className="text-[1.35rem]">Revenir, ça compte</h2>
                  <p className="mt-1">Chaque repas vérifié rapporte {pluriel(r.points_par_visite, "point")} ici, quel que soit votre avis.</p>
                  <ul className="mt-3 divide-y divide-nuit/25">{r.recompenses.map((x) => <li key={x.id} className="flex items-baseline justify-between gap-5 py-2.5"><span><span className="block font-semibold">{x.nom}</span><span className="block text-[0.95rem] leading-snug">{x.description}</span></span><span className="chiffres shrink-0 font-semibold">{pluriel(x.points, "point")}</span></li>)}</ul>
                </div>
              )}
            </div>
            <div>
              <h2 className="mb-2 text-[1.35rem]">Horaires</h2>
              <dl aria-label="Horaires">
                {[1, 2, 3, 4, 5, 6, 0].map((j) => {
                  const h = r.horaires.find((x) => x.jour === j);
                  return (
                    <div key={j} className={cn("flex min-h-11 items-center justify-between border-b border-filet px-3", j === new Date(maintenant).getUTCDay() && "rounded-[10px] border-0 bg-nuit font-medium text-white")}>
                      <dt className="first-letter:uppercase">{nomJour(j)}</dt>
                      <dd className="chiffres">{!h || "ferme" in h ? "Fermé" : `${heure(h.ouverture)} à ${heure(h.fermeture)}`}</dd>
                    </div>
                  );
                })}
              </dl>
            </div>
            {credits.length > 0 && (
              <details className="text-[0.92rem] text-taupe lg:col-span-2">
                <summary className="inline-flex min-h-11 cursor-pointer items-center underline">Crédits des photos</summary>
                <ul className="mt-2 grid gap-1">{credits.map((p) => <li key={p.id}>{p.nom} : <a href={p.credit!.source} target="_blank" rel="noopener noreferrer">{p.credit!.auteur}</a>, {p.credit!.licence}</li>)}</ul>
              </details>
            )}
          </div>
        ) },
      ]} />

      {suivant && (
        <Link href={`/r/${suivant.slug}`} prefetch className="group block bg-azur no-underline -outline-offset-4">
          <span className={cn(page, "flex items-center gap-4 px-5 py-5")}>
            <ViewTransition name={`resto-${suivant.slug}`} share="morph" default="none"><span className="block shrink-0 rounded-full"><Avatar nom={suivant.nom} src={suivant.photo} taille="size-16" /></span></ViewTransition>
            <span className="min-w-0 flex-1"><span className="block text-[0.92rem] text-taupe">Une autre table</span><span className="block text-[1.2rem] leading-tight font-semibold group-hover:underline">{suivant.nom}</span><span className="block text-[0.95rem]">{suivant.quartier}, {suivant.ville}</span></span>
            <IconFleche size={22} strokeWidth={2} className="shrink-0 transition-transform duration-300 ease-sortie group-hover:translate-x-1.5" />
          </span>
        </Link>
      )}
    </>
  );
}
