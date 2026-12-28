import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BarreBasse } from "@/ui/BarreBasse";
import { Bouton, LienBouton } from "@/ui/Button";
import { Champ } from "@/ui/Field";
import { BandeauDemo, EtatErreur, EtatVide, Pastille, Squelette } from "@/ui/Etats";
import { IconEtoile } from "@/ui/icons";
import { Onglets } from "@/ui/Onglets";
import Image from "next/image";
import { platsDemo } from "@/data/demo/plats";
import { CarrouselPlats } from "@/ui/CarrouselPlats";
import { Ticket, TicketVerso } from "@/ui/Ticket";
import { Ticket3D } from "@/ui/Ticket3D";
import { Toast } from "@/ui/Toast";
import { LecteurParcours } from "@/remotion/LecteurParcours";
import { DemoAvis, DemoSaisie, DemoTiroir } from "./Demos";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

const couleurs = [
  { nom: "Farine", hex: "#EFEBE5", role: "Fond", classe: "bg-farine ring-1 ring-inset ring-filet" },
  { nom: "Papier", hex: "#F8F6F2", role: "Surfaces, tickets", classe: "bg-papier ring-1 ring-inset ring-filet" },
  { nom: "Encre", hex: "#141414", role: "Texte, sélection", classe: "bg-encre text-papier" },
  { nom: "Mangue", hex: "#F5B301", role: "L'accent, seul", classe: "bg-mangue" },
  { nom: "Taupe", hex: "#5F584F", role: "Texte secondaire", classe: "bg-taupe text-papier" },
  { nom: "Bissap", hex: "#B4233C", role: "Erreur, signalement", classe: "bg-bissap text-papier" },
  { nom: "Feuille", hex: "#2F6B4F", role: "Vérifié", classe: "bg-feuille text-papier" },
];

const ticketDemo = {
  restaurant: "Le Verger de Koulouba",
  numero: "N° 0412",
  table: "12",
  serveur: "Issa",
  date: "Mar. 28/12",
  heure: "13:42",
  lignes: [
    { plat: "Poulet bicyclette braisé", quantite: 2 },
    { plat: "Pintade au dolo", quantite: 1 },
    { plat: "Galettes de mil (massa)", quantite: 2 },
  ],
  lienQr: "https://tablepulse.demo/r/le-verger-de-koulouba/x/DEMO-7K2Q",
  codeCourt: "DEMO 7K2Q",
};

function Section({ id, titre, intro, children }: { id: string; titre: string; intro?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-titre`} className="scroll-mt-8 border-t border-filet pt-14 pb-20">
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[17rem_1fr]">
        <div>
          <h2 id={`${id}-titre`} className="text-[2rem] sm:text-[2.4rem]">{titre}</h2>
          {intro ? <p className="mt-3 max-w-[34ch] text-taupe">{intro}</p> : null}
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

export default function Styleguide() {
  return (
    <>
      <BandeauDemo />

      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 pt-6 sm:px-8">
        <p className="text-xl font-extrabold tracking-tight [font-variation-settings:'wdth'_78]">TablePulse</p>
        <p className="text-sm text-taupe">Design system, lot 1</p>
      </header>

      <main>
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* Premier écran : la promesse et l'objet qui la prouve */}
        <div className="grid items-center gap-12 pb-24 pt-14 lg:grid-cols-[1.15fr_0.85fr] lg:pt-20">
          <div>
            <h1 className="text-[clamp(2.7rem,7vw,5.4rem)]">
              Chaque avis commence par un <span className="mot-cle">plat servi</span>.
            </h1>
            <p className="mt-6 max-w-[46ch] text-[1.15rem] text-taupe">
              Le serveur coche ce qu&apos;il a apporté à la table. Il montre le QR sur son téléphone,
              le client le scanne et note chaque plat. Rien d&apos;autre ne peut devenir un avis.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <LienBouton href="#saisie" variante="accent" taille="grande" fleche>Voir la saisie serveur</LienBouton>
              <LienBouton href="#avis" variante="secondaire" taille="grande">Voir l&apos;avis client</LienBouton>
            </div>
          </div>
          <div className="flex justify-center lg:justify-end">
            <Ticket3D
              className="w-full max-w-[22rem]"
              recto={<Ticket imprimer {...ticketDemo} />}
              verso={<TicketVerso lienQr={ticketDemo.lienQr} codeCourt={ticketDemo.codeCourt} table={ticketDemo.table} />}
            />
          </div>
        </div>
      </div>

      {/* Le parcours : scène Blender animée par Remotion, chargée à la demande */}
      <section aria-labelledby="parcours-titre" className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        <div className="grid items-center gap-10 rounded-bloc bg-papier px-6 py-12 sm:px-12 lg:grid-cols-[0.8fr_1fr]">
          <div>
            <h2 id="parcours-titre" className="revele max-w-[14ch] text-[clamp(2.1rem,4.6vw,3.4rem)]">
              De l&apos;assiette à l&apos;avis, en trois gestes.
            </h2>
            <p className="revele mt-5 max-w-[44ch] text-taupe">
              Le serveur coche les plats, remet le QR, et le client note ce qu&apos;il a mangé.
              Le ticket ne sert qu&apos;à ça : il ne porte aucun prix et expire au bout de 5 heures.
            </p>
          </div>
          <LecteurParcours className="mx-auto max-w-[30rem]" />
        </div>
      </section>

      {/* Les plats : pleine largeur, carrousel 3D sur vraies photos */}
      <section aria-labelledby="plats-titre" className="overflow-hidden bg-encre py-20 text-papier">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <h2 id="plats-titre" className="revele max-w-[16ch] text-[clamp(2.2rem,5vw,3.8rem)]">
            Une carte qu&apos;on a envie de <span className="mot-cle-plein">goûter</span>.
          </h2>
          <p className="revele mt-4 max-w-[52ch] text-papier/75">
            Faites glisser. Chaque plat garde sa note, et cette note ne vient que d&apos;avis de clients qui l&apos;ont vraiment mangé.
          </p>
        </div>
        <CarrouselPlats plats={platsDemo} className="mt-10 [&_figcaption_p]:text-papier/70 [&_figcaption_p:first-child]:text-papier" />
      </section>

      <div className="relative h-[70vh] min-h-[26rem] overflow-hidden">
        <Image
          src={platsDemo[1].photo}
          alt=""
          fill
          sizes="100vw"
          quality={70}
          className="parallaxe object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-5 pb-10 sm:px-8">
          <p className="revele inline-block max-w-[20ch] rounded-(--radius-bloc) bg-mangue p-6 text-[clamp(1.5rem,3.2vw,2.3rem)] font-extrabold leading-[1.05] tracking-tight text-encre [font-variation-settings:'wdth'_78] sm:p-8">
            Pintade au dolo, mijotée dans son canari.
          </p>
          <p className="mt-3 text-[0.72rem] text-papier [text-shadow:0_1px_2px_rgb(0_0_0/0.8)]">
            Photo : {platsDemo[1].credit.auteur}, {platsDemo[1].credit.licence}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-5 sm:px-8">

        <Section id="couleurs" titre="Couleurs" intro="Un fond de farine, l'encre pour lire, et la mangue pour ce qui compte. Une seule couleur vive.">
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-2.5 lg:grid-cols-7">
            {couleurs.map((c) => (
              <li key={c.nom} className={`flex aspect-square flex-col sm:aspect-[3/4] justify-end rounded-(--radius-tuile) p-3 ${c.classe}`}>
                <p className="font-bold">{c.nom}</p>
                <p className="font-data text-[0.68rem] [font-variation-settings:'wdth'_80]">{c.hex}</p>
                <p className="mt-1 text-[0.78rem] leading-tight">{c.role}</p>
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-(--radius-bloc) bg-mangue p-8 sm:p-10">
            <p className="max-w-[24ch] text-[clamp(1.6rem,3.4vw,2.4rem)] font-extrabold leading-[1.05] tracking-tight [font-variation-settings:'wdth'_78]">
              Sur les pages publiques, la mangue occupe des blocs entiers.
            </p>
            <p className="mt-3 max-w-[50ch]">Dans le tableau de bord, elle se limite aux actions et aux états à surveiller.</p>
          </div>
        </Section>

        <Section id="typo" titre="Typographie" intro="Archivo serrée pour les titres, Brygada italique pour un seul mot, Martian Mono pour les données du ticket.">
          <div className="space-y-8">
            <p className="text-[clamp(2.4rem,5vw,4rem)] font-extrabold leading-none tracking-tight [font-variation-settings:'wdth'_76]">
              Le goût, <span className="mot-cle">vérifié</span>.
            </p>
            <p className="text-[1.75rem] font-bold leading-tight [font-variation-settings:'wdth'_84]">Titre de section, 28 px, graisse 700</p>
            <p className="max-w-[62ch] text-[1.0625rem] leading-relaxed">
              Corps de texte, 17 px, interligne 1,6. Les avis sont publics, quelle que soit la note : un client
              déçu a le même droit à la parole qu&apos;un client ravi. Seule la consommation est vérifiée, jamais le contenu.
            </p>
            <p className="font-data text-sm [font-variation-settings:'wdth'_80]">N° 0412 · Table 12 · 13:42 · DEMO 7K2Q</p>
          </div>
        </Section>

        <Section id="actions" titre="Actions" intro="Des pilules. La flèche dans un rond marque ce qui fait avancer, pas chaque bouton.">
          <div className="flex flex-wrap items-center gap-3">
            <Bouton variante="primaire" fleche>Enregistrer le service</Bouton>
            <Bouton variante="accent" fleche>Publier mon avis</Bouton>
            <Bouton variante="secondaire">Modifier la carte</Bouton>
            <Bouton variante="danger">Signaler l&apos;avis</Bouton>
            <Bouton variante="discret">Annuler</Bouton>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Bouton variante="primaire" chargement>Envoi en cours</Bouton>
            <Bouton variante="primaire" disabled>Aucun plat choisi</Bouton>
          </div>
        </Section>

        <Section id="saisie" titre="Saisie du serveur" intro="Lot 5, priorité du fondateur. Un toucher par plat, la tuile passe à l'encre, puis la quantité.">
          <DemoSaisie />
        </Section>

        <Section id="avis" titre="Avis du client" intro="Une note par plat servi. Le commentaire reste libre et facultatif.">
          <div className="max-w-xl rounded-(--radius-bloc) bg-papier p-6 sm:p-8">
            <DemoAvis />
          </div>
          <Champ className="mt-8 max-w-sm" label="Numéro de téléphone" aide="Pour cumuler vos points de fidélité." inputMode="tel" placeholder="+226 70 00 00 00" />
        </Section>

        <Section id="etats" titre="États" intro="Chargement, vide, erreur, confirmation : chacun dit ce qui se passe et quoi faire.">
          <div className="flex flex-wrap gap-2">
            <Pastille ton="verifie">Consommation vérifiée</Pastille>
            <Pastille ton="attente">Réponse attendue</Pastille>
            <Pastille ton="alerte">Signalé</Pastille>
            <Pastille>Table 12</Pastille>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div role="status" className="space-y-3 rounded-(--radius-tuile) bg-papier p-5">
              <span className="sr-only">Chargement des avis</span>
              <Squelette className="h-4 w-2/5" />
              <Squelette className="h-3.5 w-full" />
              <Squelette className="h-3.5 w-4/5" />
              <Squelette className="mt-4 h-4 w-1/3" />
              <Squelette className="h-3.5 w-11/12" />
            </div>
            <div className="space-y-3">
              <Toast message="Avis publié" detail="Merci Awa, l'équipe le lira aujourd'hui." />
              <Toast ton="horsligne" message="Enregistré sur ce téléphone" detail="Envoi automatique au retour du réseau." />
            </div>
            <EtatVide titre="Pas encore d'avis" texte="Les avis arrivent dès qu'un client scanne le ticket d'un service saisi." />
            <EtatErreur
              horsLigne
              titre="Pas de réseau"
              texte="Le service est gardé sur ce téléphone et partira tout seul dès que la connexion revient."
              action={<Bouton variante="secondaire">Réessayer maintenant</Bouton>}
            />
          </div>
        </Section>

        <Section id="clients" titre="Navigation" intro="Onglets, tiroir de détail, et la barre noire flottante du téléphone.">
          <Onglets
            libelle="Filtrer les avis"
            onglets={[
              { id: "tous", titre: "Tous", contenu: <p className="text-taupe">38 avis ce mois-ci (démo).</p> },
              { id: "repondre", titre: "À répondre", contenu: <p className="text-taupe">4 avis attendent une réponse.</p> },
              { id: "signales", titre: "Signalés", contenu: <p className="text-taupe">1 avis signalé, en cours d&apos;examen.</p> },
            ]}
          />
          <div className="mt-8"><DemoTiroir /></div>
          <div className="mt-10 max-w-sm rounded-(--radius-bloc) bg-papier p-4 pt-24">
            <BarreBasse actif="avis" />
          </div>
        </Section>

        <Section id="tableau" titre="Tableau de bord" intro="La même DA, en version sobre : la donnée d'abord, la mangue seulement pour ce qui demande une action.">
          <div className="overflow-x-auto rounded-(--radius-tuile) bg-papier">
            <table className="w-full text-left text-[0.95rem]">
              <caption className="sr-only">Derniers avis (démo)</caption>
              <thead className="border-b border-filet text-sm text-taupe">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">Client</th>
                  <th scope="col" className="hidden px-5 py-3 font-semibold sm:table-cell">Plat</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Note</th>
                  <th scope="col" className="hidden px-5 py-3 font-semibold sm:table-cell">Heure</th>
                  <th scope="col" className="px-5 py-3 font-semibold"><span className="sr-only">État</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-filet">
                {[
                  { c: "Awa", p: "Capitaine braisé", n: 3, h: "13:40", e: <Pastille ton="attente">À répondre</Pastille> },
                  { c: "Moussa", p: "Poulet bicyclette", n: 5, h: "12:58", e: <Pastille ton="verifie">Vérifié</Pastille> },
                  { c: "Clarisse", p: "Riz gras", n: 4, h: "12:21", e: <Pastille ton="verifie">Vérifié</Pastille> },
                ].map((r) => (
                  <tr key={r.c}>
                    <td className="px-5 py-3.5 font-semibold">{r.c}</td>
                    <td className="hidden px-5 py-3.5 sm:table-cell">{r.p}</td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1 font-data chiffres">
                        <IconEtoile size={15} plein className="text-mangue [stroke:var(--color-encre)]" />
                        {r.n}
                      </span>
                    </td>
                    <td className="hidden px-5 py-3.5 font-data text-taupe chiffres sm:table-cell">{r.h}</td>
                    <td className="px-5 py-3.5 text-right">{r.e}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </div>
      </main>

      {/* Exemplaire réservé à l'impression (D-25) : seul élément imprimé. */}
      <div data-zone-impression className="hidden">
        <Ticket {...ticketDemo} />
      </div>

      <footer className="bg-encre text-papier">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 px-5 py-14 sm:px-8">
          <p className="max-w-[18ch] text-[2rem] font-extrabold leading-none tracking-tight [font-variation-settings:'wdth'_78]">
            Validez la direction, on construit les <span className="mot-cle-plein">écrans</span>.
          </p>
          <p className="text-sm text-papier/70">Maquette TablePulse, données fictives.</p>
        </div>
      </footer>
    </>
  );
}
