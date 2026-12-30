"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { APPRECIATIONS } from "@/domain/appreciations";
import type { Note } from "@/domain/types";
import { cn } from "@/ui/cn";
import { IconCroix, IconPhoto } from "@/ui/icons";
import { preparerPhoto } from "@/ui/photos";

export const saisie = "w-full rounded-tuile border-2 border-nuit bg-white px-4 text-lg font-medium text-nuit placeholder:text-taupe";
export const choix = "flex min-h-12 cursor-pointer items-center justify-center rounded-full border-2 border-nuit px-4 font-medium transition-colors has-checked:bg-jaune has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-bleu";

export const Erreur = ({ children }: { children?: ReactNode }) => (children ? <p role="alert" className="rounded-tuile bg-bissap-pale px-4 py-3 font-normal text-bissap">{children}</p> : null);

export function Zone({ label, aide, children }: { label: string; aide?: string; children: (id: string, aideId?: string) => ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-lg font-medium">{label}</label>
      {aide && <p id={`${id}-a`} className="mt-0.5 text-taupe">{aide}</p>}
      <div className="mt-2">{children(id, aide ? `${id}-a` : undefined)}</div>
    </div>
  );
}
export const Ligne = ({ label, aide, ...p }: { label: string; aide?: string } & ComponentProps<"input">) => (
  <Zone label={label} aide={aide}>{(id, a) => <input id={id} aria-describedby={a} className={cn(saisie, "h-13")} {...p} />}</Zone>
);

/** Le numéro sert à retrouver le compte ; il n'est jamais affiché. */
export const Telephone = (p: ComponentProps<"input">) => <Ligne label="Numéro de téléphone" aide="Il reste privé." type="tel" inputMode="tel" autoComplete="tel-national" placeholder="70 00 00 00" required {...p} />;

/** Une appréciation en cinq mots. Toucher le mot déjà choisi l'enlève. */
export function Mots({ legende, valeur, onChange, cache }: { legende: string; valeur: Note | null; onChange: (n: Note | null) => void; cache?: boolean }) {
  const nom = useId();
  return (
    <fieldset>
      <legend className={cache ? "sr-only" : "mb-2.5 text-xl font-semibold"}>{legende}</legend>
      <div className="flex flex-wrap gap-2">
        {APPRECIATIONS.map(({ note, mot }) => (
          <label key={note} className={choix}>
            <input type="radio" name={nom} className="sr-only" checked={valeur === note} onChange={() => onChange(note)} onClick={() => valeur === note && onChange(null)} />
            {mot}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function ChoixPhotos({ photos, onChange, max = 3, label }: { photos: string[]; onChange: (p: string[]) => void; max?: number; label: string }) {
  const [etat, setEtat] = useState<"" | "lit" | "refus">("");
  const ajouter = async (fichiers: File[]) => {
    setEtat("lit");
    const lues = await Promise.all(fichiers.slice(0, max - photos.length).map((f) => preparerPhoto(f)));
    const bonnes = lues.filter((x) => x !== null);
    setEtat(bonnes.length < lues.length ? "refus" : "");
    if (bonnes.length) onChange([...photos, ...bonnes]);
  };
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {photos.map((src, i) => (
          <div key={src.slice(-40) + i} className="relative size-28 overflow-hidden rounded-tuile bg-azur">
            {/* eslint-disable-next-line @next/next/no-img-element -- photo locale, encore jamais envoyée */}
            <img src={src} alt={`Photo ${i + 1}`} className="size-full object-cover" />
            <button type="button" onClick={() => onChange(photos.filter((_, k) => k !== i))} aria-label={`Retirer la photo ${i + 1}`} className="absolute top-1 right-1 grid size-11 cursor-pointer place-items-center rounded-full bg-nuit text-white"><IconCroix size={18} strokeWidth={2.4} /></button>
          </div>
        ))}
        {photos.length < max && (
          <label className="grid size-28 cursor-pointer place-content-center justify-items-center gap-1 rounded-tuile border-2 border-dashed border-nuit text-center text-[0.95rem] leading-tight font-medium has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-bleu">
            <IconPhoto size={26} strokeWidth={2} />
            {etat === "lit" ? "Un instant…" : label}
            <input type="file" accept="image/*" multiple={max > 1} className="sr-only" onChange={(ev) => { void ajouter([...(ev.target.files ?? [])]); ev.target.value = ""; }} />
          </label>
        )}
      </div>
      {etat === "refus" && <div className="mt-3"><Erreur>Cette photo n’a pas pu être lue. Essayez-en une autre.</Erreur></div>}
    </div>
  );
}
