"use client";

import { IconeSon } from "@/components/ui";
import type { Taille } from "@/lib/types";
import { useMusee } from "@/store";

const TAILLES: Taille[] = ["normal", "grand", "tres-grand"];

type Props = { lectureDisponible: boolean; enLecture: boolean; toutLire: () => void };

export function BarreReglages({ lectureDisponible, enLecture, toutLire }: Props) {
  const taille = useMusee((s) => s.taille);
  const setTaille = useMusee((s) => s.setTaille);
  const i = TAILLES.indexOf(taille);
  const classeCarre =
    "simple-bouton h-12 min-w-12 rounded-bouton border-[1.5px] border-encre bg-white px-4 font-bold disabled:opacity-40";

  return (
    <div role="toolbar" aria-label="Réglages de lecture" className="flex flex-wrap gap-2.5">
      <button
        type="button"
        onClick={() => setTaille(TAILLES[Math.max(i - 1, 0)])}
        disabled={i === 0}
        aria-label="A- : réduire la taille du texte"
        className={classeCarre}
      >
        A−
      </button>
      <button
        type="button"
        onClick={() => setTaille(TAILLES[Math.min(i + 1, TAILLES.length - 1)])}
        disabled={i === TAILLES.length - 1}
        aria-label="A+ : agrandir la taille du texte"
        className={`${classeCarre} text-xl`}
      >
        A+
      </button>
      {lectureDisponible && (
        <button
          type="button"
          onClick={toutLire}
          aria-pressed={enLecture}
          className="simple-bouton rounded-bouton bg-encre flex h-12 items-center gap-2 px-4 font-medium text-white"
        >
          <IconeSon />
          {enLecture ? "Arrêter la lecture" : "Tout lire à voix haute"}
        </button>
      )}
    </div>
  );
}
