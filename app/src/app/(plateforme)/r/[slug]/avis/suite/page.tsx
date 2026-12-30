import { Contenu, metadonnees } from "../contenu";

export const generateMetadata = async ({ params, searchParams }: PageProps<"/r/[slug]/avis/suite">) => metadonnees({ params, q: await searchParams });

export default async function Page({ params, searchParams }: PageProps<"/r/[slug]/avis/suite">) {
  return <Contenu params={params} q={await searchParams} />;
}
