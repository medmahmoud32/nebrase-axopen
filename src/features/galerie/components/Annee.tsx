"use client";

import { AnimatePresence, m } from "motion/react";
import { AvecMouvement } from "@/components/ui/Mouvement";
import { ANNEE_PORTE } from "@/lib/constantes";
import { useMusee } from "@/store";

function texteSousAnnee(annee: number): string {
  const reste = ANNEE_PORTE - annee;
  if (reste <= 0) return "Au-delà de la Porte";
  return `Encore ${reste} an${reste > 1 ? "s" : ""} avant la Porte`;
}

/**
 * B2 (Sprint 6) : chaque chiffre qui change « roule » (motion). Les lecteurs d'écran lisent
 * l'année entière (texte masqué) ; les chiffres animés sont aria-hidden.
 * Premier affichage sans animation (initial={false}) : l'année est dans le HTML pré-rendu.
 * Mouvement réduit : le chiffre change directement (MotionConfig reducedMotion="user").
 */
function Chiffres({ annee }: { annee: number }) {
  return (
    <AvecMouvement>
      <span className="sr-only">{annee}</span>
      <span aria-hidden="true" className="inline-flex">
        {String(annee)
          .split("")
          .map((chiffre, i) => (
            <span key={i} className="relative inline-block h-[1.1em] w-[0.82em] overflow-hidden">
              <AnimatePresence initial={false} mode="popLayout">
                <m.span
                  key={chiffre}
                  className="absolute inset-0 text-center"
                  initial={{ y: "100%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  exit={{ y: "-100%", opacity: 0 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                >
                  {chiffre}
                </m.span>
              </AnimatePresence>
            </span>
          ))}
      </span>
    </AvecMouvement>
  );
}

/** Repère fixe en haut à droite : l'année courante, lue depuis le store. */
export function Annee() {
  const annee = useMusee((s) => s.annee);

  return (
    // B3 (Sprint 5) : chiffres plus compacts jusqu'à 1280 px (et au zoom 125 %), pour ne jamais sortir de l'écran
    <div className="vitre court:px-5 court:py-3 bas:px-3 bas:py-1 flex-none px-3 py-1 text-right sm:px-5 sm:py-2 sm:py-3 xl:px-6 xl:py-4">
      <p className="text-encre-douce bas:sr-only text-[11px] tracking-[0.1em] uppercase max-sm:sr-only sm:text-xs">
        Vous êtes en
      </p>
      <p className="font-chiffre court:text-[48px] bas:mt-0 bas:text-[28px] text-[28px] leading-none font-bold sm:mt-1 sm:text-[40px] xl:text-[64px]">
        <Chiffres annee={annee} />
      </p>
      <p className="text-encre-douce bas:sr-only mt-1 text-xs max-sm:sr-only sm:mt-2 sm:text-[13px]">
        {texteSousAnnee(annee)}
      </p>
    </div>
  );
}
