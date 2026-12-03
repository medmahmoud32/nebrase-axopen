import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, type ShaderMaterial } from "three";

const NOMBRE = 700;
const RAYON = 1200; // à l'intérieur du ciel (1500)

const vertexShader = /* glsl */ `
  attribute float taille;
  attribute float phase;
  uniform float temps;
  uniform float scintille;
  varying float vEclat;
  void main() {
    // Scintillement lent (≈ 4 à 9 s par cycle) ; figé si mouvement réduit
    vEclat = 0.65 + 0.35 * sin(temps * (0.7 + phase * 0.8) + phase * 6.2831) * scintille;
    gl_PointSize = taille;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 couleur;
  varying float vEclat;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * vEclat;
    gl_FragColor = vec4(couleur, a);
    #include <colorspace_fragment>
  }
`;

/**
 * Nuit de la Khaïma : ciel étoilé (une seule géométrie de points, un seul appel de dessin).
 * Étoiles sur la moitié haute du ciel, plus denses vers le zénith. Mouvement réduit : pas de scintillement.
 */
export function Etoiles({ couleur, reduit }: { couleur: Color; reduit: boolean }) {
  const materiau = useRef<ShaderMaterial>(null);
  const geometrie = useMemo(() => {
    // Pseudo-hasard déterministe : même ciel à chaque visite
    let graine = 7;
    const hasard = () => ((graine = (graine * 16807) % 2147483647) - 1) / 2147483646;
    const positions = new Float32Array(NOMBRE * 3);
    const tailles = new Float32Array(NOMBRE);
    const phases = new Float32Array(NOMBRE);
    for (let i = 0; i < NOMBRE; i++) {
      const azimut = hasard() * Math.PI * 2;
      const hauteur = 0.06 + Math.pow(hasard(), 0.8) * 0.94; // au-dessus de l'horizon
      const r = Math.sqrt(1 - hauteur * hauteur);
      positions.set([Math.cos(azimut) * r * RAYON, hauteur * RAYON, Math.sin(azimut) * r * RAYON], i * 3);
      tailles[i] = 1.5 + Math.pow(hasard(), 3) * 3.5;
      phases[i] = hasard();
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(positions, 3));
    g.setAttribute("taille", new BufferAttribute(tailles, 1));
    g.setAttribute("phase", new BufferAttribute(phases, 1));
    return g;
  }, []);
  const uniforms = useMemo(
    () => ({ temps: { value: 0 }, scintille: { value: 1 }, couleur: { value: couleur.clone() } }),
    [couleur],
  );

  useFrame((etat) => {
    const m = materiau.current;
    if (!m) return;
    m.uniforms.temps.value = reduit ? 0 : etat.clock.elapsedTime;
    m.uniforms.scintille.value = reduit ? 0 : 1;
  });

  return (
    <points geometry={geometrie} frustumCulled={false} renderOrder={0}>
      <shaderMaterial
        ref={materiau}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  );
}
