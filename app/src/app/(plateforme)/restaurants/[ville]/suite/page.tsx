import { Contenu, generateMetadata } from "../contenu";

export { generateMetadata };

export default async function Page({ params, searchParams }: PageProps<"/restaurants/[ville]/suite">) {
  return <Contenu params={params} q={await searchParams} />;
}
