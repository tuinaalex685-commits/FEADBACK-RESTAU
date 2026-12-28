import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { donnees } from "@/data";
import { noteMoyenne, noteMoyennePlats, tauxRecommandation, type Indicateur } from "@/domain/indicateurs";
import { CarteAvis, ContenuPage } from "@/features/site-public/composants";
import { ilYa, note } from "@/features/site-public/format";

export const metadata: Metadata = { title: "Avis" };

/** Une note parmi d'autres : jamais fusionnées en une seule (D-04). */
function Chiffre({ titre, ind }: { titre: string; ind: Indicateur<{ moyenne: number; nombre: number }> }) {
  return (
    <div className="border-t border-encre/15 pt-4">
      <dt className="text-[0.95rem] text-taupe">{titre}</dt>
      <dd className="mt-1">
        {ind.disponible ? (
          <>
            <span className="text-[2.4rem] font-extrabold leading-none chiffres">{note(ind.valeur.moyenne)}</span>
            <span className="ml-2 text-[0.9rem] text-taupe">
              sur 5, {ind.valeur.nombre} note{ind.valeur.nombre > 1 ? "s" : ""}
            </span>
          </>
        ) : (
          <span className="text-taupe">Pas encore de note</span>
        )}
      </dd>
    </div>
  );
}

export default async function AvisRestaurant({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await donnees.restaurant(slug);
  if (!r) notFound();

  const [plats, avis] = await Promise.all([donnees.plats(slug), donnees.avis(slug, { publicSeulement: true })]);
  const maintenant = donnees.maintenant();
  const tries = [...avis].sort((a, b) => b.creeLe.localeCompare(a.creeLe)).slice(0, 30);
  const auteurs = await Promise.all(tries.map((a) => donnees.nomPublic(a.clientId)));
  const recommandation = tauxRecommandation(avis);

  return (
    <ContenuPage className="mx-auto max-w-6xl px-5 sm:px-8">
      <header className="grid gap-10 pb-12 pt-8 lg:grid-cols-[1fr_1fr] lg:pt-14">
        <div>
          <h1 className="text-[clamp(3rem,9vw,5.6rem)] font-extrabold leading-[0.9] tracking-tight [font-variation-settings:'wdth'_76]">Les avis</h1>
          <p className="mt-4 max-w-[46ch] text-taupe">
            Seul un client servi ici peut laisser un avis : le serveur confirme la table, puis remet le ticket. Les notes des plats, du service et de l&apos;accueil sont comptées à part.
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-6">
          <Chiffre titre="Les plats" ind={noteMoyennePlats(avis)} />
          <Chiffre titre="Le service" ind={noteMoyenne(avis, "service")} />
          <Chiffre titre="L'accueil" ind={noteMoyenne(avis, "accueil")} />
          <div className="border-t border-encre/15 pt-4">
            <dt className="text-[0.95rem] text-taupe">Recommandent la maison</dt>
            <dd className="mt-1">
              {recommandation.disponible ? (
                <>
                  <span className="text-[2.4rem] font-extrabold leading-none chiffres">{Math.round(recommandation.valeur.taux * 100)}&nbsp;%</span>
                  <span className="ml-2 text-[0.9rem] text-taupe">sur {recommandation.valeur.nombre} réponses</span>
                </>
              ) : (
                <span className="text-taupe">Pas encore de réponse</span>
              )}
            </dd>
          </div>
        </dl>
      </header>

      {tries.length === 0 ? (
        <p className="text-taupe">Aucun avis publié pour l&apos;instant.</p>
      ) : (
        <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
          {tries.map((a, i) => (
            <CarteAvis key={a.id} avis={a} auteur={auteurs[i] ?? "Client"} quand={ilYa(a.creeLe, maintenant)} plats={plats} slug={slug} />
          ))}
        </div>
      )}
    </ContenuPage>
  );
}
