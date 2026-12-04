"use client";

import { useSyncExternalStore } from "react";
import { Bouton } from "@/components/ui";
import { useMusee } from "@/store";

/**
 * Audioguide, demandé UNE fois avant d'entrer : « Une voix vous raconte chaque œuvre ? ».
 * Oui = la voix démarre dès qu'un cartel s'ouvre (Pause / Reprendre, sous-titres). Non = bouton « Écouter ».
 * Pas de réponse = pas de lecture automatique (lecteurs d'écran, lieux calmes). Modifiable dans le Menu.
 */
export function QuestionAudioguide() {
  // Pré-rendu : aucune réponse ; la sauvegarde s'applique ensuite côté client
  const choix = useSyncExternalStore(
    useMusee.subscribe,
    () => useMusee.getState().audioguide,
    () => null,
  );
  const choisir = (actif: boolean) => useMusee.getState().choisirAudioguide(actif);

  return (
    <fieldset className="court:flex court:items-center court:gap-3 m-0 border-0 p-0">
      <legend className="text-encre-moyenne court:float-left court:mb-0 court:w-auto mb-2 w-full text-center text-[15px]">
        Une voix vous raconte chaque œuvre ?
      </legend>
      <div className="flex justify-center gap-2">
        {[
          { valeur: true, libelle: "Oui" },
          { valeur: false, libelle: "Non" },
        ].map(({ valeur, libelle }) => (
          <Bouton
            key={libelle}
            variante="secondaire"
            className="px-5 aria-pressed:border-2"
            aria-pressed={choix === valeur}
            onClick={() => choisir(valeur)}
          >
            {choix === valeur ? <span aria-hidden="true">✓</span> : null}
            {libelle}
          </Bouton>
        ))}
      </div>
    </fieldset>
  );
}
