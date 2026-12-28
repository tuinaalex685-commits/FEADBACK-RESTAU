import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Mon espace | TablePulse", robots: { index: false } };

/** Provisoire : l'espace client (points, visites, avis) arrive au lot 4 avec le parcours QR. */
export default function Compte() {
  return (
    <main id="contenu" className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6 py-16">
      <h1 className="text-[clamp(2.4rem,7vw,3.6rem)] font-extrabold leading-[0.95] tracking-tight [font-variation-settings:'wdth'_80]">Votre espace arrive bientôt</h1>
      <p className="mt-5 text-[1.05rem] leading-relaxed text-taupe">
        Ici, vous retrouverez vos visites, vos points de fidélité et vos avis dans chaque restaurant. Pour l&apos;instant, la maquette montre seulement les pages publiques.
      </p>
      <Link href="/r/le-verger-de-koulouba" className="mt-8 inline-flex min-h-12 w-fit items-center rounded-full bg-encre px-6 font-semibold text-papier">
        Revenir au restaurant de démonstration
      </Link>
    </main>
  );
}
