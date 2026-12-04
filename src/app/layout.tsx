import type { Metadata, Viewport } from "next";
import { SonAmbiance } from "@/components/ui/SonAmbiance";
import { classesPolices } from "@/styles/polices";
import "./globals.css";

const DESCRIPTION =
  "Khaïma 2046, le musée du futur, ouvert à toutes et tous : les inventions, découvertes et aventures humaines de 2006 à 2046. La Nuit de l'Info 2026.";

export const metadata: Metadata = {
  metadataBase: new URL("https://medmahmoud32.github.io/nebrase-axopen/"),
  title: "Khaïma 2046 — le musée du futur",
  description: DESCRIPTION,
  // Partage sur les réseaux : image 1200 × 630 générée par `npm run images` (public/og.png)
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "Khaïma 2046",
    title: "Khaïma 2046 — le musée du futur",
    description: DESCRIPTION,
    url: "/",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Khaïma 2046, le musée du futur : une khaïma dans les dunes au lever du soleil",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Khaïma 2046 — le musée du futur",
    description: DESCRIPTION,
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  // Couleur de la barre du navigateur mobile : --color-sable (indigo). Les métadonnées n'acceptent pas var().
  themeColor: "#1d2a5e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${classesPolices} h-full antialiased`}>
      <body className="min-h-full">
        <a href="#contenu" className="lien-evitement">
          Aller au contenu
        </a>
        {children}
        {/* W2 : son d'ambiance (coupé par défaut), commun à toutes les pages */}
        <SonAmbiance />
      </body>
    </html>
  );
}
