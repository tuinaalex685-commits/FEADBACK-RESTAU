import { motDe } from "@/domain/appreciations";
import type { PlatMenu, Profil } from "@/donnees/lire";
import { Avatar, bouton, cadre, Photo, VisiteVerifiee } from "@/features/site/base";
import { etatOuverture, heure, ilYa, lienItineraire, lienWhatsApp, nomJour, pluriel, prix, telephoneLisible } from "@/features/site/format";
import { cn } from "@/ui/cn";

const grand = "titre-pub text-[clamp(2.7rem,10vw,6rem)] leading-[0.9]";

/** Profil public : le menu et les prix d'abord (D-33), puis ce qu'en disent les clients, puis comment venir. */
export function ProfilRestaurant({ r, maintenant }: { r: Profil; maintenant: string }) {
  const ouverture = etatOuverture(r.horaires, maintenant);
  const whatsapp = r.whatsapp && lienWhatsApp({ whatsapp: r.whatsapp, nom: r.nom });
  const itineraire = r.lat !== null && r.lng !== null ? lienItineraire({ coordonnees: { lat: r.lat, lng: r.lng } }) : null;
  const rubriques = [["#menu", "Menu et prix"], r.avis.length && ["#avis", "Avis"], r.stories.length && ["#story", "Story Time"], ["#venir", "Venir"]].filter((x): x is string[] => !!x);
  const credits = r.menu.flatMap((c) => c.plats).filter((p) => p.credit);
  return (
    <>
      <header className="bg-bleu text-white">
        <div className={cn(cadre, "grid items-center gap-x-14 gap-y-8 pt-24 pb-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:pt-36 lg:pb-18")}>
          <div>
            <h1 className="titre-pub text-[clamp(2.9rem,12vw,6.2rem)] leading-[0.88] break-words">{r.nom}</h1>
            <p className="mt-5 max-w-[32ch] text-xl leading-snug font-semibold">{r.accroche}</p>
            <p className="mt-4 text-lg font-semibold">{r.quartier}, {r.ville}. {ouverture.texte}.</p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <a href="#menu" className={cn(bouton, "bg-jaune text-nuit")}>Voir le menu</a>
              {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-white text-nuit")}>Écrire sur WhatsApp</a>}
            </div>
          </div>
          {r.photo && <span className="relative block aspect-[4/3] overflow-hidden rounded-bloc bg-nuit max-lg:order-first"><Photo src={r.photo} alt="" sizes="(min-width: 1024px) 490px, 92vw" priority /></span>}
        </div>
      </header>

      <nav aria-label="Rubriques du restaurant" className="sticky top-0 z-30 border-b border-filet bg-white">
        <ul className={cn(cadre, "flex gap-1 overflow-x-auto py-2 [scrollbar-width:none]")}>
          {rubriques.map(([href, nom]) => <li key={href} className="shrink-0"><a href={href} className="inline-flex min-h-11 items-center rounded-full px-4 font-bold no-underline transition-colors hover:bg-azur active:bg-jaune">{nom}</a></li>)}
        </ul>
      </nav>

      <section id="menu" aria-labelledby="t-menu" className={cn(cadre, "scroll-mt-16 py-14 lg:py-20")}>
        <h2 id="t-menu" className={grand}>Le menu</h2>
        {r.menu.length === 0 && <p className="mt-6 text-xl font-semibold">Le restaurant prépare son menu. Revenez bientôt.</p>}
        {r.menu.map((c) => (
          <section key={c.id} aria-label={c.nom} className="mt-12 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-x-12">
            <h3 className="mb-3 text-[1.9rem] lg:sticky lg:top-24 lg:self-start">{c.nom}</h3>
            <ul className="divide-y divide-filet border-y border-filet">{c.plats.map((p) => <LignePlat key={p.id} p={p} />)}</ul>
          </section>
        ))}
      </section>

      {r.recompenses.length > 0 && (
        <section aria-labelledby="t-fidelite" className="bg-orange py-14 text-nuit lg:py-20">
          <div className={cn(cadre, "grid gap-x-16 gap-y-8 lg:grid-cols-2")}>
            <div>
              <h2 id="t-fidelite" className={grand}>Revenir, ça compte</h2>
              <p className="mt-5 max-w-[36ch] text-xl leading-snug font-semibold">Chaque repas vérifié rapporte {pluriel(r.points_par_visite, "point")} ici, quel que soit votre avis.</p>
            </div>
            <ul className="divide-y-2 divide-nuit border-y-2 border-nuit lg:self-end">
              {r.recompenses.map((x) => (
                <li key={x.id} className="flex items-baseline justify-between gap-5 py-4">
                  <span><span className="block text-[1.35rem] leading-tight font-extrabold">{x.nom}</span><span className="block">{x.description}</span></span>
                  <span className="chiffres shrink-0 text-lg font-extrabold">{pluriel(x.points, "point")}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {r.avis.length > 0 && (
        <section id="avis" aria-labelledby="t-avis" className="scroll-mt-14 bg-jaune py-14 lg:py-20">
          <div className={cn(cadre, "grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]")}>
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 id="t-avis" className={grand}>Ça parle à table</h2>
              <p className="mt-5 max-w-[34ch] text-xl leading-snug font-semibold">Chaque avis part du QR d’un ticket servi en salle. Le restaurant peut répondre, il ne peut rien effacer.</p>
            </div>
            <ul className="grid gap-3">
              {r.avis.map((a) => (
                <li key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 rounded-[1.75rem] bg-white px-4 py-6 sm:px-6">
                  <Avatar nom={a.nom} src={a.avatar} />
                  <div className="min-w-0">
                    <p className="leading-snug font-extrabold">{a.nom}</p>
                    <p className="flex flex-wrap gap-x-2.5 text-[0.88rem]"><VisiteVerifiee /><time dateTime={a.cree_le} className="text-taupe">{ilYa(a.cree_le, maintenant)}</time></p>
                    <p className="mt-2.5 text-[1.15rem] leading-relaxed break-words">{a.commentaire}</p>
                    <ul className="mt-3 flex flex-wrap gap-1.5">
                      {a.plats.map((p) => <li key={p.nom} className="inline-flex min-h-9 flex-wrap items-center gap-x-1.5 rounded-full bg-azur px-3.5 py-1 text-[0.92rem] leading-tight">{p.nom}{p.note && <strong>{motDe(p.note)}</strong>}</li>)}
                    </ul>
                    {a.reponse && <div className="mt-4 rounded-2xl bg-azur p-4"><p className="text-[0.92rem] font-extrabold">{r.nom} répond</p><p className="mt-1">{a.reponse}</p></div>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {r.stories.length > 0 && (
        <section id="story" aria-labelledby="t-story" className="scroll-mt-14 overflow-clip bg-nuit py-14 text-white lg:py-20">
          <h2 id="t-story" className={cn(cadre, grand)}>#StoryTime</h2>
          <ul tabIndex={0} aria-label="Photos des clients" className="mt-8 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] lg:gap-4 lg:px-[max(2rem,calc((100vw-68rem)/2))]">
            {r.stories.map((s) => (
              <li key={s.id} className="shrink-0 snap-start">
                <span className="relative block h-88 overflow-hidden rounded-[1.75rem] bg-bleu lg:h-105" style={{ aspectRatio: s.largeur / s.hauteur }}><Photo src={s.src} alt={`Photo de ${s.nom} : ${s.legende}`} sizes="(min-width: 1024px) 630px, 530px" /></span>
                <p className="mt-3 w-0 min-w-full leading-snug"><strong>{s.nom}</strong><br />{s.legende}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="venir" aria-labelledby="t-venir" className={cn(cadre, "grid scroll-mt-14 gap-x-16 gap-y-10 py-14 lg:grid-cols-2 lg:py-20")}>
        <div>
          <h2 id="t-venir" className={grand}>Venir</h2>
          <p className="mt-5 max-w-[44ch] text-lg">{r.description}</p>
          <p className="mt-5 text-xl leading-snug font-semibold">{r.adresse}</p>
          {r.telephone && <a href={`tel:${r.telephone}`} className="mt-1 inline-flex min-h-11 items-center text-lg">{telephoneLisible(r.telephone)}</a>}
          {itineraire && <p className="mt-5"><a href={itineraire} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-nuit text-white")}>Ouvrir l’itinéraire</a></p>}
        </div>
        <dl aria-label="Horaires">
          {[1, 2, 3, 4, 5, 6, 0].map((j) => {
            const h = r.horaires.find((x) => x.jour === j);
            return (
              <div key={j} className={cn("flex min-h-12 items-center justify-between rounded-full px-5 text-lg", j === new Date(maintenant).getUTCDay() && "bg-jaune font-extrabold")}>
                <dt className="first-letter:uppercase">{nomJour(j)}</dt>
                <dd className="chiffres">{!h || "ferme" in h ? "Fermé" : `${heure(h.ouverture)} à ${heure(h.fermeture)}`}</dd>
              </div>
            );
          })}
        </dl>
        {credits.length > 0 && (
          <details className="text-[0.92rem] text-taupe lg:col-span-2">
            <summary className="inline-flex min-h-11 cursor-pointer items-center underline">Crédits des photos</summary>
            <ul className="mt-2 grid gap-1">{credits.map((p) => <li key={p.id}>{p.nom} : <a href={p.credit!.source} target="_blank" rel="noopener noreferrer">{p.credit!.auteur}</a>, {p.credit!.licence}</li>)}</ul>
          </details>
        )}
      </section>
    </>
  );
}

/** Une ligne de menu : le prix se lit d'un coup d'œil, toujours au même endroit. */
function LignePlat({ p }: { p: PlatMenu }) {
  return (
    <li className={cn("flex items-center gap-4 py-4 lg:gap-6 lg:py-5", !p.disponible && "text-taupe")}>
      {p.photo && <span className={cn("relative size-22 shrink-0 overflow-hidden rounded-3xl bg-azur lg:h-28 lg:w-36", !p.disponible && "grayscale")}><Photo src={p.photo} alt="" sizes="144px" /></span>}
      <div className="min-w-0 flex-1 lg:flex lg:items-baseline lg:justify-between lg:gap-8">
        <div className="min-w-0">
          <h4 className="text-[1.3rem] leading-tight lg:text-[1.6rem]">{p.nom}</h4>
          <p className="mt-1 leading-snug text-taupe">{p.description}</p>
          {p.aime && p.aime.nombre > 0 && <p className="mt-1 text-[0.95rem] font-semibold">Aimé par {p.aime.bons} clients sur {p.aime.nombre}</p>}
        </div>
        <p className="chiffres mt-1.5 shrink-0 text-[1.2rem] font-extrabold lg:mt-0 lg:text-[1.6rem]">{p.disponible ? prix(p.prix) : "Pas aujourd’hui"}</p>
      </div>
    </li>
  );
}
