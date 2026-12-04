"use client";

import { AnimatePresence, m } from "motion/react";
import { useEffect, useState } from "react";
import { useMusee } from "@/store";
import { useObjectifs } from "../lib/objectifs";

/** mm:ss (temps écoulé, jamais de compte à rebours) */
export const formatTemps = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

/** Temps écoulé depuis le début de la mission, mis à jour chaque seconde (arrêté à la victoire) */
export function useTempsEcoule(): number | null {
  const depart = useMusee((s) => s.chronoDepart);
  const fin = useMusee((s) => s.chronoFin);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  useEffect(() => {
    if (depart === null || fin !== null) return;
    const minuterie = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => clearInterval(minuterie);
  }, [depart, fin]);
  if (depart === null) return null;
  return (fin ?? maintenant) - depart;
}

function Etoile() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" className="fill-or block flex-none">
      <path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z" />
    </svg>
  );
}

function Horloge() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      className="block flex-none"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

/**
 * J1 : UNE pastille claire sous l'année : score · temps écoulé · objectifs faits.
 * Les icônes sont des SVG (pas d'emoji dans l'interface). Le temps est masquable (Menu).
 * « +10 » animé à côté au gain (motion ; fondu seul en mouvement réduit) ; l'annonce aria-live
 * n'est remplie qu'au gain.
 */
export function PastilleMission() {
  const commencee = useMusee((s) => s.missionCommencee);
  const score = useMusee((s) => s.score);
  const tempsMasque = useMusee((s) => s.tempsMasque);
  const gain = useMusee((s) => s.dernierGain);
  const objectifs = useObjectifs();
  const temps = useTempsEcoule();
  if (!commencee) return null;
  const faits = objectifs.filter((o) => o.fait).length;

  return (
    <div className="pointer-events-auto relative flex items-center gap-2">
      <AnimatePresence>
        {gain ? (
          <m.span
            key={gain.n}
            aria-hidden="true"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: [0, 1, 1, 0], x: -6 }}
            transition={{ duration: 1.4, ease: "easeOut" }}
            className="bg-lumiere text-encre font-chiffre absolute right-full mr-2 rounded-full px-2 py-0.5 text-sm font-bold whitespace-nowrap"
          >
            +{gain.points}
          </m.span>
        ) : null}
      </AnimatePresence>
      <p className="bg-sable-clair text-encre border-ligne shadow-vitre-sm font-chiffre flex items-center gap-x-2 rounded-full border px-3 py-1 text-sm font-bold whitespace-nowrap">
        <Etoile />
        <span>{score} pts</span>
        {tempsMasque || temps === null ? null : (
          <>
            <span aria-hidden="true">·</span>
            <Horloge />
            <span>
              <span className="sr-only">Temps écoulé : </span>
              {formatTemps(temps)}
            </span>
          </>
        )}
        <span aria-hidden="true">·</span>
        <span>
          {faits}/{objectifs.length}
          {/* Téléphone : le mot reste lu, mais la pastille tient sur une ligne */}
          <span className="max-sm:sr-only"> objectifs</span>
        </span>
      </p>
      <p aria-live="polite" className="sr-only">
        {gain ? `${gain.libelle} : plus ${gain.points} points.` : ""}
      </p>
    </div>
  );
}
