"use client";

import { useState } from "react";
import { Confirmer } from "@/features/compte/Confirmer";
import { bouton, Photo } from "@/features/site/base";
import { ChoixPhotos, Erreur, Ligne, saisie, Zone } from "@/features/site/Formulaire";
import { pluriel, prix } from "@/features/site/format";
import { useOperation } from "@/features/site/useOperation";
import { cn } from "@/ui/cn";
import { IconAssiette, IconPlus } from "@/ui/icons";
import { enregistrerCategorie, enregistrerPlat, monterCategorie, retirerPlat, servirPlat, supprimerCategorie } from "./actions";
import { Tete, zoneTexte } from "./base";
import { Feuille } from "./Feuille";
import type { CategorieGeree, PlatGere } from "./type";

type Ouvert = { quoi: "plat"; categorie: string; plat: PlatGere | null; cle: number } | { quoi: "categorie"; categorie: CategorieGeree | null; rang: number } | null;

export function Menu({ slug, menu }: { slug: string; menu: CategorieGeree[] }) {
  const [ouvert, setOuvert] = useState<Ouvert>(null);
  const [ajoute, setAjoute] = useState("");
  const total = menu.reduce((n, c) => n + c.plats.length, 0);
  const nouveau = (categorie: string) => { setAjoute(""); setOuvert({ quoi: "plat", categorie, plat: null, cle: 0 }); };
  return (
    <>
      <Tete titre="Votre menu" phrase={total ? `${pluriel(total, "plat")}. Touchez un plat pour le modifier.` : "Ajoutez vos plats un par un. Les clients les verront avec leur prix."}>
        <button type="button" onClick={() => nouveau(menu[0].id)} className={cn(bouton, "bg-bleu text-white")}><IconPlus size={20} strokeWidth={2.2} />Ajouter un plat</button>
      </Tete>
      {menu.map((c, i) => (
        <section key={c.id} aria-label={c.nom} className="mt-9 first-of-type:mt-0">
          <div className="flex items-center justify-between gap-3 border-b-2 border-nuit pb-1">
            <h2 className="text-[1.45rem]">{c.nom}</h2>
            <button type="button" onClick={() => setOuvert({ quoi: "categorie", categorie: c, rang: i })} className="min-h-11 cursor-pointer px-1 underline">Modifier<span className="sr-only"> la catégorie {c.nom}</span></button>
          </div>
          <ul className="divide-y divide-filet">{c.plats.map((p) => <li key={p.id}><LignePlat slug={slug} p={p} onOuvrir={() => setOuvert({ quoi: "plat", categorie: c.id, plat: p, cle: 0 })} /></li>)}</ul>
          <button type="button" onClick={() => nouveau(c.id)} className="flex min-h-14 cursor-pointer items-center gap-2 font-medium text-bleu"><IconPlus size={19} strokeWidth={2.2} />Ajouter dans {c.nom}</button>
        </section>
      ))}
      <button type="button" onClick={() => setOuvert({ quoi: "categorie", categorie: null, rang: 0 })} className={cn(bouton, "mt-8 bg-azur text-nuit")}>Nouvelle catégorie</button>

      {ouvert?.quoi === "plat" && (
        <Feuille titre={ouvert.plat ? "Modifier le plat" : "Nouveau plat"} onFermer={() => setOuvert(null)}>
          {ajoute && <p role="status" className="mb-5 rounded-tuile bg-jaune px-4 py-3 font-medium">«&nbsp;{ajoute}&nbsp;» est au menu. Au suivant.</p>}
          <FormulairePlat key={ouvert.cle} slug={slug} menu={menu} depart={ouvert.categorie} plat={ouvert.plat} onFait={() => setOuvert(null)} onEncore={(nom, categorie) => { setAjoute(nom); setOuvert({ ...ouvert, categorie, cle: ouvert.cle + 1 }); }} />
        </Feuille>
      )}
      {ouvert?.quoi === "categorie" && <Feuille titre={ouvert.categorie ? "Modifier la catégorie" : "Nouvelle catégorie"} onFermer={() => setOuvert(null)}><FormulaireCategorie slug={slug} c={ouvert.categorie} rang={ouvert.rang} onFait={() => setOuvert(null)} /></Feuille>}
    </>
  );
}

function LignePlat({ slug, p, onOuvrir }: { slug: string; p: PlatGere; onOuvrir: () => void }) {
  const { erreur, attente, faire } = useOperation();
  return (
    <div className="py-3">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onOuvrir} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 text-left">
          <span className={cn("relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-tuile bg-azur text-taupe", !p.disponible && "opacity-50")}>{p.photo ? <Photo src={p.photo} alt="" sizes="64px" /> : <IconAssiette size={26} strokeWidth={1.4} />}</span>
          <span className="min-w-0"><span className={cn("block text-[1.1rem] leading-tight font-medium break-words", !p.disponible && "text-taupe")}>{p.nom}</span><span className="chiffres mt-0.5 block text-taupe">{prix(p.prix)}</span></span>
        </button>
        <button type="button" role="switch" aria-checked={p.disponible} aria-label={`${p.nom} : servi aujourd’hui`} disabled={attente} onClick={() => faire(() => servirPlat(slug, p.id, !p.disponible))} className="group flex min-h-11 shrink-0 cursor-pointer items-center gap-2 text-[0.92rem] disabled:opacity-60">
          <span className="max-sm:hidden">{p.disponible ? "Servi" : "Épuisé"}</span>
          <span aria-hidden className="block h-8 w-13 rounded-full bg-taupe/50 p-1 transition-colors group-aria-checked:bg-feuille"><span className="block size-6 rounded-full bg-white transition-transform group-aria-checked:translate-x-5" /></span>
        </button>
      </div>
      {!p.disponible && <p className="mt-1 text-[0.95rem] text-taupe sm:hidden">Épuisé pour l’instant</p>}
      <Erreur>{erreur}</Erreur>
    </div>
  );
}

function FormulairePlat({ slug, menu, depart, plat, onFait, onEncore }: { slug: string; menu: CategorieGeree[]; depart: string; plat: PlatGere | null; onFait: () => void; onEncore: (nom: string, categorie: string) => void }) {
  const [nom, setNom] = useState(plat?.nom ?? "");
  const [montant, setMontant] = useState(plat ? String(plat.prix) : "");
  const [categorie, setCategorie] = useState(depart);
  const [description, setDescription] = useState(plat?.description ?? "");
  const [photos, setPhotos] = useState<string[]>(plat?.photo ? [plat.photo] : []);
  const { erreur, attente, faire } = useOperation();
  const envoyer = (encore: boolean) => faire(
    () => enregistrerPlat(slug, { id: plat?.id ?? null, categorie, nom, description, prix: montant.trim() ? Number(montant.replace(/\s/g, "")) : NaN, photo: photos[0] ?? null }),
    () => (encore ? onEncore(nom.trim(), categorie) : onFait()),
  );
  return (
    <form className="grid gap-5" onSubmit={(ev) => { ev.preventDefault(); envoyer(!plat && (ev.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "encore"); }}>
      <ChoixPhotos photos={photos} onChange={setPhotos} max={1} label="Ajouter une photo" />
      <Ligne label="Nom du plat" value={nom} onChange={(ev) => setNom(ev.target.value)} minLength={2} maxLength={80} autoComplete="off" required />
      <Ligne label="Prix en FCFA" inputMode="numeric" value={montant} onChange={(ev) => setMontant(ev.target.value.replace(/[^\d\s]/g, ""))} maxLength={9} autoComplete="off" placeholder="1500" required />
      <Zone label="Catégorie">{(id) => <select id={id} value={categorie} onChange={(ev) => setCategorie(ev.target.value)} className={cn(saisie, "h-13")}>{menu.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}</select>}</Zone>
      <Zone label="Description" aide="Facultatif. Ce qu’il y a dans l’assiette.">{(id, a) => <textarea id={id} aria-describedby={a} rows={3} maxLength={400} value={description} onChange={(ev) => setDescription(ev.target.value)} className={cn(saisie, zoneTexte)} />}</Zone>
      <Erreur>{erreur}</Erreur>
      <div className="grid gap-2.5">
        <button type="submit" disabled={attente} className={cn(bouton, "w-full bg-bleu text-white")}>{attente ? "Enregistrement…" : plat ? "Enregistrer" : "Mettre au menu"}</button>
        {!plat && <button type="submit" value="encore" disabled={attente} className={cn(bouton, "w-full bg-azur text-nuit")}>Mettre au menu et en ajouter un autre</button>}
      </div>
      {plat && <div className="border-t border-filet pt-4"><Confirmer action="Retirer du menu" question="Le plat disparaîtra de votre menu. Ses anciens avis restent lisibles." oui="Retirer ce plat" onOui={() => faire(() => retirerPlat(slug, plat.id), onFait)} /></div>}
    </form>
  );
}

function FormulaireCategorie({ slug, c, rang, onFait }: { slug: string; c: CategorieGeree | null; rang: number; onFait: () => void }) {
  const [nom, setNom] = useState(c?.nom ?? "");
  const { erreur, attente, faire } = useOperation();
  return (
    <form className="grid gap-5" onSubmit={(ev) => { ev.preventDefault(); faire(() => enregistrerCategorie(slug, c?.id ?? null, nom), onFait); }}>
      <Ligne label="Nom de la catégorie" value={nom} onChange={(ev) => setNom(ev.target.value)} maxLength={60} autoComplete="off" placeholder="Grillades" required />
      <Erreur>{erreur}</Erreur>
      <button type="submit" disabled={attente} className={cn(bouton, "w-full bg-bleu text-white")}>{attente ? "Un instant…" : "Enregistrer"}</button>
      {c && rang > 0 && <button type="button" disabled={attente} onClick={() => faire(() => monterCategorie(slug, c.id), onFait)} className={cn(bouton, "w-full bg-azur text-nuit")}>Monter d’une place</button>}
      {c && <div className="border-t border-filet pt-4"><Confirmer action="Supprimer la catégorie" question="Elle doit être vide : déplacez d’abord ses plats." oui="Supprimer" onOui={() => faire(() => supprimerCategorie(slug, c.id), onFait)} /></div>}
    </form>
  );
}
