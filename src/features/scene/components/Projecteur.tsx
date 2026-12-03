import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, Color, ConeGeometry, DoubleSide, ShaderMaterial } from "three";
import { ambiance } from "../lib/ambiance";
import type { CouleursScene } from "../lib/couleurs";

const HAUTEUR = 4.2;
const RAYON_SOL = 1.25;

/** Une seule géométrie et une seule matière pour tous les stands (aucune allocation par stand) */
const geometrie = new ConeGeometry(RAYON_SOL, HAUTEUR, 32, 1, true);
const materiau = new ShaderMaterial({
  uniforms: { couleur: { value: new Color() } },
  vertexShader: /* glsl */ `
    varying float vHaut;
    void main() {
      vHaut = (position.y + ${(HAUTEUR / 2).toFixed(2)}) / ${HAUTEUR.toFixed(2)};
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 couleur;
    varying float vHaut;
    void main() {
      // Plus intense près de la source (en haut), s'efface vers le sol
      gl_FragColor = vec4(couleur, 0.03 + 0.13 * vHaut);
      #include <colorspace_fragment>
    }
  `,
  transparent: true,
  depthWrite: false,
  side: DoubleSide,
  blending: AdditiveBlending,
});

let derniereImage = -1;

/**
 * Nuit de la Khaïma : cône de lumière au-dessus de chaque vitrine.
 * Chaud (lumière dorée) avant 2026, turquoise au-delà de la Porte. Ne capte pas les clics.
 */
export function Projecteur({ c }: { c: CouleursScene }) {
  useFrame((etat) => {
    // Matière partagée : mise à jour une seule fois par image, quel que soit le nombre de stands
    if (etat.clock.elapsedTime === derniereImage) return;
    derniereImage = etat.clock.elapsedTime;
    materiau.uniforms.couleur.value.lerpColors(c.lumiere, c.turquoise, ambiance.futur);
  });
  return (
    <mesh
      geometry={geometrie}
      material={materiau}
      position-y={HAUTEUR / 2}
      userData={{ fixe: true }}
      raycast={() => null}
    />
  );
}
