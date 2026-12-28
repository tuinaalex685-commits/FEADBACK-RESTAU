import type { ReactNode } from "react";
import { cn } from "./cn";
import { IconAlerte, IconCoche, IconHorsLigne } from "./icons";

/* ── Pastilles d'état ─────────────────────────────────────────── */
type Ton = "neutre" | "verifie" | "alerte" | "attente";

const tons: Record<Ton, string> = {
  neutre: "bg-encre/[0.07] text-encre",
  verifie: "bg-feuille-pale text-feuille",
  alerte: "bg-bissap-pale text-bissap",
  attente: "bg-mangue-pale text-mangue-texte",
};

export function Pastille({ ton = "neutre", children }: { ton?: Ton; children: ReactNode }) {
  return (
    <span className={cn("inline-flex min-h-7 items-center gap-1.5 rounded-full px-3 text-[0.82rem] font-semibold", tons[ton])}>
      {ton === "verifie" ? <IconCoche size={15} strokeWidth={2.2} /> : null}
      {ton === "alerte" ? <IconAlerte size={15} /> : null}
      {children}
    </span>
  );
}

/* ── Bandeau de démonstration : toujours visible, jamais discret ── */
export function BandeauDemo() {
  return (
    <aside aria-label="Avertissement : démonstration" className="bg-encre text-papier">
      <p className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-2.5 text-[0.85rem] sm:px-8">
        <span className="rounded-full bg-mangue px-2.5 py-0.5 text-[0.75rem] font-bold text-encre">Démo</span>
        <span>Restaurants, plats, clients et avis sont fictifs. Aucune donnée réelle.</span>
      </p>
    </aside>
  );
}

/* ── Squelette à la forme du contenu ──────────────────────────── */
export function Squelette({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("block animate-pulse rounded-md bg-encre/[0.08]", className)} />;
}

/* ── État vide : dit ce qui apparaîtra et comment commencer ───── */
export function EtatVide({ titre, texte, action }: { titre: string; texte: string; action?: ReactNode }) {
  return (
    <div className="rounded-(--radius-bloc) border-[1.5px] border-dashed border-taupe/60 px-6 py-10 text-center">
      <p className="text-xl font-extrabold [font-variation-settings:'wdth'_80]">{titre}</p>
      <p className="mx-auto mt-2 max-w-[38ch] text-taupe">{texte}</p>
      {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
    </div>
  );
}

/* ── État d'erreur : le problème, puis quoi faire ─────────────── */
export function EtatErreur({
  titre,
  texte,
  action,
  horsLigne = false,
}: {
  titre: string;
  texte: string;
  action?: ReactNode;
  horsLigne?: boolean;
}) {
  return (
    <div role="alert" className="flex gap-4 rounded-(--radius-tuile) bg-bissap-pale p-5 text-encre">
      <span className="mt-0.5 text-bissap">{horsLigne ? <IconHorsLigne size={22} /> : <IconAlerte size={22} />}</span>
      <div>
        <p className="font-bold">{titre}</p>
        <p className="mt-1 text-[0.95rem]">{texte}</p>
        {action ? <div className="mt-4">{action}</div> : null}
      </div>
    </div>
  );
}
