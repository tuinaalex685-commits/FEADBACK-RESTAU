import { Contenu, generateMetadata } from "./contenu";

export { generateMetadata };
export const revalidate = 60;
/** Aucune page fabriquée d'avance : chacune l'est à sa première visite, puis reste prête. */
export const generateStaticParams = () => [];

export default function Page({ params }: PageProps<"/restaurants/[ville]">) {
  return <Contenu params={params} q={{}} />;
}
