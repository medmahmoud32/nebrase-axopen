"use client";

import { useState } from "react";
import { Vitre } from "@/components/ui";
import { useMusee } from "@/store";
import { useObjectifs } from "../lib/objectifs";
import { ListeObjectifs } from "./ListeObjectifs";

const ID_LISTE = "mission-objectifs";

/**
 * J1 : panneau « Mission », REPLIABLE (▾). Sur écran large, la galerie le range sous l'année, à la même largeur.
 * Replié par défaut sur mobile. Score et temps sont dans la pastille du haut.
 */
export function HudMission() {
  const commencee = useMusee((s) => s.missionCommencee);
  const objectifs = useObjectifs();
  // Rendu côté client uniquement (la galerie attend l'hydratation) : matchMedia est disponible.
  // Replié par défaut sous 1280 px de large ou 820 px de haut : il ne chevauche jamais le guide en coin ni la piste.
  const [ouvert, setOuvert] = useState(
    () => window.matchMedia("(min-width: 1280px) and (min-height: 821px)").matches,
  );
  if (!commencee) return null;
  const faits = objectifs.filter((o) => o.fait).length;

  return (
    <Vitre
      as="section"
      aria-label="Mission"
      className="court:max-h-[calc(100svh-26rem)] bas:max-h-[calc(100svh-11rem)] bas:overflow-y-auto bas:py-0 pointer-events-auto flex max-h-[calc(100svh-16rem)] flex-col gap-2 overflow-y-auto px-4 py-0 sm:max-h-[calc(100svh-24rem)] sm:w-0 sm:min-w-full sm:overflow-y-auto sm:p-4"
    >
      <button
        type="button"
        aria-expanded={ouvert}
        aria-controls={ID_LISTE}
        onClick={() => setOuvert(!ouvert)}
        className="flex min-h-11 w-full items-center justify-between gap-3 text-left"
      >
        <span className="font-titre text-base font-semibold">Mission</span>
        <span className="font-chiffre flex items-center gap-2 text-sm font-bold">
          {faits}/{objectifs.length}
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            className={`block flex-none transition-transform motion-reduce:transition-none ${ouvert ? "rotate-180" : ""}`}
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>
      </button>
      <div id={ID_LISTE} hidden={!ouvert}>
        <ListeObjectifs compacte pastilles />
      </div>
    </Vitre>
  );
}
