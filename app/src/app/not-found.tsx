import Link from "next/link";

export default function Introuvable() {
  return (
    <main className="grid min-h-dvh place-content-center gap-6 bg-jaune px-6 text-center text-nuit">
      <h1 className="titre-pub text-[clamp(3rem,13vw,8rem)] leading-[0.86]">Assiette vide</h1>
      <p className="text-xl font-semibold">Cette page n’existe pas, ou plus.</p>
      <Link href="/" className="mx-auto inline-flex min-h-13 items-center rounded-full bg-nuit px-7 font-extrabold text-white no-underline">Revenir à l’accueil</Link>
    </main>
  );
}
