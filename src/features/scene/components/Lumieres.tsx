import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { DirectionalLight, HemisphereLight } from "three";
import { ambiance } from "../lib/ambiance";
import type { CouleursScene } from "../lib/couleurs";
import { POSITION_SOLEIL } from "./Soleil";

/**
 * Éclairage physique de three.js : une lumière d'intensité 1 ne rend que 1/π de la couleur.
 * Nuit de la Khaïma : clair de lune, plus doux qu'en plein jour, mais les dunes restent lisibles.
 */
const INTENSITE_CIEL = Math.PI * 0.85;
const INTENSITE_LUNE = Math.PI * 0.45;

/**
 * Lumières de la scène, la nuit.
 * Avant 2026 : lumière chaude (étoile teintée d'or). Au-delà de la Porte : turquoise, plus froide.
 */
export function Lumieres({ c }: { c: CouleursScene }) {
  const ciel = useRef<HemisphereLight>(null);
  const lune = useRef<DirectionalLight>(null);
  const [chaude, froide] = useMemo(
    () => [c.etoile.clone().lerp(c.or, 0.3), c.etoile.clone().lerp(c.turquoise, 0.55)],
    [c],
  );

  useFrame(() => {
    const f = ambiance.futur;
    if (ciel.current) {
      ciel.current.color.lerpColors(chaude, froide, f);
      ciel.current.intensity = INTENSITE_CIEL * (1 - 0.15 * f);
    }
    if (lune.current) {
      lune.current.color.lerpColors(chaude, froide, f);
      lune.current.intensity = INTENSITE_LUNE * (1 - 0.3 * f);
    }
  });

  return (
    <>
      <hemisphereLight ref={ciel} args={[chaude, c.indigo, INTENSITE_CIEL]} />
      <directionalLight ref={lune} position={POSITION_SOLEIL} color={chaude} intensity={INTENSITE_LUNE} />
    </>
  );
}
