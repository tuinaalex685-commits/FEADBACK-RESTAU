import { enTexte } from "@/domain/structure";

/** Données structurées de la page, écrites par le serveur. */
export const Structure = ({ noeuds }: { noeuds: Record<string, unknown>[] }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: enTexte(noeuds) }} />;
