"use client";

import { useSyncExternalStore } from "react";
import { arreterLecture } from "@/lib/audio/useLecture";
import { useMusee } from "@/store";
import { Bouton } from "./Bouton";
import { IconeSon, IconeSonCoupe } from "./icones";

/**
 * Audioguide (slicePreferences.audioguide, sauvegardé) : chaque œuvre racontée dès que son cartel s'ouvre.
 * Même modèle que BoutonSon : texte FIXE « Audioguide » + aria-pressed (enfoncé = actif).
 * Le couper arrête aussi la voix en cours.
 */
export function BoutonAudioguide({ className = "" }: { className?: string }) {
  // Pré-rendu : non enfoncé ; la sauvegarde s'applique ensuite côté client
  const actif = useSyncExternalStore(
    useMusee.subscribe,
    () => useMusee.getState().audioguide === true,
    () => false,
  );

  const basculer = () => {
    if (actif) arreterLecture();
    useMusee.getState().choisirAudioguide(!actif);
  };

  return (
    <Bouton variante="secondaire" className={`px-4 ${className}`} aria-pressed={actif} onClick={basculer}>
      {actif ? <IconeSon /> : <IconeSonCoupe />}
      Audioguide
    </Bouton>
  );
}
