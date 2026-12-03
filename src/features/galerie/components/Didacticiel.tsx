"use client";

import { useEffect, useState } from "react";
import { Animation, Bouton, PortraitGuide } from "@/components/ui";
import { guidePourVisite, useGuideChoisi } from "@/lib/guides";

const ETAPES = [
  {
    titre: "Avancez dans le temps",
    texte: "Faites défiler ou glissez la frise en bas de l'écran pour voyager de 2006 à 2046.",
    geste: "defiler",
  },
  {
    titre: "Découvrez les œuvres",
    texte: "Cliquez sur un stand pour lire son histoire. Au clavier : flèches puis Entrée.",
    geste: "cliquer",
  },
  {
    titre: "Sauvez les souvenirs",
    texte:
      "Au-delà de la Porte, éclairez le futur avec la lanterne : déplacez la souris, ou touchez un stand.",
    geste: "eclairer",
  },
] as const;

type Geste = (typeof ETAPES)[number]["geste"];

const ANIMATION: Record<Geste, string> = {
  defiler: "motion-safe:animate-[main-defiler_1.8s_ease-in-out_infinite]",
  cliquer: "motion-safe:animate-[main-cliquer_1.4s_ease-in-out_infinite]",
  eclairer: "motion-safe:animate-[main-eclairer_2.4s_ease-in-out_infinite]",
};

/** Main stylisée (trait), décorative. W7 : à l'étape 1, l'animation « main-scroll » si elle est fournie. */
function Main({ geste }: { geste: Geste }) {
  if (geste === "defiler") {
    return (
      <Animation nom="main-scroll" className="block size-20 flex-none" secours={<MainCss geste={geste} />} />
    );
  }
  return <MainCss geste={geste} />;
}

function MainCss({ geste }: { geste: Geste }) {
  return (
    <div
      aria-hidden="true"
      className="bg-sable/70 rounded-vitre relative flex size-20 flex-none items-center justify-center"
    >
      {geste === "cliquer" ? (
        <span className="border-porte absolute top-3 left-7 size-6 rounded-full border-2 motion-safe:animate-[onde-clic_1.4s_ease-out_infinite]" />
      ) : null}
      {geste === "eclairer" ? (
        <span className="bg-lumiere/70 absolute top-2 size-8 rounded-full blur-sm" />
      ) : null}
      {geste === "defiler" ? <span className="bg-encre/20 absolute right-2 h-12 w-1.5 rounded-sm" /> : null}
      <svg
        width="40"
        height="40"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`text-encre relative block size-10 ${ANIMATION[geste]}`}
      >
        <path d="M9 11V5a1.5 1.5 0 0 1 3 0v5" />
        <path d="M12 10V8.5a1.5 1.5 0 0 1 3 0V11" />
        <path d="M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7l-2.4-3.8a1.5 1.5 0 0 1 2.5-1.7L9 15" />
      </svg>
    </div>
  );
}

type Props = {
  /** Fermeture (« Passer », dernière étape, Échap) : le parent mémorise et rend le focus */
  onFermer: () => void;
  /** Ouvert depuis le bouton « Aide » : le focus va sur la vitre */
  depuisAide: boolean;
};

const ID_VITRE = "vitre-didacticiel";

/**
 * U4 (Sprint 5) : didacticiel en 3 étapes au premier passage sur /musee, puis via « ? Aide ».
 * Prend la place du cartel et de l'indice (4 vitres maximum).
 */
export function Didacticiel({ onFermer, depuisAide }: Props) {
  const [index, setIndex] = useState(0);
  const etape = ETAPES[index];
  const derniere = index === ETAPES.length - 1;
  const idGuide = useGuideChoisi();
  const guide = idGuide && idGuide !== "libre" ? guidePourVisite(idGuide) : null;

  useEffect(() => {
    if (depuisAide) requestAnimationFrame(() => document.getElementById(ID_VITRE)?.focus());
  }, [depuisAide]);

  // Échap ferme. Phase de capture : passe avant le clavier de la galerie.
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      onFermer();
    };
    window.addEventListener("keydown", surTouche, true);
    return () => window.removeEventListener("keydown", surTouche, true);
  }, [onFermer]);

  return (
    <section
      data-bloque-defilement
      id={ID_VITRE}
      tabIndex={-1}
      aria-labelledby="titre-didacticiel"
      className="affiche pointer-events-auto flex w-full flex-col gap-4 p-5 sm:max-w-[560px] sm:self-center sm:p-6"
    >
      {/* C4 (Sprint 6) : le guide choisi présente le didacticiel ; neutre en visite libre */}
      {guide ? (
        <p className="text-encre-douce flex items-center gap-2 text-sm font-medium">
          <PortraitGuide guide={guide.id} className="size-8" />
          {guide.nom} vous montre comment visiter
        </p>
      ) : null}
      <div className="flex items-start gap-4">
        <Main geste={etape.geste} />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="font-chiffre text-encre-douce text-xs">
            Étape {index + 1} sur {ETAPES.length}
          </p>
          <h2 id="titre-didacticiel" className="font-titre text-xl leading-tight font-semibold sm:text-2xl">
            {etape.titre}
          </h2>
          <p aria-live="polite" className="text-encre-moyenne text-[15px] leading-relaxed">
            {etape.texte}
          </p>
        </div>
      </div>

      {/* Légende clavier (inutile sur écran tactile) */}
      <p className="text-encre-douce hidden flex-wrap items-center gap-x-4 gap-y-1 text-sm sm:flex">
        <span>
          <kbd className="font-chiffre">←</kbd> <kbd className="font-chiffre">→</kbd> œuvre précédente /
          suivante
        </span>
        <span>
          <kbd className="font-chiffre">Entrée</kbd> ouvrir
        </span>
        <span>
          <kbd className="font-chiffre">Échap</kbd> fermer
        </span>
      </p>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <div aria-hidden="true" className="mr-auto flex gap-1.5">
          {ETAPES.map((e, i) => (
            <span
              key={e.geste}
              className={`size-2.5 rounded-full ${i <= index ? "bg-or" : "border-encre-douce border-[1.5px]"}`}
            />
          ))}
        </div>
        {derniere ? null : (
          <Bouton variante="secondaire" onClick={onFermer}>
            Passer
          </Bouton>
        )}
        <Bouton onClick={() => (derniere ? onFermer() : setIndex(index + 1))}>
          {derniere ? "C'est parti" : "Suivant"}
        </Bouton>
      </div>
    </section>
  );
}
