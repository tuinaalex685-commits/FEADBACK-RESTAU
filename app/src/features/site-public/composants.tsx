import Image from "next/image";
import Link from "next/link";
import { ViewTransition, type ReactNode } from "react";
import type { ProfilPublic } from "@/data/source";
import type { Plat } from "@/domain/types";
import { cn } from "@/ui/cn";
import { IconAssiette, IconBulle, IconCoche, IconCoeur } from "@/ui/icons";
import { BoutonCoeur } from "./BoutonCoeur";
import type { CommentaireFil, PhotoFil, PlatAime } from "./fil";

/** Contenu d'une page : entre et sort avec la transition douce, l'en-tête ne bouge pas. */
export function ContenuPage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <ViewTransition enter="page-entree" exit="page-sortie" default="none">
      <main id="contenu" className={className}>
        {children}
      </main>
    </ViewTransition>
  );
}

/** La photo d'un plat porte le même nom de transition partout : elle se transforme d'une page à l'autre. */
export function PhotoPlat({ plat, sizes, className, priority }: { plat: Plat; sizes: string; className?: string; priority?: boolean }) {
  return (
    <ViewTransition name={`plat-${plat.restaurantId}-${plat.slug}`} share="morph" default="none">
      <div className={cn("relative overflow-hidden bg-filet/50", className)}>
        {plat.photo ? (
          <Image src={plat.photo} alt={plat.nom} fill sizes={sizes} quality={70} priority={priority} className="object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center text-taupe">
            <IconAssiette size={32} />
            <span className="sr-only">Pas encore de photo pour {plat.nom}</span>
          </div>
        )}
      </div>
    </ViewTransition>
  );
}

/** Couleurs des icônes sans photo : tirées du nom, toujours la même pour la même personne (texte papier AA). */
const TEINTES = ["#2f6b4f", "#7a4f00", "#b4233c", "#3b4f7a", "#6b3f6e", "#5f584f", "#1f5c5c", "#8a3b12"];
function teinte(nom: string) {
  let h = 0;
  for (const c of nom) h = (h * 31 + c.charCodeAt(0)) | 0;
  return TEINTES[Math.abs(h) % TEINTES.length];
}
const initiales = (nom: string) =>
  nom
    .split(/\s+/)
    .map((m) => m[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** Icône de profil. Volontairement pas un lien : on ne peut pas ouvrir le profil d'un client. */
export function Avatar({ profil, taille = 40, className }: { profil: ProfilPublic; taille?: number; className?: string }) {
  return (
    <span
      aria-hidden
      style={{ width: taille, height: taille, backgroundColor: profil.avatar ? undefined : teinte(profil.nom), fontSize: taille * 0.38 }}
      className={cn("relative grid shrink-0 place-items-center overflow-hidden rounded-full font-bold text-papier", className)}
    >
      {profil.avatar ? <Image src={profil.avatar} alt="" fill sizes={`${taille}px`} className="object-cover" /> : initiales(profil.nom)}
    </span>
  );
}

/** Commentaire façon TikTok : icône, nom, texte, plats cités ; le cœur à droite avec son compteur. */
export function Commentaire({ c, slug, sansPlats }: { c: CommentaireFil; slug: string; sansPlats?: boolean }) {
  return (
    <article className="flex gap-3 py-4">
      <Avatar profil={c.auteur} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 text-[0.88rem]">
          <span className="font-semibold text-encre">{c.auteur.nom}</span>
          <span className="inline-flex items-center gap-1 text-[0.78rem] font-medium text-feuille">
            <IconCoche size={13} />
            client servi ici
          </span>
        </p>
        <p className="mt-1 text-[1rem] leading-snug">{c.texte}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.82rem] text-taupe">
          <span>{c.quand}</span>
          {!sansPlats &&
            c.plats.slice(0, 3).map((p) => (
              <Link key={p.slug} href={`/r/${slug}/plats/${p.slug}`} className="inline-flex min-h-8 items-center rounded-full bg-papier px-2.5 font-medium text-encre ring-1 ring-filet transition-colors hover:ring-encre">
                {p.nom}
              </Link>
            ))}
        </div>
      </div>
      <BoutonCoeur id={c.id} total={c.likes} libelle={`le commentaire de ${c.auteur.nom}`} vertical />
    </article>
  );
}

/** Photo Story Time : le profil en haut, comme une publication ; le cœur en bas. */
export function CarteStory({ s, slug, sizes, haute }: { s: PhotoFil; slug: string; sizes: string; haute?: boolean }) {
  return (
    <figure className="overflow-hidden rounded-[22px] bg-papier ring-1 ring-filet/60">
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <Avatar profil={s.auteur} taille={32} />
        <p className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[0.88rem] font-semibold">{s.auteur.nom}</span>
          <span className="block text-[0.76rem] text-taupe">{s.quand}</span>
        </p>
      </div>
      <div className={cn("relative", haute ? "aspect-[4/5]" : "aspect-square")}>
        <Image src={s.photo} alt={s.legende} fill sizes={sizes} quality={70} className="object-cover" />
      </div>
      <figcaption className="flex items-start gap-2 px-3 py-2">
        <div className="min-w-0 flex-1 pt-2">
          <p className="text-[0.9rem] leading-snug">{s.legende}</p>
          {s.plat && (
            <Link href={`/r/${slug}/plats/${s.plat.slug}`} className="mt-1 inline-flex min-h-8 items-center text-[0.84rem] font-semibold underline decoration-resto decoration-2 underline-offset-4">
              {s.plat.nom}
            </Link>
          )}
        </div>
        <BoutonCoeur id={s.id} total={s.likes} libelle={`la photo de ${s.auteur.nom}`} />
      </figcaption>
    </figure>
  );
}

/** Carte d'un plat aimé : photo, nom, cœurs et commentaires. Le rang est une vraie suite, d'où le numéro. */
export function CartePlatAime({ p, slug, rang, niveau = 3 }: { p: PlatAime; slug: string; rang?: number; niveau?: 2 | 3 }) {
  // Le niveau du titre suit la page : h2 directement sous le h1 de « Plats aimés », h3 sous une section ailleurs.
  const Titre = niveau === 2 ? "h2" : "h3";
  return (
    <Link href={`/r/${slug}/plats/${p.plat.slug}`} className="group block">
      <div className="relative">
        <PhotoPlat plat={p.plat} sizes="(min-width: 1024px) 22vw, 60vw" className="aspect-[4/5] rounded-[22px]" />
        {rang !== undefined && (
          <span className="absolute left-3 top-3 grid h-9 min-w-9 place-items-center rounded-full bg-encre px-2 text-[0.95rem] font-extrabold text-papier chiffres">{rang}</span>
        )}
      </div>
      <Titre className="mt-3 text-[1.15rem] font-bold leading-tight decoration-resto decoration-2 underline-offset-4 group-hover:underline">{p.plat.nom}</Titre>
      <p className="mt-1 flex items-center gap-4 text-[0.86rem] text-taupe">
        <span className="inline-flex items-center gap-1.5">
          <IconCoeur plein size={16} className="text-coeur" />
          <span className="chiffres">{p.coeurs}</span>
          <span className="sr-only">j&apos;aime</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <IconBulle size={16} />
          <span className="chiffres">{p.commentaires}</span>
          <span className="sr-only">commentaires</span>
        </span>
      </p>
    </Link>
  );
}
