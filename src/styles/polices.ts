import localFont from "next/font/local";

/**
 * Polices du site via next/font (perf) : fichiers woff2 auto-hébergés, servis par le site
 * (les mêmes que Fontsource, lus dans node_modules : aucun téléchargement externe au build).
 * - display "swap" : le texte s'affiche tout de suite avec un repli aux métriques ajustées (pas de saut).
 * - Préchargement : les 2 polices principales.
 * - Variables CSS posées sur <html> : tokens.css (--font-titre, --font-texte, --font-chiffre) les utilise.
 * Sous-ensemble latin seulement : il couvre le français (é, è, ê, ç, ï, œ…).
 *
 * Défi AXOPEN : titres en Bricolage Grotesque (grotesque expressive), texte en Atkinson Hyperlegible Next (variable 200-800),
 * dessinée par le Braille Institute pour les personnes malvoyantes (lettres très distinctes : I l 1, O 0).
 * Les noms de variables (--police-titre, --police-texte) restent neutres : changer de police = ce fichier.
 */
export const titre = localFont({
  src: "../../node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2",
  weight: "200 800",
  display: "swap",
  variable: "--police-titre",
  fallback: ["system-ui", "sans-serif"],
  adjustFontFallback: "Arial",
});

export const texte = localFont({
  src: "../../node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2",
  weight: "200 800",
  display: "swap",
  variable: "--police-texte",
  fallback: ["system-ui", "sans-serif"],
  adjustFontFallback: "Arial",
});

export const spaceMono = localFont({
  src: "../../node_modules/@fontsource/space-mono/files/space-mono-latin-700-normal.woff2",
  weight: "700",
  display: "swap",
  preload: false,
  variable: "--police-space-mono",
  fallback: ["ui-monospace", "monospace"],
  adjustFontFallback: false,
});

export const classesPolices = `${titre.variable} ${texte.variable} ${spaceMono.variable}`;
