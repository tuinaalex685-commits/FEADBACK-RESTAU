import Link from "next/link";

export default function Introuvable() {
  return (
    <main id="contenu" className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6 py-16">
      <h1 className="text-[clamp(2.4rem,7vw,3.6rem)] font-extrabold leading-[0.95] tracking-tight [font-variation-settings:'wdth'_80]">Cette page est introuvable</h1>
      <p className="mt-5 text-[1.05rem] leading-relaxed text-taupe">
        Le lien est peut-être incomplet, ou ce restaurant n&apos;est pas encore sur TablePulse. Vérifiez l&apos;adresse, ou repartez d&apos;un restaurant de la démonstration.
      </p>
      <Link href="/r/le-verger-de-koulouba" className="mt-8 inline-flex min-h-12 w-fit items-center rounded-full bg-encre px-6 font-semibold text-papier">
        Voir Le Verger de Koulouba
      </Link>
    </main>
  );
}
