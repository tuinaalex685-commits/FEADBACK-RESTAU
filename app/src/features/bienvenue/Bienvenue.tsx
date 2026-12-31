import Link from "next/link";
import type { ReactNode } from "react";
import { Photo } from "@/features/site/base";
import { cn } from "@/ui/cn";
import { IconFleche } from "@/ui/icons";

/**
 * Le premier écran du site : visiteur ou client. Il recouvre l'accueil comme deux portes, qui s'écartent quand on entre.
 * `CHOIX` décide avant le premier affichage, sans attendre le reste du code : la page d'accueil reste la même pour tous, donc instantanée.
 * Il ne s'ouvre ni pour quelqu'un de connecté, ni deux fois dans la même visite, ni pour un moteur de recherche.
 */
export const CHOIX = `(function(){var d=document,h=d.documentElement;try{if(location.pathname!=="/"||/(^|; )tp_la=1/.test(d.cookie)||sessionStorage.getItem("tp_visiteur")||/bot|crawl|spider|lighthouse/i.test(navigator.userAgent))return}catch(e){return}h.dataset.bienvenue="";d.addEventListener("click",function(e){if(!e.target.closest("[data-visiteur]"))return;sessionStorage.setItem("tp_visiteur","1");h.dataset.bienvenue="sort";setTimeout(function(){delete h.dataset.bienvenue},720)})})()`;

const volet = "volet group relative flex min-h-0 flex-1 cursor-pointer items-center overflow-hidden px-5 text-left no-underline -outline-offset-8 lg:items-end lg:px-14 lg:pb-16";

export function Bienvenue() {
  return (
    <section aria-labelledby="t-bienvenue" className="bienvenue fixed inset-0 z-[100] h-dvh flex-col overflow-hidden">
      <div className="bandeau relative z-10 bg-white px-5 pb-5 text-nuit lg:px-14 lg:pb-7">
        <div className="flex h-16 items-center justify-between gap-4">
          <span className="flex items-center gap-2.5 text-[1.15rem] font-medium tracking-tight [font-variation-settings:'wdth'_116]"><span aria-hidden className="size-3.5 rounded-full bg-orange" />TablePulse</span>
          <Link href="/mon-restaurant" className="inline-flex min-h-11 items-center text-right">Vous tenez un restaurant&nbsp;?</Link>
        </div>
        <h2 id="t-bienvenue" className="titre-pub text-[clamp(2rem,8.6vw,3.6rem)] leading-[1.04]">Bienvenue à&nbsp;table. <br className="sm:hidden" />Vous êtes&nbsp;?</h2>
      </div>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <button type="button" data-visiteur className={cn(volet, "bg-jaune text-nuit")}>
          <Contenu titre="Je suis visiteur" phrase="Je regarde les menus, les prix et les avis." photo="/demo/plats/riz-gras-poulet.jpg" />
        </button>
        <Link href="/compte?entree=client" className={cn(volet, "bg-bleu text-white")}>
          <Contenu titre="J’ai déjà mangé dans un restaurant" phrase="Je me connecte ou je crée mon compte." photo="/demo/plats/poisson-braise.jpg" />
        </Link>
      </div>
    </section>
  );
}

const Contenu = ({ titre, phrase, photo }: { titre: ReactNode; phrase: string; photo: string }) => (
  <>
    <span aria-hidden className="absolute top-1/2 -right-[23vw] size-[min(58vw,40dvh)] -translate-y-1/2 transition-transform duration-700 ease-sortie group-hover:scale-105 group-active:scale-110 lg:top-[31%] lg:right-[-5vw] lg:size-[min(32vw,45dvh)]">
      <span className="assiette absolute inset-0 overflow-hidden rounded-full"><Photo src={photo} alt="" sizes="(min-width: 1024px) 34vw, 58vw" /></span>
    </span>
    <span className="mots-bienvenue relative block max-w-[60%] lg:max-w-[24rem]">
      <span className="block text-[clamp(1.6rem,6.6vw,2.6rem)] leading-[1.08] font-medium tracking-tight text-balance">{titre}</span>
      <span className="mt-2 block text-[1.05rem] leading-snug">{phrase}</span>
      <span className="mt-4 grid size-12 place-items-center rounded-full bg-white text-nuit transition-transform duration-300 ease-sortie group-hover:translate-x-2 group-active:translate-x-3"><IconFleche size={22} strokeWidth={2} /></span>
    </span>
  </>
);
