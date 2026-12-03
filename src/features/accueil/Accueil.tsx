import { DesertVivant } from "@/components/decor/DesertVivant";
import { Vitre } from "@/components/ui";
import decor from "@/data/accueil.json";
import { EntreeAccueil } from "./components/EntreeAccueil";

/**
 * Écran 1 du design — US-1.5. « Bienvenue dans la Khaïma ».
 * Finalisation : désert vivant (W1), son (W2), Lottie (W7), Mariem (W8).
 * Sprint 6 : éclat de bienvenue (A1), nuages et sable (A2), entrée en cascade (A3), son (A4).
 */
export function Accueil() {
  return (
    <main
      id="contenu"
      className="relative flex min-h-svh items-end justify-center overflow-hidden p-4 sm:items-center sm:p-[clamp(0.75rem,4svh,2rem)]"
    >
      {/* A2 (Sprint 7) : décor partagé (components/decor) ; photo seulement si data/accueil.json l'active */}
      <DesertVivant photo={decor.fondAccueil ? "/accueil/khaima.jpg" : undefined} />

      <Vitre
        as="section"
        aria-labelledby="titre-accueil"
        className="relative flex w-full max-w-[640px] flex-col items-center p-6 sm:px-12 sm:py-[clamp(1rem,4svh,3rem)]"
      >
        <EntreeAccueil />
      </Vitre>
    </main>
  );
}
