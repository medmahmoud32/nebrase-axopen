import localFont from "next/font/local";

/**
 * Polices du site via next/font (perf) : fichiers woff2 auto-hébergés, servis par le site
 * (les mêmes que Fontsource, lus dans node_modules : aucun téléchargement externe au build).
 * - display "swap" : le texte s'affiche tout de suite avec un repli aux métriques ajustées (pas de saut).
 * - Préchargement : les 2 polices (Unbounded sert aussi aux années, N° et compteurs).
 * - Variables CSS posées sur <html> : tokens.css (--font-titre, --font-texte, --font-chiffre) les utilise.
 * Sous-ensemble latin seulement : il couvre le français (é, è, ê, ç, ï, œ…).
 *
 * « Nuit de la Khaïma » : titres en Unbounded (large, géométrique, « 2046 »), texte en Nunito
 * (arrondie, chaleureuse, très lisible ; choisie par l'équipe : pas de grotesque géométrique). Variables. Les noms de variables (--police-titre, --police-texte) restent neutres :
 * changer de police = ce fichier.
 */
export const titre = localFont({
  src: "../../node_modules/@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2",
  weight: "200 900",
  display: "swap",
  variable: "--police-titre",
  fallback: ["system-ui", "sans-serif"],
  adjustFontFallback: "Arial",
});

export const texte = localFont({
  src: "../../node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2",
  weight: "200 1000",
  display: "swap",
  variable: "--police-texte",
  fallback: ["system-ui", "sans-serif"],
  adjustFontFallback: "Arial",
});

export const classesPolices = `${titre.variable} ${texte.variable}`;
