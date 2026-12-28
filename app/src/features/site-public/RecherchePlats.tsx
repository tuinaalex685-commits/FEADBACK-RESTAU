"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/ui/cn";
import { IconAssiette, IconLoupe } from "@/ui/icons";
import { bloquerDefilement } from "./DefilementDoux";

export type PlatRecherche = {
  slug: string;
  nom: string;
  categorie: string;
  description: string;
  prix: string;
  photo: string | null;
  /** Ce que les clients en disent, en une ligne : « 12 commentaires ». */
  resume: string | null;
};

const sansAccents = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/**
 * Recherche d'un plat de CE restaurant (fenêtre native <dialog> : focus piégé, Échap, retour du focus).
 * Insensible aux accents : « tô », « to » et « TO » trouvent le même plat. Flèches + Entrée au clavier.
 */
export function RecherchePlats({ slug, plats, ouvert, onFermer }: { slug: string; plats: PlatRecherche[]; ouvert: boolean; onFermer: () => void }) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const champ = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [requete, setRequete] = useState("");
  const [choix, setChoix] = useState(0);
  const idListe = useId();

  useEffect(() => {
    const d = dialogue.current;
    if (!d) return;
    if (ouvert && !d.open) {
      d.showModal();
      bloquerDefilement(true);
      requestAnimationFrame(() => champ.current?.focus());
    } else if (!ouvert && d.open) d.close();
  }, [ouvert]);

  const resultats = useMemo(() => {
    const q = sansAccents(requete.trim());
    if (!q) return plats;
    const mots = q.split(/\s+/);
    return plats
      .map((p) => {
        const nom = sansAccents(p.nom);
        const tout = `${nom} ${sansAccents(p.categorie)} ${sansAccents(p.description)}`;
        if (!mots.every((m) => tout.includes(m))) return null;
        return { p, score: nom.startsWith(q) ? 0 : nom.includes(q) ? 1 : 2 };
      })
      .filter((x): x is { p: PlatRecherche; score: number } => x !== null)
      .sort((a, b) => a.score - b.score)
      .map((x) => x.p);
  }, [requete, plats]);

  const aller = (p: PlatRecherche) => {
    onFermer();
    router.push(`/r/${slug}/plats/${p.slug}`);
  };

  const touche = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setChoix((c) => Math.min(c + 1, resultats.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setChoix((c) => Math.max(c - 1, 0));
    } else if (e.key === "Enter" && resultats[choix]) {
      e.preventDefault();
      aller(resultats[choix]);
    }
  };

  // Garde l'option choisie visible en faisant défiler LA LISTE seulement. scrollIntoView ferait aussi
  // défiler l'écran du téléphone : la fenêtre remontait et le doigt ratait le plat touché.
  useEffect(() => {
    const liste = document.getElementById(idListe);
    const option = document.getElementById(`${idListe}-${choix}`);
    if (!liste || !option) return;
    if (option.offsetTop < liste.scrollTop) liste.scrollTop = option.offsetTop;
    else if (option.offsetTop + option.offsetHeight > liste.scrollTop + liste.clientHeight)
      liste.scrollTop = option.offsetTop + option.offsetHeight - liste.clientHeight;
  }, [choix, idListe]);

  return (
    <dialog
      ref={dialogue}
      aria-label="Chercher un plat"
      onClose={() => {
        bloquerDefilement(false);
        setRequete("");
        setChoix(0);
        onFermer();
      }}
      onClick={(e) => e.target === dialogue.current && dialogue.current?.close()}
      className="m-0 mx-auto mt-[8vh] w-[calc(100vw_-_1.5rem)] max-w-[40rem] overflow-hidden rounded-[26px] bg-papier p-0 text-encre shadow-flottant backdrop:bg-encre/45 backdrop:backdrop-blur-sm open:animate-toast"
    >
      <div className="flex items-center gap-3 border-b border-filet px-5">
        <IconLoupe size={20} className="text-taupe" />
        <input
          ref={champ}
          value={requete}
          onChange={(e) => {
            setRequete(e.target.value);
            setChoix(0);
          }}
          onKeyDown={touche}
          role="combobox"
          aria-expanded="true"
          aria-controls={idListe}
          aria-activedescendant={resultats[choix] ? `${idListe}-${choix}` : undefined}
          aria-label="Nom d'un plat, d'une catégorie ou d'un ingrédient"
          placeholder="Poulet, tô, bissap…"
          className="h-16 flex-1 bg-transparent text-[1.1rem] outline-none placeholder:text-taupe"
        />
        <kbd className="rounded-md px-1.5 py-0.5 font-data text-[0.7rem] text-taupe ring-1 ring-filet">Échap</kbd>
      </div>

      <ul id={idListe} role="listbox" aria-label="Plats trouvés" className="relative max-h-[min(60vh,28rem)] overflow-y-auto p-2">
        {resultats.map((p, i) => (
          <li
            key={p.slug}
            id={`${idListe}-${i}`}
            role="option"
            aria-selected={i === choix}
            onPointerMove={() => setChoix(i)}
            onClick={() => aller(p)}
            className={cn("flex cursor-pointer items-center gap-3 rounded-2xl p-2 pr-3 transition-colors", i === choix ? "bg-encre text-papier" : "")}
          >
            <span className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-farine text-taupe">
              {p.photo ? <Image src={p.photo} alt="" fill sizes="56px" quality={70} className="object-cover" /> : <IconAssiette size={22} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{p.nom}</span>
              <span className={cn("block truncate text-[0.85rem]", i === choix ? "text-papier/70" : "text-taupe")}>{p.categorie}</span>
            </span>
            <span className="text-right text-[0.85rem]">
              <span className="block font-data chiffres">{p.prix}</span>
              {p.resume && <span className={cn("block", i === choix ? "text-papier/80" : "text-taupe")}>{p.resume}</span>}
            </span>
          </li>
        ))}
        {resultats.length === 0 && (
          <li className="px-4 py-10 text-center text-taupe">
            Aucun plat ne correspond à « {requete} ». Essayez un ingrédient : arachide, mil, poisson…
          </li>
        )}
      </ul>
    </dialog>
  );
}
