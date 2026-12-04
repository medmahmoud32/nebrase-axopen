import { MathUtils } from "three";
import { ANNEE_DEBUT, ANNEE_FIN, ANNEE_PORTE } from "@/lib/constantes";
import { OEUVRES } from "@/lib/oeuvres";

/**
 * Géométrie du chemin de lumière : il part de z = 0 (2006) et s'enfonce vers -z (2046).
 *
 * A7 (Sprint 7) : le chemin n'est plus « 10 unités par an ». Les œuvres sont très inégalement
 * réparties dans le temps (rien entre 2021 et 2031) : on voyait un seul stand minuscule en 2026.
 * Désormais, chaque ANNÉE REPÈRE (années des œuvres + 2006, la Porte 2026 et 2046) est séparée
 * de la suivante par ESPACEMENT unités ; les années intermédiaires sont interpolées.
 * Une année repère = un seul point z (les œuvres de la même année sont de part et d'autre du chemin).
 * La frise et l'année affichée restent en années.
 */
export const ESPACEMENT = 18;
export const LARGEUR_CHEMIN = 2.4;

/** Années repères, triées et sans doublon. */
const REPERES = [...new Set([ANNEE_DEBUT, ANNEE_PORTE, ANNEE_FIN, ...OEUVRES.map((o) => o.annee)])]
  .filter((a) => a >= ANNEE_DEBUT && a <= ANNEE_FIN)
  .sort((a, b) => a - b);

export const LONGUEUR_CHEMIN = (REPERES.length - 1) * ESPACEMENT;

/** Position z d'une année (décimale) sur le chemin. Au-delà des bornes : prolongée en ligne droite. */
export function anneeVersZ(annee: number): number {
  const dernier = REPERES.length - 1;
  if (annee <= REPERES[0]) return -((annee - REPERES[0]) / (REPERES[1] - REPERES[0])) * ESPACEMENT;
  if (annee >= REPERES[dernier]) {
    const pas = REPERES[dernier] - REPERES[dernier - 1];
    return -(dernier + (annee - REPERES[dernier]) / pas) * ESPACEMENT;
  }
  let i = 0;
  while (annee > REPERES[i + 1]) i++;
  const t = (annee - REPERES[i]) / (REPERES[i + 1] - REPERES[i]);
  return -(i + t) * ESPACEMENT;
}

/** Inverse de anneeVersZ : année décimale (bornée à 2006 → 2046) à partir d'une position z. */
export function anneeDepuisZ(z: number): number {
  const rang = MathUtils.clamp(-z / ESPACEMENT, 0, REPERES.length - 1);
  const i = Math.min(Math.floor(rang), REPERES.length - 2);
  const t = rang - i;
  return REPERES[i] + t * (REPERES[i + 1] - REPERES[i]);
}
