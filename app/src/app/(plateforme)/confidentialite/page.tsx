import type { Metadata } from "next";
import { cadre, Titre } from "@/features/site/base";
import { fiche } from "@/site";

export const metadata: Metadata = fiche({ titre: "Vie privée, TablePulse", description: "Ce que TablePulse montre, ce qu’il ne montre jamais, et comment l’effacer.", chemin: "/confidentialite", indexer: true });
export default function Page() {
  return (
    <>
      <Titre phrase="Ce que le site garde, où, et comment l’effacer.">Vos données</Titre>
      <div className={`${cadre} grid max-w-3xl gap-10 py-14 text-lg lg:py-20`}>
        <section><h2 className="text-[1.9rem]">Ce qui est public</h2><p className="mt-3">Votre nom d’affichage, vos commentaires et les plats que vous avez notés. Ces pages sont ouvertes à tous : les moteurs de recherche et les assistants d’intelligence artificielle peuvent les lire et les citer.</p></section>
        <section><h2 className="text-[1.9rem]">Ce qui ne l’est jamais</h2><p className="mt-3">Votre adresse e-mail, votre mot de passe, le montant de vos repas et vos messages à la direction. Le restaurant lit vos messages privés et le contact que vous y laissez.</p></section>
        <section><h2 className="text-[1.9rem]">Où c’est gardé</h2><p className="mt-3">Vos avis, votre compte et vos points sont enregistrés chez TablePulse. Vos « j’aime » restent dans ce navigateur. Il n’y a ni publicité, ni outil de suivi.</p></section>
        <section><h2 className="text-[1.9rem]">Comment l’effacer</h2><p className="mt-3">Dans « Mon compte », vous supprimez un avis ou le compte entier. Le compte supprimé, votre adresse, votre nom et vos points sont effacés ; vos avis restent, sans votre nom.</p></section>
      </div>
    </>
  );
}
