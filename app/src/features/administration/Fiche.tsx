import Link from "next/link";
import { Avatar, bouton } from "@/features/site/base";
import { dateLongue, lienWhatsApp, pluriel, prix, telephoneLisible } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { IconFleche, IconWhatsApp } from "@/ui/icons";
import { Etat, sousTitre } from "./base";
import { Gerer, Note } from "./Gerer";
import type { Fiche as F } from "./type";

const PHRASES: Record<F["statut"], (r: F) => string> = {
  en_attente: () => "Sa page n’est pas encore visible. Regardez son menu et ses coordonnées, puis ouvrez son mois d’essai.",
  essai: (r) => `Mois d’essai jusqu’au ${dateLongue(r.fin!)}.`,
  actif: (r) => `Abonnement jusqu’au ${dateLongue(r.fin!)}.`,
  expire: (r) => `Terminé${r.fin ? ` depuis le ${dateLongue(r.fin)}` : ""}. Sa page reste visible, mais il ne peut plus créer de tickets.`,
  suspendu: () => "Sa page n’est plus sur le site et il ne peut plus créer de tickets. Rien n’est effacé.",
};

export function Fiche({ r, aujourdhui }: { r: F; aujourdhui: string }) {
  const numero = r.whatsapp ?? r.telephone;
  const faits: [string, string][] = [
    ["Tickets en 30 jours", String(r.tickets)], ["Dernier ticket", r.dernier_ticket ? dateLongue(r.dernier_ticket) : "Aucun"], ["Avis en 30 jours", String(r.avis)], ["Clients inscrits", String(r.clients)],
    ["Plats au menu", r.plats ? `${r.plats}, dont ${r.plats_photo} avec photo` : "Aucun"], ["Adresse", r.adresse || "Pas encore donnée"], ["Horaires", r.horaires ? "Remplis" : "Pas encore donnés"], ["Place sur la carte", r.position ? "Donnée" : "Pas encore donnée"],
    ["Inscrit le", dateLongue(r.le)], ["Payé en tout", prix(r.paye)],
  ];
  return (
    <>
      <Link href="/administration/restaurants" className="-ml-1 inline-flex min-h-11 items-center gap-2 font-medium no-underline"><IconFleche className="rotate-180" />Restaurants</Link>
      <header className="mt-3 flex items-center gap-4">
        <Avatar nom={r.nom} src={r.photo} taille="size-16" />
        <div className="min-w-0"><h1 className="titre-pub text-[clamp(1.7rem,6vw,2.4rem)] leading-tight break-words">{r.nom}</h1><p className="text-taupe">{[r.quartier, r.ville].filter(Boolean).join(", ")}</p></div>
      </header>
      <div className="mt-6 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid content-start gap-10">
          <section className="grid justify-items-start gap-4 rounded-tuile bg-azur p-5">
            <Etat s={r.statut} />
            <p className="text-[1.08rem]">{PHRASES[r.statut](r)}</p>
            <Gerer key={r.statut} r={r} aujourdhui={aujourdhui} />
          </section>
          <section>
            <h2 className={sousTitre}>Son activité et sa page</h2>
            <dl className="mt-3 divide-y divide-filet border-y border-filet">{faits.map(([nom, v]) => <div key={nom} className="flex items-baseline justify-between gap-6 py-3"><dt className="shrink-0 text-taupe">{nom}</dt><dd className="chiffres text-right font-medium break-words">{v}</dd></div>)}</dl>
          </section>
        </div>
        <div className="grid content-start gap-10">
          <div className="grid gap-2">
            {numero && <a href={lienWhatsApp({ nom: r.nom, whatsapp: numero })} target="_blank" rel="noopener noreferrer" className={cn(bouton, "bg-nuit text-white")}><IconWhatsApp size={20} />Écrire sur WhatsApp</a>}
            {r.telephone && <a href={`tel:${r.telephone}`} className={cn(bouton, "bg-azur text-nuit")}>{telephoneLisible(r.telephone)}</a>}
            {/* Préparée d’avance, elle pourrait se terminer juste après une suspension et garder l’ancienne page une minute. */ r.visible && <Link href={`/r/${r.slug}`} prefetch={false} className={cn(bouton, "bg-azur text-nuit")}>Voir sa page</Link>}
          </div>
          <Note id={r.id} note={r.note} />
          <section>
            <h2 className={sousTitre}>Historique</h2>
            {r.journal.length === 0 ? <p className="mt-2 text-taupe">Rien encore.</p> : <ol className="mt-3 divide-y divide-filet border-y border-filet">{r.journal.map((j) => <li key={j.id} className="py-3"><p className="font-medium">{j.action}</p>{j.detail && <p className="break-words">{j.detail}</p>}<p className="text-taupe">{dateLongue(j.le)}</p></li>)}</ol>}
            {r.journal.length >= 12 && <p className="mt-2 text-taupe">Les {pluriel(12, "dernière étape", "dernières étapes")}.</p>}
          </section>
        </div>
      </div>
    </>
  );
}
