import { MathUtils } from "three";
import { ANNEE_DEBUT, ANNEE_FIN } from "@/lib/constantes";
import type { Oeuvre } from "@/lib/types";
import { anneeDepuisZ, anneeVersZ, LARGEUR_CHEMIN, LONGUEUR_CHEMIN } from "./chemin";

/**
 * Placement dans le temps et dans l'espace (US-2.2, US-2.3).
 * La caméra se tient sur l'année courante ; chaque œuvre est posée un peu plus loin
 * que son année, pour être bien visible quand la caméra s'arrête sur cette année.
 * A7 (Sprint 7) : correspondance année ↔ distance dans chemin.ts (années repères espacées de 18).
 */

/** Distance entre la caméra et le repère de son année. */
const RECUL_CAMERA = 8;
/** Distance du regard devant la caméra, et sa légère plongée (horizon vers le milieu de l'écran). */
export const PORTEE_REGARD = 68;
export const PLONGEE = 0.3;

/**
 * Avance des œuvres par rapport au repère de leur année.
 * B5 (Sprint 5) : 4 → 2. L'œuvre de l'année courante est à 10 unités de la caméra (au lieu de 12) :
 * plus grande à l'écran, et encore entière en portrait. La caméra (RECUL_CAMERA) ne bouge pas :
 * la Porte et son message restent au même endroit.
 */
const AVANCE_OEUVRE = 2;
/**
 * B5 : agrandissement des stands (socle + forme ou vitrine + plaque). Réglable.
 * A7 (Sprint 7) : 1,2 → 1,35. Le stand de l'année courante est à 10 unités : environ 20 % de la hauteur.
 */
export const ECHELLE_STAND = 1.35;
const ECART_LATERAL = LARGEUR_CHEMIN / 2 + 2.2;
/** Décalage en profondeur quand plusieurs œuvres partagent la même année et le même côté. */
const ECART_MEME_ANNEE = 5;
/**
 * Deux œuvres de la même année, de part et d'autre du chemin (2007 : smartphone et Muraille verte) :
 * la seconde est posée un peu plus loin, pour que les deux stands et leurs panneaux « 2007 » ne soient
 * pas côte à côte.
 */
const DECALAGE_PAIRE = 4;

/**
 * ═══ W3 (finalisation) : COURBE DU CHEMIN ═══
 * Amplitude du virage, de part et d'autre de l'axe (unités 3D). 0 = chemin parfaitement droit
 * (comportement des sprints 2 à 5). Tout suit cette courbe : chemin, stands, caméra, Porte,
 * porte de sortie, couloir des dunes, flèche de Mariem.
 */
export const AMPLITUDE_COURBE = 2.2;
/** Longueur d'un virage complet (gauche puis droite), en unités : 14 ans. */
const LONGUEUR_VIRAGE = 140;

/** Décalage latéral du chemin à la profondeur z. */
export function courbe(z: number): number {
  return AMPLITUDE_COURBE * Math.sin((z / LONGUEUR_VIRAGE) * Math.PI * 2);
}

/** Pente de la courbe (dx/dz), pour orienter le regard dans l'axe du chemin. */
export function penteCourbe(z: number): number {
  return AMPLITUDE_COURBE * ((Math.PI * 2) / LONGUEUR_VIRAGE) * Math.cos((z / LONGUEUR_VIRAGE) * Math.PI * 2);
}

/**
 * Sprint 10 : mode de navigation (« jeu » ou « defilement »). La ligne à changer est dans
 * src/lib/mode.ts (module léger, lu aussi par l'accueil et le choix du guide).
 */
export { MODE_NAVIGATION, type ModeNavigation } from "@/lib/mode";

/** D1 (Sprint 6) : khaïma 3D à l'entrée du chemin en 2006. false = la retirer d'un coup. */
export const KHAIMA_VISIBLE = true;
/**
 * A5 (Sprint 7) : emplacement de la khaïma, À CÔTÉ du départ (10 unités devant la caméra de 2006,
 * 9 unités à gauche du chemin). Les dunes sont aplanies dans ce rayon (Dunes.tsx).
 */
export const KHAIMA = { z: RECUL_CAMERA - 10, ecart: -9, rayon: 6 } as const;

/**
 * Défilement (0 → 1) vers année décimale (2006 → 2046).
 * A7 (Sprint 7) : le défilement parcourt la DISTANCE de façon régulière ; l'année affichée avance
 * donc plus vite là où il n'y a pas d'œuvre (2021 → 2026 → 2031…).
 */
export function offsetVersAnnee(offset: number): number {
  return anneeDepuisZ(-MathUtils.clamp(offset, 0, 1) * LONGUEUR_CHEMIN);
}

/** Année vers défilement (0 → 1). */
export function anneeVersOffset(annee: number): number {
  return MathUtils.clamp(-anneeVersZ(annee) / LONGUEUR_CHEMIN, 0, 1);
}

/**
 * R1 (Sprint 7) : vérification en développement seulement (rien en production).
 * Pour 2006 → 2046 par demi-année : offsetVersAnnee(anneeVersOffset(a)) ≈ a, et le chemin avance
 * toujours dans le même sens (anneeVersZ strictement décroissante). Erreur explicite sinon.
 */
function verifierCorrespondance() {
  const erreurs: string[] = [];
  let zPrecedent = Infinity;
  for (let a = ANNEE_DEBUT; a <= ANNEE_FIN; a += 0.5) {
    const retour = offsetVersAnnee(anneeVersOffset(a));
    if (Math.abs(retour - a) > 1e-6) erreurs.push(`${a} → offset → ${retour}`);
    const z = anneeVersZ(a);
    if (!(z < zPrecedent)) erreurs.push(`anneeVersZ(${a}) = ${z} n'avance pas (précédent ${zPrecedent})`);
    zPrecedent = z;
  }
  if (erreurs.length) console.error("[layout] correspondance année ↔ défilement incorrecte :", erreurs);
}

/** Position z de la caméra pour une année décimale. */
export function positionCamera(annee: number): number {
  return anneeVersZ(annee) + RECUL_CAMERA;
}

/** Inverse de positionCamera : année décimale à partir de la position z de la caméra. */
export function anneeDepuisCameraZ(z: number): number {
  return anneeDepuisZ(z - RECUL_CAMERA);
}

export type Placement = {
  oeuvre: Oeuvre;
  position: [number, number, number];
  /** -1 = à gauche du chemin, 1 = à droite */
  cote: -1 | 1;
};

/**
 * Alterne gauche / droite dans l'ordre chronologique. Les œuvres doivent être triées par année.
 * A7 (Sprint 7) : les œuvres d'une même année (2007 : smartphone et Muraille verte) partagent le
 * même année, l'une à gauche et l'autre à droite du chemin, la seconde un peu plus loin (DECALAGE_PAIRE).
 * Une 3e œuvre la même année serait reculée.
 */
export function placerOeuvres(oeuvres: Oeuvre[]): Placement[] {
  const cotesParAnnee = new Map<number, (-1 | 1)[]>();
  let prochain: -1 | 1 = -1;

  return oeuvres.map((oeuvre) => {
    const pris = cotesParAnnee.get(oeuvre.annee) ?? [];
    let cote: -1 | 1 = prochain;
    if (pris.includes(cote) && !pris.includes(-cote as -1 | 1)) cote = -cote as -1 | 1;
    const rang = pris.filter((c) => c === cote).length;
    cotesParAnnee.set(oeuvre.annee, [...pris, cote]);
    prochain = -cote as -1 | 1;

    const seconde = pris.length > 0 && rang === 0;
    const z =
      anneeVersZ(oeuvre.annee) - AVANCE_OEUVRE - rang * ECART_MEME_ANNEE - (seconde ? DECALAGE_PAIRE : 0);
    return { oeuvre, cote, position: [courbe(z) + cote * ECART_LATERAL, 0, z] };
  });
}

// R1 : vérifié une fois au chargement du module, en développement seulement
if (process.env.NODE_ENV !== "production") verifierCorrespondance();
