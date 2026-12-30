import { Contenu, generateMetadata } from "../contenu";

export { generateMetadata };

export default async function Page({ searchParams }: PageProps<"/story/recherche">) {
  return <Contenu q={await searchParams} />;
}
