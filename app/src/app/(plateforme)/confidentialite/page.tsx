import type { Metadata } from "next";
import { cadre, Titre } from "@/features/site/base";
import { fiche } from "@/site";

export const metadata: Metadata = fiche({ titre: "Vie privée, TablePulse", description: "Ce que TablePulse montre, ce qu’il ne montre jamais, et comment l’effacer.", chemin: "/confidentialite", indexer: true });
export default function Page() {
  return (
    <>
      <Titre fond="bg-bleu text-white" phrase="Ce que le site garde, où, et comment l’effacer.">Vos données</Titre>
      <div className={`${cadre} grid max-w-3xl gap-10 py-14 text-lg lg:py-20`}>
        <section><h2 className="text-[1.9rem]">Ce qui est public</h2><p className="mt-3">Votre nom d’affichage, vos commentaires, vos photos acceptées et les plats que vous avez notés. Ces pages sont ouvertes à tous : les moteurs de recherche et les assistants d’intelligence artificielle peuvent les lire et les citer.</p></section>
        <section><h2 className="text-[1.9rem]">Ce qui ne l’est jamais</h2><p className="mt-3">Votre numéro de téléphone, le montant de vos repas et vos signalements à la direction.</p></section>
        <section><h2 className="text-[1.9rem]">Où c’est gardé</h2><p className="mt-3">Vos avis, vos « j’aime » et votre compte sont enregistrés dans la mémoire de ce navigateur. Effacer les données du site les efface aussi. Il n’y a ni publicité, ni outil de suivi.</p></section>
      </div>
    </>
  );
}
