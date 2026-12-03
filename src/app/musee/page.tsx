import type { Metadata } from "next";
import { Galerie } from "@/features/galerie";
import { Visite } from "@/features/guide";
import { CoucheJeu, HudMission, MenuJeu, PastilleMission, Piste } from "@/features/jeu";
import { MODE_NAVIGATION, Scene } from "@/features/scene";
import { VisiteGroupe } from "@/features/visite-groupe";

export const metadata: Metadata = { title: "Khaïma 2046 — la galerie" };

// Sprint 10 : le jeu ne s'ajoute qu'en mode « jeu » (une ligne dans scene/lib/layout.ts)
const jeu =
  MODE_NAVIGATION === "jeu"
    ? {
        actif: true,
        pastille: <PastilleMission />,
        hud: <HudMission />,
        piste: <Piste />,
        menu: <MenuJeu />,
        couche: <CoucheJeu />,
      }
    : undefined;

// La page assemble l'interface (galerie), la 3D (scène), la visite (guide) et le jeu,
// qui ne se parlent que par le store.
export default function Page() {
  return (
    <>
      <Galerie scene={<Scene />} guide={<Visite />} jeu={jeu} />
      {/* Défi P2P : visite à plusieurs, sans serveur */}
      <VisiteGroupe contexte="musee" />
    </>
  );
}
