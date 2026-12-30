import { Contenu, metadonnees } from "./contenu";

export const revalidate = 60;
/** Aucune page fabriquée d'avance : chacune l'est à sa première visite, puis reste prête. */
export const generateStaticParams = () => [];
export const generateMetadata = ({ params }: PageProps<"/r/[slug]/avis">) => metadonnees({ params, q: {} });

export default function Page({ params }: PageProps<"/r/[slug]/avis">) {
  return <Contenu params={params} q={{}} />;
}
