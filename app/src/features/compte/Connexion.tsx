"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Photo } from "@/features/site/base";
import { Acces, EcranAcces } from "./Acces";
import { entrer } from "./actions";

export function Connexion() {
  const router = useRouter();
  return (
    <EcranAcces entete={<div className="h-16" />} photo={<Photo src="/ambiance/table.jpg" alt="" sizes="50vw" />}>
      <Acces
        titres={{ ancien: "Bon retour à table", nouveau: "Vos repas rapportent" }}
        phrases={{ ancien: "Retrouvez vos points et vos cadeaux.", nouveau: "Chaque visite ajoute des points. Ils donnent droit à des cadeaux, restaurant par restaurant." }}
        nom={{ label: "Nom affiché", aide: "Il signera vos avis." }}
        onEntrer={(s) => entrer(s)}
        onFait={() => { window.scrollTo(0, 0); router.refresh(); }}
      >
        <p className="mt-8 border-t border-filet pt-5">Vous tenez un restaurant&nbsp;? <Link href="/mon-restaurant" className="inline-flex min-h-11 items-center font-medium text-bleu">Ouvrir l’espace restaurant</Link></p>
      </Acces>
    </EcranAcces>
  );
}
