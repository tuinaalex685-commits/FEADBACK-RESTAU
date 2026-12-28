import Link from "next/link";
import { cn } from "./cn";
import { IconBulle, IconPersonnes, IconPlus } from "./icons";

/**
 * Barre noire flottante du restaurateur sur mobile : trois actions,
 * l'action principale (saisir un service) au centre, sous le pouce.
 */
export function BarreBasse({ actif, className }: { actif?: "avis" | "clients"; className?: string }) {
  const lien = "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[0.74rem] font-semibold";
  return (
    <nav
      aria-label="Actions rapides"
      className={cn("flex items-center gap-1 rounded-full bg-encre p-1.5 text-papier shadow-(--shadow-flottant)", className)}
    >
      <Link href="#avis" aria-current={actif === "avis" ? "page" : undefined} className={cn(lien, actif === "avis" ? "text-mangue" : "text-papier/80 hover:text-papier")}>
        <IconBulle size={20} />
        Avis
      </Link>
      <Link href="#saisie" className="flex min-h-14 flex-[1.6] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-mangue px-3 text-[0.9rem] font-bold text-encre">
        <IconPlus size={20} strokeWidth={2.2} />
        Saisir un service
      </Link>
      <Link href="#clients" aria-current={actif === "clients" ? "page" : undefined} className={cn(lien, actif === "clients" ? "text-mangue" : "text-papier/80 hover:text-papier")}>
        <IconPersonnes size={20} />
        Clients
      </Link>
    </nav>
  );
}
