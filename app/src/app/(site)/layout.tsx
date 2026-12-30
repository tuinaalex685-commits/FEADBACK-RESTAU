import type { ReactNode } from "react";
import { Nav } from "@/features/site/Nav";
import { Pied } from "@/features/site/Pied";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Nav salle />
      <main id="contenu" tabIndex={-1} className="overflow-x-clip outline-none">{children}</main>
      <Pied salle />
    </>
  );
}
