import Link from "next/link";
import type { RepasPublic } from "@/donnees/lire";
import { bouton, cadre } from "@/features/site/base";
import { pluriel } from "@/features/site/format";
import { cn } from "@/ui/cn";
import { adresseListe } from "./fil";
import { GrilleRepas } from "./GrilleRepas";

const BASE = "/repas";
const TRIS = [["nom", "Par nom"], ["prix", "Les moins chers d’abord"]] as const;
export type Tri = (typeof TRIS)[number][0];

/** « On mange quoi ? » : les repas de tous les restaurants, avec leur prix et l'endroit où les trouver. `suite` : il en reste. */
export function FilRepas({ repas, demande, ville, tri, suite, encore }: { repas: RepasPublic[]; demande: string; ville?: { slug: string; nom: string }; tri: Tri; suite: string | null; encore: boolean }) {
  const ici = ville ? ` à ${ville.nom}` : "";
  return (
      <div className={cn(cadre, "min-h-[50svh] py-6 lg:py-8")}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <p role="status" className="text-lg font-medium">{encore ? `Les ${repas.length} premiers repas${ici}` : repas.length ? `${pluriel(repas.length, "repas", "repas")}${ici}` : demande ? `Rien au menu pour « ${demande} »${ici}` : "Les premiers menus arrivent bientôt."}</p>
            {ville && <Link href={adresseListe(BASE, { q: demande, tri: tri === "prix" ? tri : undefined })} scroll={false} className="inline-flex min-h-11 items-center font-medium">Toutes les villes</Link>}
          </div>
          <div role="group" aria-label="Trier" className="flex rounded-full bg-azur p-1">
            {TRIS.map(([t, nom]) => <Link key={t} href={adresseListe(BASE, { ville: ville?.slug, q: demande, tri: t === "prix" ? t : undefined })} replace scroll={false} aria-current={tri === t ? "true" : undefined} className="inline-flex min-h-11 items-center rounded-full px-4 font-medium no-underline transition-colors aria-[current]:bg-nuit aria-[current]:text-white">{nom}</Link>)}
          </div>
        </div>
        {!repas.length && demande && <p className="max-w-[44ch] text-lg">Vérifiez l’orthographe, ou essayez un mot plus court.</p>}
        <h2 className="sr-only">Les repas</h2>
        <GrilleRepas chez groupes={[{ repas }]} className="grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-2.5" />
        {encore && (suite
          ? <Link href={suite} replace scroll={false} className={cn(bouton, "mt-10 w-full bg-nuit text-white sm:w-fit")}>Voir d’autres repas</Link>
          : <p className="mt-10 max-w-[44ch] text-lg">Il y en a encore. Cherchez un plat, un restaurant ou une ville pour aller plus vite.</p>)}
      </div>
  );
}
