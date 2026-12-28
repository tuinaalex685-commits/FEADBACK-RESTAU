import type { ReactNode } from "react";

/** Fondu court à chaque changement de page. Opacité seule : rien ne bouge sous le doigt. */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="animate-page">{children}</div>;
}
