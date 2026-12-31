import Link from "next/link";
import { Tete, Vide } from "@/features/espace/base";
import { dateCourte, pluriel } from "@/features/site/format";
import { IconFleche } from "@/ui/icons";
import { Activite } from "./Activite";
import { puce, sousTitre } from "./base";
import { ChoixVille } from "./ChoixVille";
import { Inviter } from "./Inviter";
import type { Attentes, Mesure, Tableau } from "./type";

const A = "/administration";
const MESURES: [Mesure, string][] = [["ticket", "Tickets créés"], ["scan", "QR ouverts"], ["avis", "Avis reçus"], ["client", "Nouveaux clients"], ["visite", "Visites gardées sur un compte"], ["cadeau_utilise", "Cadeaux remis"], ["restaurant", "Nouveaux restaurants"]];
const nombre = (n: number) => n.toLocaleString("fr-FR");

export function Accueil({ t, attentes, ville, lien }: { t: Tableau; attentes: Attentes; ville: string; lien: string }) {
  const q = (j: number) => `${A}?${new URLSearchParams({ jours: String(j), ...(ville && { ville }) })}`;
  return (
    <>
      <Tete titre="Tableau de bord" />
      <AFaire t={t} attentes={attentes} />
      {t.parcours.inscrits === 0 && !ville ? <p className="mt-10 max-w-[52ch] text-lg">Aucun restaurant ne s’est encore inscrit. Vos chiffres apparaîtront ici dès le premier.</p> : (
        <>
          <div className="mt-12 flex flex-wrap items-center justify-between gap-3">
            <h2 className={sousTitre}>Ce qui s’est passé</h2>
            <div className="flex flex-wrap items-center gap-2">
              <nav aria-label="Période" className="flex rounded-full bg-azur">{[7, 30, 90].map((j) => <Link key={j} href={q(j)} scroll={false} aria-current={j === t.jours ? "page" : undefined} className={puce}>{j}&nbsp;jours</Link>)}</nav>
              <ChoixVille base={A} autres={{ jours: String(t.jours) }} ville={ville} villes={t.choix_villes} />
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-tuile border border-filet bg-filet md:grid-cols-4">
            {MESURES.map(([k, nom]) => {
              const { n, avant } = t.mesures[k] ?? { n: 0, avant: 0 };
              return <div key={k} className="flex flex-col bg-white p-4 first:col-span-2 md:first:col-span-1 md:last:col-span-2 lg:p-5"><dt className="flex-1 leading-snug text-taupe">{nom}</dt><dd><span className="chiffres mt-1 block text-[2.1rem] leading-tight font-medium">{nombre(n)}</span><Ecart n={n} avant={avant} jours={t.jours} /></dd></div>;
            })}
          </dl>
          <Activite points={t.courbe} semaine={t.jours === 90} />
          <div className="mt-12 grid gap-x-14 gap-y-12 lg:grid-cols-2">
            <Parcours p={t.parcours} />
            {t.villes.length > 0 && <Villes t={t} />}
          </div>
        </>
      )}
      <Inviter lien={lien} />
    </>
  );
}

/** Une différence en nombre, jamais en pourcentage : « +200 % » pour deux tickets de plus tromperait. */
const Ecart = ({ n, avant, jours }: { n: number; avant: number; jours: number }) => (
  <span className="text-[0.95rem] text-taupe">{n === avant ? "Comme" : `${nombre(Math.abs(n - avant))} de ${n > avant ? "plus" : "moins"} que`} les {jours} jours d’avant</span>
);

function AFaire({ t, attentes }: { t: Tableau; attentes: Attentes }) {
  const rien = !attentes.a_activer && !attentes.signalements && !t.finissent.length;
  return (
    <section>
      <h2 className={sousTitre}>À faire</h2>
      <div className="mt-3">
        {rien ? <Vide>Rien n’attend pour le moment.</Vide> : (
          <div className="grid gap-2 md:grid-cols-2">
            {attentes.a_activer > 0 && <Attend href={`${A}/restaurants?etat=en_attente`} n={attentes.a_activer} mot={attentes.a_activer > 1 ? "restaurants à activer" : "restaurant à activer"} />}
            {attentes.signalements > 0 && <Attend href={`${A}/avis`} n={attentes.signalements} mot={attentes.signalements > 1 ? "contenus signalés à trancher" : "contenu signalé à trancher"} />}
          </div>
        )}
        {t.finissent.length > 0 && (
          <div className="mt-6">
            <h3 className="text-[1.15rem] font-medium">Se terminent dans les 7 jours</h3>
            <ul className="mt-2 divide-y divide-filet border-y border-filet">
              {t.finissent.map((f) => <li key={f.id}><Link href={`${A}/restaurants/${f.id}`} className="flex min-h-14 items-center justify-between gap-4 py-2 no-underline"><span className="min-w-0 font-medium break-words">{f.nom}</span><span className="shrink-0 text-taupe">{f.statut === "essai" ? "Essai" : "Abonnement"} jusqu’au {dateCourte(f.fin)}</span></Link></li>)}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
const Attend = ({ href, n, mot }: { href: string; n: number; mot: string }) => (
  <Link href={href} className="group flex items-center gap-4 rounded-tuile bg-orange px-5 py-4 text-nuit no-underline"><strong className="chiffres text-[2rem] leading-none font-medium">{n}</strong><span className="flex-1 text-lg">{mot}</span><IconFleche className="shrink-0 transition-transform group-hover:translate-x-1" /></Link>
);

/** Où les restaurants s'arrêtent, de l'inscription à l'abonnement. */
function Parcours({ p }: { p: Tableau["parcours"] }) {
  const etapes: [string, number][] = [["Inscrits", p.inscrits], ["Menu commencé", p.menu], ["Page ouverte", p.ouverts], ["Premier ticket créé", p.ticket], ["Ont payé un abonnement", p.abonnes]];
  return (
    <section>
      <h2 className={sousTitre}>Où en sont vos restaurants</h2>
      <p className="mt-1 text-taupe">Depuis le début.</p>
      <ol className="mt-3 divide-y divide-filet border-y border-filet">
        {etapes.map(([nom, n]) => (
          <li key={nom} className="py-3">
            <p className="flex items-baseline justify-between gap-4"><span>{nom}</span><span className="chiffres text-[1.2rem] font-medium">{nombre(n)}</span></p>
            <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-azur"><div className="h-full rounded-full bg-bleu" style={{ width: `${p.inscrits ? (n / p.inscrits) * 100 : 0}%` }} /></div>
          </li>
        ))}
      </ol>
    </section>
  );
}
function Villes({ t }: { t: Tableau }) {
  return (
    <section>
      <h2 className={sousTitre}>Par ville</h2>
      <p className="mt-1 text-taupe">Tickets et avis des {t.jours} derniers jours.</p>
      <ul className="mt-3 divide-y divide-filet border-y border-filet">
        {t.villes.map((v) => <li key={v.slug}><Link href={`${A}/restaurants?ville=${v.slug}`} className="block py-3 no-underline"><span className="block text-[1.1rem] font-medium">{v.nom}</span><span className="chiffres text-taupe">{pluriel(v.restaurants, "restaurant")}, {pluriel(v.tickets, "ticket")}, {pluriel(v.avis, "avis", "avis")}</span></Link></li>)}
      </ul>
    </section>
  );
}
