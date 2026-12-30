import type { Metadata } from "next";
import Link from "next/link";
import { tourDeRole } from "@/domain/equite";
import { listerRepas } from "@/donnees/lire";
import { Essai } from "@/features/plateforme/Essai";
import { action, cadre, Disque } from "@/features/site/base";
import { absolu, fiche } from "@/site";
import { cn } from "@/ui/cn";
import { tracerQr } from "@/ui/Ticket";

export const metadata: Metadata = fiche({ titre: "Donner son avis sur un restaurant avec TablePulse", description: "À la fin du repas, scannez le QR de votre ticket, dites un mot par plat, et c’est publié. Sans compte et sans rien installer.", chemin: "/avis", indexer: true });
const BON_A_SAVOIR = [
  ["Cinq heures pour répondre", "Le ticket reste valable cinq heures. Vous pouvez écrire à table ou une fois rentré."],
  ["Un souci ? En privé", "Le même QR permet de prévenir la direction, sans rien publier."],
  ["Sans compte", "Un mot par plat suffit. La photo et le commentaire sont en plus, si vous voulez."],
];

export default async function Page() {
  // La page explique, elle ne dépend pas des menus : sans eux, elle montre une assiette du site.
  const repas = await listerRepas().catch(() => []);
  const [plat] = tourDeRole(repas.filter((p) => p.photo && p.disponible), new Date().toISOString(), 1);
  return (
    <>
      <Essai plat={plat ? { nom: plat.nom, photo: plat.photo! } : { nom: "Le plat du jour", photo: "/ambiance/assiette.jpg" }} qr={tracerQr(absolu("/avis"))} />
      <section aria-label="Bon à savoir" className="bg-jaune">
        <div className={cn(cadre, "py-10 lg:py-14")}>
          <ul className="grid gap-x-10 gap-y-6 lg:grid-cols-3">{BON_A_SAVOIR.map(([t, x]) => <li key={t}><h2 className="text-[1.25rem]">{t}</h2><p className="mt-1 max-w-[42ch]">{x}</p></li>)}</ul>
          <Link href="/commentaires" className={cn(action, "mt-8 bg-nuit text-white")}>Lire les commentaires<Disque /></Link>
        </div>
      </section>
    </>
  );
}
