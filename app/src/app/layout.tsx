import type { Metadata, Viewport } from "next";
import { Archivo, Martian_Mono } from "next/font/google";
import { ToucherTot } from "@/features/site/ToucherTot";
import { installation } from "@/installation";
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

const { restaurant } = installation;
export const metadata: Metadata = {
  metadataBase: new URL(URL_SITE),
  // Preuve de propriété pour Google Search Console : publique par nature, à garder en ligne.
  verification: { google: "028jNk9XtZ7Zz7ry8IfJHcOw6oGJsBC3_8sCI8zbG3o" },
  title: { default: `${restaurant.nom}, ${restaurant.ville}`, template: `%s, ${restaurant.nom}` },
  description: `${restaurant.accroche} Avis vérifiés, photos des clients et repas à découvrir.`,
  // Contenus d'exemple : le site n'entre pas dans les moteurs de recherche avant l'ouverture réelle.
  robots: installation.demo ? { index: false, follow: false } : undefined,
};

export const viewport: Viewport = {
  themeColor: "#1557ff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${archivo.variable} ${martian.variable}`}
    >
      <body><ToucherTot />{children}</body>
    </html>
  );
}
