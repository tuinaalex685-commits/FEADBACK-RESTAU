import type { Metadata } from "next";
import { cadre, Titre } from "@/features/site/base";
import { MOTIFS_RETRAIT } from "@/domain/appreciations";
import { fiche } from "@/site";

export const metadata: Metadata = fiche({ titre: "Règles des avis TablePulse", description: "Qui peut écrire un avis, pourquoi un avis négatif reste en ligne, et les seuls motifs de retrait.", chemin: "/regles", indexer: true });
export default function Page() {
  return (
    <>
      <Titre fond="bg-jaune text-nuit" phrase="Ce que l’équipe peut faire d’un avis, et ce qu’elle ne peut pas faire.">Les règles du jeu</Titre>
      <div className={`${cadre} grid max-w-3xl gap-10 py-14 text-lg lg:py-20`}>
        <section><h2 className="text-[1.9rem]">Qui peut écrire</h2><p className="mt-3">Seulement une personne servie en salle. Le QR du ticket indique les plats de sa table et accepte un avis par convive, pendant cinq heures.</p></section>
        <section><h2 className="text-[1.9rem]">Un avis négatif reste en ligne</h2><p className="mt-3">Le restaurant peut y répondre, pas l’effacer. Un avis n’est retiré que pour l’un de ces motifs :</p><ul className="mt-3 list-disc space-y-1 pl-6">{MOTIFS_RETRAIT.map((m) => <li key={m}>{m}</li>)}</ul><p className="mt-3">L’auteur voit le motif du retrait et peut le contester.</p></section>
        <section><h2 className="text-[1.9rem]">Les photos</h2><p className="mt-3">Elles sont regardées par l’équipe avant d’apparaître. Ne publiez une personne qu’avec son accord. Si une photo vous montre et vous gêne, utilisez « Signaler ».</p></section>
        <section><h2 className="text-[1.9rem]">Les points</h2><p className="mt-3">Ils récompensent la visite. Une critique rapporte autant qu’un compliment.</p></section>
      </div>
    </>
  );
}
