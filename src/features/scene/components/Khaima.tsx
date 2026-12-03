import { DoubleSide } from "three";
import type { CouleursScene } from "../lib/couleurs";
import { courbe, KHAIMA, KHAIMA_VISIBLE } from "../lib/layout";

/**
 * A5 (Sprint 7) : la khaïma est À CÔTÉ du départ, vue de l'extérieur (la caméra ne la traverse plus).
 * 10 unités devant la caméra de 2006, à 9 unités à gauche du chemin, entrée ouverte tournée vers lui.
 * Elle ne masque ni le premier stand (2007, à ~28 unités, à 3,4 du chemin) ni la Porte (dans l'axe).
 */
const Z_KHAIMA = KHAIMA.z;
const ECART = KHAIMA.ecart;
/** Dimensions locales : largeur le long du chemin, profondeur vers l'extérieur */
const LARGEUR = 7;
const PROFONDEUR = 5;
const HAUTEUR_BORD = 2.4;
const HAUTEUR_TOIT = 1.8;

/**
 * Khaïma mauritanienne low-poly, toile claire (sable clair) à bandes or, jamais de pan sombre.
 * Toit bas à 4 pans, fond et côtés drapés, entrée ouverte, deux mâts, tapis devant l'entrée.
 * Aucun événement souris : elle ne bloque aucun clic. KHAIMA_VISIBLE (layout.ts) la retire.
 */
export function Khaima({ c }: { c: CouleursScene }) {
  if (!KHAIMA_VISIBLE) return null;

  const demiL = LARGEUR / 2;
  const demiP = PROFONDEUR / 2;

  return (
    // Rotation d'un quart de tour : l'avant local (+z) regarde le chemin (+x)
    <group position={[courbe(Z_KHAIMA) + ECART, 0, Z_KHAIMA]} rotation-y={Math.PI / 2}>
      {/* Toit : cône à 4 côtés tourné de 45° = carré de côté 2, étiré en LARGEUR × PROFONDEUR */}
      <group position-y={HAUTEUR_BORD + HAUTEUR_TOIT / 2} scale={[demiL, 1, demiP]}>
        <mesh rotation-y={Math.PI / 4}>
          <coneGeometry args={[Math.SQRT2, HAUTEUR_TOIT, 4, 1, true]} />
          <meshLambertMaterial color={c.etoile} side={DoubleSide} flatShading />
        </mesh>
      </group>

      {/* Bandes or sur le toit (de la pointe vers l'avant) et liseré du bord */}
      {[-1.2, 0, 1.2].map((x) => (
        <mesh
          key={`bande-${x}`}
          position={[x * 0.9, HAUTEUR_BORD + HAUTEUR_TOIT / 2 + 0.02, demiP / 2]}
          rotation-x={Math.atan2(HAUTEUR_TOIT, demiP)}
        >
          <boxGeometry args={[0.22, 0.04, Math.hypot(HAUTEUR_TOIT, demiP)]} />
          <meshBasicMaterial color={c.or} />
        </mesh>
      ))}
      {[
        { pos: [0, HAUTEUR_BORD, demiP] as const, taille: [LARGEUR, 0.14, 0.14] as const },
        { pos: [0, HAUTEUR_BORD, -demiP] as const, taille: [LARGEUR, 0.14, 0.14] as const },
        { pos: [demiL, HAUTEUR_BORD, 0] as const, taille: [0.14, 0.14, PROFONDEUR] as const },
        { pos: [-demiL, HAUTEUR_BORD, 0] as const, taille: [0.14, 0.14, PROFONDEUR] as const },
      ].map((b) => (
        <mesh key={b.pos.join(":")} position={[...b.pos]}>
          <boxGeometry args={[...b.taille]} />
          <meshBasicMaterial color={c.or} />
        </mesh>
      ))}

      {/* Fond drapé (toile claire) avec deux bandes or verticales */}
      <mesh position={[0, HAUTEUR_BORD / 2, -demiP]}>
        <planeGeometry args={[LARGEUR, HAUTEUR_BORD]} />
        <meshLambertMaterial color={c.dune} side={DoubleSide} />
      </mesh>
      {[-1.5, 1.5].map((x) => (
        <mesh key={`fond-${x}`} position={[x, HAUTEUR_BORD / 2, -demiP + 0.02]}>
          <planeGeometry args={[0.25, HAUTEUR_BORD]} />
          <meshBasicMaterial color={c.or} side={DoubleSide} />
        </mesh>
      ))}

      {/* Côtés drapés, relevés à mi-hauteur */}
      {[-1, 1].map((cote) => (
        <mesh
          key={cote}
          position={[cote * demiL, HAUTEUR_BORD - 0.6, 0]}
          rotation={[0, Math.PI / 2, cote * 0.15]}
        >
          <planeGeometry args={[PROFONDEUR, 1.2]} />
          <meshLambertMaterial color={c.dune} side={DoubleSide} />
        </mesh>
      ))}

      {/* Deux mâts */}
      {[-1, 1].map((cote) => (
        <mesh key={`mat-${cote}`} position={[cote * 1.2, (HAUTEUR_BORD + HAUTEUR_TOIT * 0.7) / 2, 0]}>
          <cylinderGeometry args={[0.07, 0.09, HAUTEUR_BORD + HAUTEUR_TOIT * 0.7, 6]} />
          <meshLambertMaterial color={c.or} />
        </mesh>
      ))}

      {/* Tapis devant l'entrée (liseré or, centre porte) */}
      <mesh position={[0, 0.045, demiP + 1.2]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[3.4, 2.2]} />
        <meshBasicMaterial color={c.or} />
      </mesh>
      <mesh position={[0, 0.05, demiP + 1.2]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[3, 1.8]} />
        <meshBasicMaterial color={c.porte} />
      </mesh>
    </group>
  );
}
