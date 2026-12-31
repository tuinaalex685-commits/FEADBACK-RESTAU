import type { Metadata, Viewport } from "next";
import { Archivo, Martian_Mono } from "next/font/google";
import { CHOIX } from "@/features/bienvenue/Bienvenue";
import { ToucherTot } from "@/features/site/ToucherTot";
import { URL_SITE } from "@/site";
import "./globals.css";

// Archivo : titres et corps, une seule police variable.
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

// Martian Mono : uniquement les vraies données (n° de ticket, heures, jetons).
const martian = Martian_Mono({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-martian",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(URL_SITE),
  // Preuve de propriété pour Google Search Console : publique par nature, à garder en ligne.
  verification: { google: "028jNk9XtZ7Zz7ry8IfJHcOw6oGJsBC3_8sCI8zbG3o" },
  title: { default: "TablePulse", template: "%s, TablePulse" },
  description: "Les avis de ceux qui ont vraiment mangé, restaurant par restaurant.",
  // Une page n'entre dans les moteurs de recherche que si elle le demande (`fiche({ indexer: true })`).
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#1557ff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${archivo.variable} ${martian.variable}`}
    >
      <body><script dangerouslySetInnerHTML={{ __html: CHOIX }} /><ToucherTot />{children}</body>
    </html>
  );
}
