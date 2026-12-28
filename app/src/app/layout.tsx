import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "TablePulse",
    template: "%s · TablePulse",
  },
  description:
    "TablePulse : avis vérifiés, communauté et fidélisation pour les restaurants.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
