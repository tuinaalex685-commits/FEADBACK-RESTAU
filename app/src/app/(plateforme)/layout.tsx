import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Nav } from "@/features/site/Nav";
import { Pied } from "@/features/site/Pied";

export const metadata: Metadata = {
  title: { default: "TablePulse, les avis de ceux qui ont vraiment mangé", template: "%s, TablePulse" },
  description: "Les restaurants, leurs menus et leurs prix, racontés par ceux qui y ont mangé.",
};

/** Cadre commun de la communauté TablePulse : la marque de la plateforme, pas celle d'un restaurant. */
export default function PlateformeLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Nav />
      <main id="contenu" tabIndex={-1} className="overflow-x-clip outline-none">{children}</main>
      <Pied />
    </>
  );
}
