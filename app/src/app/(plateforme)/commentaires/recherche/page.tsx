import { Contenu, generateMetadata } from "../contenu";

export { generateMetadata };

export default async function Page({ searchParams }: PageProps<"/commentaires/recherche">) {
  return <Contenu q={await searchParams} />;
}
