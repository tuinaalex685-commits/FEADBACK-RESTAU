import { Contenu, generateMetadata } from "./contenu";

export { generateMetadata };
export const revalidate = 60;

/** Sans recherche, la page est la même pour tous : elle reste prête. Avec une recherche, voir `recherche/`. */
export default function Page() {
  return <Contenu q={{}} />;
}
