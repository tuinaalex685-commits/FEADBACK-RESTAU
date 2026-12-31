import Link from "next/link";
import { bouton } from "@/features/site/base";
import { dateLongue, pluriel } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { IconCoche, IconFleche } from "@/ui/icons";
import { Tete } from "./base";
import type { Espace, Tableau } from "./type";

const R = "/mon-restaurant";

export function Accueil({ e, t }: { e: Espace; t: Tableau }) {
  const etapes: [fait: boolean, nom: string, phrase: string, href: string][] = [
    [e.plats > 0, "Remplir le menu", e.plats ? `${pluriel(e.plats, "plat")} au menu` : "Ajoutez vos plats avec leur prix et leur photo", `${R}/menu`],
    [!!e.photo, "Mettre une photo du restaurant", "C’est la première chose que les clients voient", `${R}/reglages`],
    [e.adresse && e.horaires, "Dire où et quand venir", "L’adresse et les horaires", `${R}/reglages`],
    [e.recompenses > 0, "Proposer un cadeau", "Ce que gagnent les clients qui reviennent", `${R}/cadeaux`],
  ];
  const reste = etapes.filter(([fait]) => !fait).length;
  return (
    <>
      <Tete titre={e.statut !== "suspendu" && (reste || !e.visible) ? "Préparez votre ouverture" : "Bonjour"}>
        {e.visible && <Link href={`/r/${e.slug}`} className={cn(bouton, "bg-azur text-nuit")}>Voir ma page</Link>}
      </Tete>
      <Etat e={e} />
      {reste > 0 && (
        <ol className="mt-8 divide-y divide-filet border-y border-filet">
          {etapes.map(([fait, nom, phrase, href], i) => (
            <li key={nom}>
              <Link href={href} className="group flex min-h-20 items-center gap-4 py-3 no-underline">
                <span aria-hidden className={cn("grid size-11 shrink-0 place-items-center rounded-full font-semibold", fait ? "bg-feuille text-white" : "bg-jaune")}>{fait ? <IconCoche size={22} strokeWidth={2.4} /> : i + 1}</span>
                <span className="min-w-0 flex-1"><span className="block text-[1.15rem] font-medium">{nom}{fait && <span className="sr-only">, c’est fait</span>}</span><span className="block text-taupe">{phrase}</span></span>
                <IconFleche className="shrink-0 transition-transform group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ol>
      )}
      {(e.a_repondre > 0 || e.messages > 0) && (
        <section className="mt-10">
          <h2 className="text-[1.5rem]">Vos clients attendent</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {e.messages > 0 && <Attend href={`${R}/messages`} n={e.messages} mot={e.messages > 1 ? "messages privés à lire" : "message privé à lire"} />}
            {e.a_repondre > 0 && <Attend href={`${R}/avis?a=repondre`} n={e.a_repondre} mot={e.a_repondre > 1 ? "avis sans réponse" : "avis sans réponse"} />}
          </div>
        </section>
      )}
      <Mois t={t} />
    </>
  );
}
const Attend = ({ href, n, mot }: { href: string; n: number; mot: string }) => (
  <Link href={href} className="group flex items-center gap-4 rounded-tuile bg-orange px-5 py-4 text-nuit no-underline"><strong className="chiffres text-[2rem] leading-none font-medium">{n}</strong><span className="flex-1 text-lg">{mot}</span><IconFleche className="transition-transform group-hover:translate-x-1" /></Link>
);

function Etat({ e }: { e: Espace }) {
  const [fond, texte] = {
    en_attente: ["bg-jaune", "Votre page n’est pas encore visible. TablePulse vérifie chaque nouveau restaurant, puis ouvre votre mois d’essai. Préparez votre menu en attendant."],
    essai: ["bg-azur", `Votre page est en ligne. Mois d’essai jusqu’au ${e.fin && dateLongue(e.fin)}.`],
    actif: ["bg-azur", `Votre page est en ligne. Abonnement jusqu’au ${e.fin && dateLongue(e.fin)}.`],
    expire: ["bg-bissap-pale", "Votre période est terminée. Contactez TablePulse pour créer de nouveaux tickets."],
    suspendu: ["bg-bissap-pale", "Votre abonnement est suspendu. Contactez TablePulse."],
  }[e.statut];
  return <p className={cn("max-w-3xl rounded-tuile px-5 py-4 text-[1.08rem]", fond)}>{texte}</p>;
}

/** Seulement ce qui s'est vraiment passé. Une proportion dit toujours sur combien de personnes. */
function Mois({ t }: { t: Tableau }) {
  if (!t.tickets) return <section className="mt-12"><h2 className="text-[1.5rem]">Vos 30 derniers jours</h2><p className="mt-2 max-w-[52ch] text-lg">Vos chiffres apparaîtront ici dès le premier ticket. À la fin d’un repas, créez le ticket de la table et montrez son QR au client.</p></section>;
  const lignes: [string, string][] = [
    ["Tickets créés", String(t.tickets)], ["QR ouverts par les clients", `${t.scannes} sur ${t.tickets}`], ["Avis reçus", String(t.avis)],
    ["Nouveaux clients inscrits", String(t.clients)], ["Clients revenus", String(t.revenus)],
    ...(t.service.nombre ? [["Contents du service", `${t.service.bons} sur ${t.service.nombre}`] as [string, string]] : []),
    ...(t.accueil.nombre ? [["Contents de l’accueil", `${t.accueil.bons} sur ${t.accueil.nombre}`] as [string, string]] : []),
  ];
  return (
    <section className="mt-12 grid gap-x-14 gap-y-10 lg:grid-cols-2">
      <div>
        <h2 className="text-[1.5rem]">Vos 30 derniers jours</h2>
        <dl className="mt-3 divide-y divide-filet border-y border-filet">{lignes.map(([nom, n]) => <div key={nom} className="flex items-baseline justify-between gap-4 py-3"><dt>{nom}</dt><dd className="chiffres text-[1.35rem] font-medium">{n}</dd></div>)}</dl>
      </div>
      {t.plats.length > 0 && (
        <div>
          <h2 className="text-[1.5rem]">Ce qu’on dit de vos plats</h2>
          <ul className="mt-3 divide-y divide-filet border-y border-filet">
            {t.plats.slice(0, 12).map((p) => (
              <li key={p.id} className="py-3">
                <p className="flex items-baseline justify-between gap-4"><span className="font-medium">{p.nom}</span><span className="chiffres shrink-0">{p.bons} sur {p.nombre} ont aimé</span></p>
                <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-azur"><div className="h-full rounded-full bg-bleu" style={{ width: `${(p.bons / p.nombre) * 100}%` }} /></div>
                {p.decus >= 2 && p.decus / p.nombre >= 0.3 && <p className="mt-1.5 font-medium text-bissap">À surveiller&nbsp;: {pluriel(p.decus, "client déçu", "clients déçus")}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
