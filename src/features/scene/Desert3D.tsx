"use client";

import { ScrollControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useMemo, useState } from "react";
import { AnneesAuSol } from "./components/AnneesAuSol";
import { Brouillard } from "./components/Brouillard";
import { CameraAdaptative, FOV_PAYSAGE } from "./components/CameraAdaptative";
import { CameraTemps } from "./components/CameraTemps";
import { CheminLumiere } from "./components/CheminLumiere";
import { Ciel } from "./components/Ciel";
import { Dunes } from "./components/Dunes";
import { FlecheGuide } from "./components/FlecheGuide";
import { FlechesSol } from "./components/FlechesSol";
import { HorlogeFutur } from "./components/HorlogeFutur";
import { Khaima } from "./components/Khaima";
import { Lanterne } from "./components/Lanterne";
import { Lumieres } from "./components/Lumieres";
import { MarcheScene } from "./components/MarcheScene";
import { Oeuvres } from "./components/Oeuvres";
import { Porte } from "./components/Porte";
import { PorteSortie } from "./components/PorteSortie";
import { Soleil } from "./components/Soleil";
import { Etoiles } from "./components/Etoiles";
import { paletteCiel } from "./lib/ciel";
import { lireCouleursTokens } from "./lib/couleurs";
import { LONGUEUR_CHEMIN } from "./lib/chemin";
import { MODE_NAVIGATION } from "./lib/layout";
import { usePrefereMoinsDeMouvement } from "./lib/mouvement";

/**
 * A7 (Sprint 7) : le chemin mesure 11 × 18 = 198 unités (au lieu de 400) : 5 « pages » de défilement,
 * soit environ 2 stands par hauteur d'écran. Trajet ← → d'un stand au suivant : < 1 s (lissage 0,25).
 */
// Sprint 10 : proportionnel à la longueur du chemin (198 unités → 5 pages) : même vitesse de défilement
const PAGES = Math.max(5, Math.round(LONGUEUR_CHEMIN / 39.6));
const LISSAGE = 0.25;

/**
 * Le désert en 3D. Chargé uniquement via Scene.tsx (next/dynamic, ssr: false).
 * prefers-reduced-motion : aucun lissage de caméra, transitions de lumière instantanées.
 */
export default function Desert3D({ onPret }: { onPret: () => void }) {
  const reduit = usePrefereMoinsDeMouvement();
  const c = useMemo(() => {
    const t = lireCouleursTokens();
    return {
      ...t,
      duneMoyenne: t.dune.clone().lerp(t.brume, 0.2),
      // Nuit : crêtes indigo éclaircies (pas de brun) ; la lumière chaude les dore avant 2026
      duneCrete: t.dune.clone().lerp(t.brume, 0.45),
      // Brume du futur, éclaircie vers le sable : horizon et brouillard
      brumeClaire: t.brume.clone().lerp(t.sable, 0.45),
    };
  }, []);
  const palette = useMemo(() => paletteCiel(c), [c]);
  // Perf mobile : densité de pixels limitée à 1,5 et pas d'antialiasing (écran tactile ou étroit)
  const [mobile] = useState(() => window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768);

  return (
    <Canvas
      flat
      dpr={mobile ? [1, 1.5] : [1, 2]}
      gl={{ antialias: !mobile, powerPreference: mobile ? "low-power" : "high-performance" }}
      camera={{ position: [0, 1.7, 8], fov: FOV_PAYSAGE, near: 0.1, far: 4000 }}
      onCreated={onPret}
    >
      <HorlogeFutur reduit={reduit} />
      <CameraAdaptative />
      <color attach="background" args={[c.sable]} />
      <fog attach="fog" args={[c.sable, 40, 450]} />
      <Brouillard palette={palette} brume={c.brumeClaire} />

      <Lumieres c={c} />

      <Ciel palette={palette} brume={c.brumeClaire} />
      {/* Nuit de la Khaïma : la lune (même place que le soleil) et le ciel étoilé */}
      <Soleil coeur={c.etoile} halo={c.lumiere} />
      <Etoiles couleur={c.etoile} reduit={reduit} />
      <Dunes couleurs={[c.dune, c.duneMoyenne, c.duneCrete]} />
      <CheminLumiere lumiere={c.lumiere} bord={c.or} />
      <AnneesAuSol eteinte={c.or} allumee={c.lumiere} reduit={reduit} />
      <Porte c={c} />
      <Khaima c={c} />
      <Lanterne c={c} />
      <FlecheGuide c={c} />
      <PorteSortie c={c} />

      <ScrollControls pages={PAGES} damping={reduit ? 0 : LISSAGE} style={{ scrollbarWidth: "none" }}>
        <CameraTemps />
        <Oeuvres couleurs={c} />
        {/* J2 (mode jeu) : marche continue avec ▲ ▼ maintenus */}
        {MODE_NAVIGATION === "jeu" ? <MarcheScene /> : null}
      </ScrollControls>

      {/* Sprint 10 (lot 2) : mode jeu seulement (l'avatar et le guide vivent dans l'interface, en 2D) */}
      {MODE_NAVIGATION === "jeu" ? <FlechesSol couleur={c.lumiere} reduit={reduit} /> : null}
    </Canvas>
  );
}
