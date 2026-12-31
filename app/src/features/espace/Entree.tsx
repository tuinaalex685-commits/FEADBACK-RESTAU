"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Acces, EcranAcces } from "@/features/compte/Acces";
import { bouton, Photo } from "@/features/site/base";
import { Erreur, Ligne, saisie, Zone } from "@/features/site/Formulaire";
import { useOperation } from "@/features/site/useOperation";
import { cn } from "@/ui/cn";
import { creerRestaurant, entrerRestaurant, quitter } from "./actions";

/** Les villes ouvertes, comme dans la base. Une autre ville se demande à TablePulse. */
const VILLES = ["Ouagadougou", "Bobo-Dioulasso", "Banfora", "Boromo", "Boulsa", "Dédougou", "Diébougou", "Djibo", "Dori", "Fada N’Gourma", "Gaoua", "Houndé", "Kaya", "Kombissiri", "Kongoussi", "Koudougou", "Koupéla", "Léo", "Manga", "Nouna", "Orodara", "Ouahigouya", "Pô", "Pouytenga", "Réo", "Tenkodogo", "Tougan", "Yako", "Ziniaré", "Zorgho"];
export function ChoixVille({ valeur, onChange }: { valeur: string; onChange: (v: string) => void }) {
  return <Zone label="Ville">{(id) => <select id={id} value={valeur} onChange={(ev) => onChange(ev.target.value)} className={cn(saisie, "h-13")}>{(VILLES.includes(valeur) ? VILLES : [valeur, ...VILLES]).map((v) => <option key={v}>{v}</option>)}</select>}</Zone>;
}

const Entete = ({ pas }: { pas: 1 | 2 }) => (
  <div className="flex h-18 shrink-0 items-center justify-between gap-4">
    <Link href="/" className="flex min-h-11 items-center gap-2.5 no-underline"><span aria-hidden className="size-3.5 rounded-full bg-orange" /><span className="text-[1.15rem] font-medium tracking-tight [font-variation-settings:'wdth'_116]">TablePulse</span></Link>
    <p className="text-taupe">{pas === 1 ? "Espace restaurant" : "Étape 2 sur 2"}</p>
  </div>
);
const Decor = () => (
  <>
    <Photo src="/ambiance/cuisine.jpg" alt="" sizes="50vw" priority />
    <p className="titre-pub absolute inset-x-0 bottom-0 bg-jaune px-10 py-9 text-[2.1rem] leading-tight text-nuit">Votre menu, vos avis et vos clients au même endroit.</p>
  </>
);

/** Le compte d'abord, le restaurant ensuite. Une personne déjà connectée passe tout de suite à la deuxième étape. */
export function Entree({ connecte }: { connecte: boolean }) {
  const router = useRouter();
  if (connecte) return <EcranAcces entete={<Entete pas={2} />} photo={<Decor />}><Creation /></EcranAcces>;
  return (
    <EcranAcces entete={<Entete pas={1} />} photo={<Decor />}>
      <Acces
        titres={{ ancien: "Mon restaurant", nouveau: "Ouvrir mon restaurant" }}
        phrases={{ ancien: "Connectez-vous pour gérer votre menu et répondre à vos clients.", nouveau: "D’abord votre compte, ensuite le nom de votre restaurant. Comptez deux minutes." }}
        onEntrer={entrerRestaurant}
        onFait={() => { window.scrollTo(0, 0); router.refresh(); }}
      >
        <p className="mt-8 border-t border-filet pt-5 text-taupe">Vous êtes serveur&nbsp;? Ouvrez le lien de la salle donné par votre responsable.</p>
      </Acces>
    </EcranAcces>
  );
}

function Creation() {
  const router = useRouter();
  const [x, setX] = useState({ nom: "", ville: "Ouagadougou", quartier: "", telephone: "" });
  const [cree, setCree] = useState(false);
  const { erreur, attente, faire } = useOperation();
  const occupe = attente || cree;
  return (
    <div className="w-full max-w-md">
      <h1 className="titre-pub text-[clamp(2.1rem,8vw,2.9rem)] leading-[1.05]">Votre restaurant</h1>
      <p className="mt-3 text-[1.08rem] text-taupe">Ces informations seront sur votre page. Le nom est définitif, le reste se change quand vous voulez.</p>
      <form className="mt-7 grid gap-5" onSubmit={(ev) => { ev.preventDefault(); faire(() => creerRestaurant(x), () => { setCree(true); router.replace("/mon-restaurant"); }); }}>
        <Ligne label="Nom du restaurant" value={x.nom} onChange={(ev) => setX({ ...x, nom: ev.target.value })} minLength={2} maxLength={80} autoComplete="organization" required />
        <ChoixVille valeur={x.ville} onChange={(ville) => setX({ ...x, ville })} />
        <Ligne label="Quartier" value={x.quartier} onChange={(ev) => setX({ ...x, quartier: ev.target.value })} maxLength={60} required />
        <Ligne label="Téléphone du restaurant" aide="Vos clients pourront vous appeler et vous écrire sur WhatsApp." type="tel" inputMode="tel" autoComplete="tel" placeholder="70 00 00 00" value={x.telephone} onChange={(ev) => setX({ ...x, telephone: ev.target.value })} maxLength={25} required />
        <Erreur>{erreur}</Erreur>
        <button type="submit" disabled={occupe} className={cn(bouton, "w-full bg-bleu text-lg text-white")}>{occupe ? "Un instant…" : "Créer mon restaurant"}</button>
      </form>
      <button type="button" onClick={() => void quitter()} className="mt-5 min-h-11 cursor-pointer underline">Utiliser un autre compte</button>
    </div>
  );
}
