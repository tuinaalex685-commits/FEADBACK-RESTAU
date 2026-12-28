import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";
import { IconFleche } from "./icons";

type Variante = "primaire" | "accent" | "secondaire" | "discret" | "danger";
type Taille = "normale" | "grande";

const base =
  "group inline-flex items-center justify-center gap-3 rounded-full font-semibold " +
  "transition-[background-color,color,box-shadow,transform] duration-200 ease-(--ease-sortie) " +
  "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 select-none whitespace-nowrap";

const variantes: Record<Variante, string> = {
  primaire: "bg-encre text-papier hover:bg-encre-douce",
  accent: "bg-mangue text-encre hover:bg-[#ffc21a]",
  secondaire: "bg-transparent text-encre ring-[1.5px] ring-inset ring-encre hover:bg-encre hover:text-papier",
  discret: "bg-transparent text-encre underline decoration-[1.5px] underline-offset-[0.25em] hover:decoration-mangue rounded-md px-1",
  danger: "bg-bissap text-papier hover:bg-[#9c1d33]",
};

const tailles: Record<Taille, string> = {
  normale: "min-h-11 text-[0.95rem]",
  grande: "min-h-14 text-[1.05rem]",
};

/** Le rond qui porte la flèche : signature des actions principales. */
function RondFleche({ variante }: { variante: Variante }) {
  const couleur =
    variante === "accent" ? "bg-encre text-mangue" :
    variante === "secondaire" ? "bg-encre text-papier group-hover:bg-mangue group-hover:text-encre" :
    variante === "danger" ? "bg-papier text-bissap" :
    "bg-mangue text-encre";
  return (
    <span
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full transition-transform duration-200 ease-(--ease-sortie) group-hover:translate-x-0.5",
        couleur,
      )}
    >
      <IconFleche size={17} strokeWidth={2.1} />
    </span>
  );
}

function padding(variante: Variante, fleche: boolean, taille: Taille) {
  if (variante === "discret") return "";
  if (fleche) return taille === "grande" ? "pl-7 pr-3" : "pl-5 pr-1.5";
  return taille === "grande" ? "px-8" : "px-5";
}

type Commun = {
  variante?: Variante;
  taille?: Taille;
  /** Affiche la flèche dans un rond (actions qui font avancer). */
  fleche?: boolean;
  chargement?: boolean;
  children: ReactNode;
};

export function Bouton({
  variante = "primaire",
  taille = "normale",
  fleche = false,
  chargement = false,
  className,
  children,
  disabled,
  ...rest
}: Commun & ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(base, variantes[variante], tailles[taille], padding(variante, fleche, taille), className)}
      disabled={disabled || chargement}
      aria-busy={chargement || undefined}
      {...rest}
    >
      {chargement ? <Rouleau /> : null}
      <span>{children}</span>
      {fleche && variante !== "discret" ? <RondFleche variante={variante} /> : null}
    </button>
  );
}

export function LienBouton({
  variante = "primaire",
  taille = "normale",
  fleche = false,
  className,
  children,
  ...rest
}: Omit<Commun, "chargement"> & ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(base, variantes[variante], tailles[taille], padding(variante, fleche, taille), className)}
      {...rest}
    >
      <span>{children}</span>
      {fleche && variante !== "discret" ? <RondFleche variante={variante} /> : null}
    </Link>
  );
}

/** Indicateur d'envoi : un ruban qui se déroule, pas une roue générique. */
function Rouleau() {
  return (
    <span className="relative block h-1 w-6 overflow-hidden rounded-full bg-current/25" aria-hidden="true">
      <span className="absolute inset-y-0 left-0 w-1/2 animate-rouleau rounded-full bg-current" />
    </span>
  );
}
