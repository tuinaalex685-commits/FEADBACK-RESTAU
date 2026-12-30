import type { Metadata } from "next";
import Link from "next/link";
import { organisation, site } from "@/domain/structure";
import { Structure } from "@/features/plateforme/Structure";
import { bouton, cadre, Titre } from "@/features/site/base";
import { absolu, fiche } from "@/site";

export const metadata: Metadata = fiche({
  titre: "C’est quoi, TablePulse ? Des avis de restaurants vérifiés au Burkina Faso",
  description: "TablePulse réunit des restaurants du Burkina Faso, leurs menus, leurs prix et les avis de clients qui y ont mangé. Chaque avis part du QR d’un ticket servi en salle.",
  chemin: "/a-propos", indexer: true,
});

const QUESTIONS: [string, string][] = [
  ["Comment sait-on qu’un avis est vrai ?", "Personne ne peut écrire sans avoir mangé. À la fin du repas, le restaurant remet un ticket avec un QR. Ce QR connaît la table et les plats servis : le client ne note que ce qu’il a eu dans son assiette. Il vaut cinq heures, pour un avis par convive."],
  ["Un restaurant peut-il effacer un mauvais avis ?", "Non. Il peut répondre, et la réponse s’affiche sous l’avis. Un avis n’est retiré que s’il contient une insulte, une donnée personnelle, une photo prise sans accord, de la publicité, ou s’il ne parle pas du repas."],
  ["D’où viennent les menus et les prix ?", "Du restaurant lui-même. Il saisit ses repas et leurs prix en francs CFA, et signale ceux qui manquent ce jour-là."],
  ["Les restaurants sont-ils classés ?", "Non. TablePulse n’a ni palmarès, ni étoiles. Quand la place manque sur une page, les restaurants y passent chacun leur tour. Sur chaque page, on lit combien de clients ont aimé un repas ou recommandent l’adresse."],
  ["Faut-il un compte pour donner son avis ?", "Non. Le QR du ticket suffit."],
];

export default function Page() {
  return (
    <>
      <Structure noeuds={[organisation(absolu), site(absolu)]} />
      <Titre fond="bg-bleu text-white" phrase="Des restaurants du Burkina Faso, leurs menus, leurs prix, et les avis de clients qui y ont vraiment mangé.">C’est quoi, TablePulse ?</Titre>
      <div className={`${cadre} grid gap-10 py-14 text-lg lg:py-20`}>
        {QUESTIONS.map(([question, reponse]) => (
          <section key={question} className="gap-x-16 border-b border-filet pb-10 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <h2 className="text-[1.9rem] leading-tight">{question}</h2>
            <p className="mt-3 max-w-[60ch] leading-relaxed lg:mt-1">{reponse}</p>
          </section>
        ))}
        <p className="flex flex-wrap gap-2.5">
          <Link href="/restaurants" className={`${bouton} bg-nuit text-white`}>Voir les restaurants</Link>
          <Link href="/regles" className={`${bouton} bg-jaune text-nuit`}>Lire les règles des avis</Link>
        </p>
      </div>
    </>
  );
}
