import type { Metadata } from "next";
import Link from "next/link";
import { bouton, cadre, Titre } from "@/features/site/base";
import { fiche } from "@/site";

export const metadata: Metadata = fiche({ titre: "Donner son avis sur un restaurant avec TablePulse", description: "À la fin du repas, scannez le QR de votre ticket, dites un mot par plat, et c’est publié. Sans compte et sans rien installer.", chemin: "/avis", indexer: true });
const ETAPES = [
  ["Demandez votre ticket", "À la fin du repas, le serveur vous montre un QR sur son écran, ou vous l’imprime."],
  ["Scannez-le", "Ouvrez l’appareil photo de votre téléphone et visez le QR. Rien à installer."],
  ["Dites ce que vous en pensez", "Un mot par plat, une photo si vous voulez. Sans créer de compte."],
];
export default function Page() {
  return (
    <>
      <Titre photo="/ambiance/cuisine.jpg" phrase="Votre avis part du QR de votre ticket : c’est ce qui prouve que vous avez vraiment mangé ici.">Scannez, racontez</Titre>
      <div className={`${cadre} py-14 lg:py-20`}>
        <ol className="grid gap-10 lg:grid-cols-3">
          {ETAPES.map(([titre, texte], i) => (
            <li key={titre}>
              <span aria-hidden className="titre-pub block text-[4rem] leading-none text-bleu">{i + 1}</span>
              <h2 className="mt-3 text-[1.5rem]">{titre}</h2>
              <p className="mt-2.5 max-w-[34ch] text-lg">{texte}</p>
            </li>
          ))}
        </ol>
        <p className="mt-14 max-w-[52ch] text-lg">Le ticket reste valable cinq heures. Quelque chose s’est mal passé ? Le même QR permet de prévenir la direction en privé.</p>
        <Link href="/commentaires" className={`${bouton} mt-6 bg-nuit text-white`}>Lire les commentaires</Link>
      </div>
    </>
  );
}
