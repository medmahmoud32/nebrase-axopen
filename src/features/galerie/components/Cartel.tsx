"use client";

import { useRef } from "react";
import { Bouton, BoutonEcouter, IconeFermer, IconeSalle, ImageOeuvre } from "@/components/ui";
import { numero, SALLES, texteAudio } from "@/lib/oeuvres";
import type { Oeuvre } from "@/lib/types";
import { useClicExterieur } from "@/lib/useClicExterieur";
import { useMusee } from "@/store";
import { ID_BOUTON_HISTOIRE } from "../lib/useClavier";

type Props = {
  oeuvre: Oeuvre;
  /** Masqué (mais monté) pendant le Dialog : le focus pourra revenir sur « Lire l'histoire ». */
  masque: boolean;
  onLire: () => void;
  onFermer: () => void;
};

/** US-2.5 : petit cartel de l'œuvre ouverte. À gauche sur desktop, au-dessus de la barre sur mobile. */
export function Cartel({ oeuvre, masque, onLire, onFermer }: Props) {
  const cadre = useRef<HTMLElement>(null);
  // Clic en dehors : on ferme sans déplacer le focus (le visiteur vient de cliquer ailleurs, il y reste)
  useClicExterieur(cadre, !masque, () => useMusee.getState().ouvrir(null));
  return (
    <section
      ref={cadre}
      data-bloque-defilement
      aria-labelledby="titre-cartel"
      className={`affiche court:top-40 court:gap-2 court:p-4 bas:top-2 bas:left-2 bas:z-40 bas:max-h-[calc(100svh-1rem)] bas:gap-2 bas:overflow-y-auto bas:p-3 pointer-events-auto flex flex-col gap-3 p-4 sm:absolute sm:top-44 sm:left-8 sm:w-96 sm:p-6 ${masque ? "invisible" : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-chiffre text-encre-douce flex flex-wrap items-center gap-x-3 text-xs sm:text-[13px]">
          <span>{numero(oeuvre.numero)}</span>
          <span className="inline-flex items-center gap-1">
            <IconeSalle salle={oeuvre.salle} taille={14} />
            Salle {SALLES[oeuvre.salle].nom}
          </span>
        </p>
        <button
          type="button"
          aria-label="Fermer le cartel"
          onClick={onFermer}
          className="rounded-bouton hover:bg-encre/5 -my-2 -mr-2 inline-grid size-11 flex-none place-items-center"
        >
          <IconeFermer />
        </button>
      </div>
      <div className="bg-encre/25 h-px" aria-hidden="true" />
      <div className="flex items-start gap-3">
        {/* I3 (Sprint 5) : vignette carrée ; le texte alternatif est lu, le titre reste à côté */}
        <ImageOeuvre
          key={oeuvre.id}
          src={oeuvre.image}
          alt={oeuvre.imageAlt}
          taille={80}
          className="size-16 sm:size-20"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="font-chiffre text-encre-douce text-sm font-bold">
            {oeuvre.annee}
            {oeuvre.futur ? <span className="font-texte font-medium"> · Souvenir du futur</span> : null}
          </p>
          <h2 id="titre-cartel" className="font-titre text-xl leading-tight font-semibold sm:text-[22px]">
            {oeuvre.titre}
          </h2>
        </div>
      </div>
      <p className="text-encre-moyenne text-[15px] leading-relaxed">{oeuvre.court}</p>
      <div className="flex flex-wrap gap-2">
        <Bouton id={ID_BOUTON_HISTOIRE} className="flex-1 whitespace-nowrap" onClick={onLire}>
          Lire l&apos;histoire
        </Bouton>
        {/* US-3.6 : la key coupe la lecture quand l'œuvre change (démontage du bouton). U6 : icône + texte. */}
        <BoutonEcouter
          key={oeuvre.id}
          cle={`cartel-${oeuvre.id}`}
          texte={texteAudio(oeuvre)}
          nom="le cartel"
        />
      </div>
    </section>
  );
}
