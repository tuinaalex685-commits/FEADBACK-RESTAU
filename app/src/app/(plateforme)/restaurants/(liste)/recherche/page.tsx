import { Contenu, generateMetadata } from "../contenu";

export { generateMetadata };

export default async function Page({ searchParams }: PageProps<"/restaurants/recherche">) {
  return <Contenu q={await searchParams} />;
}
