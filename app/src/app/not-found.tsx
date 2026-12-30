import Link from "next/link";

export default function Introuvable() {
  return (
    <main className="grid min-h-dvh place-content-center gap-6 bg-nuit px-6 text-center text-white">
      <h1 className="titre-pub text-[clamp(2rem,8vw,3.25rem)] leading-[1.05]">Assiette vide</h1>
      <p className="text-xl font-normal">Cette page n’existe pas, ou plus.</p>
      <Link href="/" className="mx-auto inline-flex min-h-13 items-center rounded-full bg-jaune px-7 font-medium text-nuit no-underline">Revenir à l’accueil</Link>
    </main>
  );
}
