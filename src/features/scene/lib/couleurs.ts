import { Color } from "three";
import type { Salle } from "@/lib/types";

/**
 * Three.js ne comprend pas les classes Tailwind : on lit les couleurs des tokens
 * (src/styles/tokens.css) au moment du rendu, via une « sonde » invisible.
 *
 * Les classes sont écrites en entier ici : Tailwind les détecte et génère
 * les variables CSS correspondantes (sinon il pourrait les élaguer).
 */
const CLASSES_TOKENS = {
  sable: "text-sable",
  sableClair: "text-sable-clair",
  encre: "text-encre",
  dune: "text-dune",
  or: "text-or",
  lumiere: "text-lumiere",
  porte: "text-porte",
  brume: "text-brume",
  cielAubeHaut: "text-ciel-aube-haut",
  cielAubeBas: "text-ciel-aube-bas",
  cielMidiHaut: "text-ciel-midi-haut",
  cielMidiBas: "text-ciel-midi-bas",
  cielCouchantHaut: "text-ciel-couchant-haut",
  cielCouchantBas: "text-ciel-couchant-bas",
  salleSante: "text-salle-sante",
  salleEnvironnement: "text-salle-environnement",
  salleEspace: "text-salle-espace",
  salleNumerique: "text-salle-numerique",
  salleEducation: "text-salle-education",
  // Sprint 10 (lot 2) : avatar du mini-jeu
  peau: "text-peau",
  // Nuit de la Khaïma : étoiles, nuit, lumière chaude du passé (cuivre), froide du futur (turquoise)
  etoile: "text-etoile",
  nuit: "text-nuit",
  cuivre: "text-cuivre",
  turquoise: "text-turquoise",
  indigo: "text-indigo",
} as const;

export type CouleursScene = Record<keyof typeof CLASSES_TOKENS, Color>;

/** À appeler uniquement côté client (la scène est chargée avec ssr: false). */
export function lireCouleursTokens(): CouleursScene {
  const sonde = document.createElement("span");
  sonde.hidden = true;
  document.body.appendChild(sonde);

  const couleurs = {} as CouleursScene;
  for (const [nom, classe] of Object.entries(CLASSES_TOKENS) as [keyof CouleursScene, string][]) {
    sonde.className = classe;
    couleurs[nom] = new Color(getComputedStyle(sonde).color);
  }

  sonde.remove();
  return couleurs;
}

/** Couleur d'une salle (socles, formes). */
export function couleurSalle(c: CouleursScene, salle: Salle): Color {
  return {
    sante: c.salleSante,
    environnement: c.salleEnvironnement,
    espace: c.salleEspace,
    numerique: c.salleNumerique,
    education: c.salleEducation,
  }[salle];
}
