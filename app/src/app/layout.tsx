import type { Metadata, Viewport } from "next";
import { Archivo, Brygada_1918, Martian_Mono } from "next/font/google";
import "./globals.css";

// Archivo : titres serrés (wdth 75) et corps (wdth 100), une seule police variable.
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

// Brygada 1918 italique : le seul mot-clé d'un titre, rien d'autre.
const brygada = Brygada_1918({
  subsets: ["latin"],
  style: ["italic"],
  variable: "--font-brygada",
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
  title: {
    default: "TablePulse",
    template: "%s · TablePulse",
  },
  description:
    "TablePulse : avis vérifiés, communauté et fidélisation pour les restaurants.",
};

export const viewport: Viewport = {
  themeColor: "#EFEBE5",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${archivo.variable} ${brygada.variable} ${martian.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
