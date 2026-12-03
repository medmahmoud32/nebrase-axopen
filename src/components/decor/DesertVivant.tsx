"use client";

import { useEffect, useRef, useState } from "react";
import { quandInactif } from "@/lib/inactif";

/** Grains de sable : positions fixes (pas de hasard au rendu → pas d'erreur d'hydratation). */
const GRAINS = [
  [6, 70, 0, 2],
  [14, 82, 3.2, 3],
  [22, 64, 1.4, 2],
  [31, 88, 5.1, 2],
  [38, 74, 2.3, 3],
  [47, 92, 6.4, 2],
  [53, 68, 0.8, 2],
  [61, 84, 4.2, 3],
  [68, 72, 2.9, 2],
  [76, 90, 1.1, 2],
  [83, 66, 5.8, 3],
  [91, 80, 3.6, 2],
  [10, 58, 7.2, 2],
  [43, 56, 6.8, 2],
  [72, 60, 7.6, 2],
  [96, 62, 0.4, 2],
] as const;

/** Nuages [haut %, durée s, délai s, échelle] et voiles de sable [gauche %, haut %, délai s]. */
const NUAGES = [
  [0, 140, -20, 1],
  [35, 190, -90, 0.7],
  [60, 160, -140, 0.85],
] as const;
const SOUFFLES = [
  [8, 74, 0],
  [30, 80, 1.6],
  [55, 70, 3.1],
  [72, 84, 0.8],
  [88, 76, 2.4],
] as const;

type Props = {
  /** Photo de fond plein écran (zoom lent, voile chaud), ex. "/accueil/khaima.jpg". Facultative. */
  photo?: string;
  /**
   * Sprint 8 (/reves, « Aube de 2046 ») : le soleil se lève doucement à l'arrivée (motion-safe).
   * Facultatif, false par défaut : l'accueil et le choix du guide restent identiques.
   */
  soleilLevant?: boolean;
};

/**
 * Désert vivant (W1 finalisation, A2 Sprint 6) : dunes immobiles (le parallax à la souris gênait le clic),
 * nuages, sable qui souffle, rayons, grains.
 * A2 (Sprint 7) : déplacé dans components/decor pour servir à l'accueil ET au choix du guide.
 * Ne dépend d'aucune feature. Le mouvement passe par des variables CSS : aucun re-rendu React.
 * Tout est fixe si le visiteur demande moins d'animations. Décoratif (aria-hidden).
 */
export function DesertVivant({ photo, soleilLevant = false }: Props) {
  const racine = useRef<HTMLDivElement>(null);
  // Perf (Speed Index) : ciel, soleil et dunes s'affichent tout de suite ; nuages, sable qui souffle,
  // grains et rayons animés ne démarrent qu'une fois la page affichée et le navigateur libre
  const [vivant, setVivant] = useState(false);
  useEffect(() => quandInactif(() => setVivant(true)), []);

  // Plus de parallax à la souris ni à l'inclinaison : le fond reste immobile pendant qu'on vise un bouton

  return (
    <div
      ref={racine}
      aria-hidden="true"
      className="from-ciel-aube-haut to-ciel-aube-bas absolute inset-0 overflow-hidden bg-linear-to-b"
    >
      {/* Photo de fond facultative : zoom lent + voile chaud */}
      {photo ? (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center motion-safe:animate-[ken-burns_30s_ease-in-out_infinite_alternate]"
            style={{ backgroundImage: `url(${photo})` }}
          />
          {/* Voile chaud : le texte reste sur une vitre opaque à 66 % (contraste ≥ 4,5:1) */}
          <div className="bg-sable/45 absolute inset-0" />
        </div>
      ) : null}

      {/* Nuages lents (aucun si mouvement réduit : ils restent hors de l'écran) */}
      <div className="absolute inset-x-0 top-[6%] h-1/3">
        {(vivant ? NUAGES : []).map(([haut, duree, delai, echelle]) => (
          <svg
            key={haut}
            viewBox="0 0 200 60"
            className="absolute hidden w-56 motion-safe:block motion-safe:animate-[nuage_linear_infinite]"
            style={{
              top: `${haut}%`,
              animationDuration: `${duree}s`,
              animationDelay: `${delai}s`,
              scale: echelle,
            }}
          >
            <path
              d="M20 50 C5 50 5 32 22 32 C24 16 48 12 58 26 C66 10 98 10 104 30 C122 22 146 30 142 44 C160 42 170 50 160 54 Z"
              className="fill-sable-clair"
              opacity="0.7"
            />
          </svg>
        ))}
      </div>

      {/* Soleil et rayons qui respirent */}
      <svg
        className="absolute inset-0 h-full w-full transition-transform duration-500 ease-out"

        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
      >
        <g
          className={soleilLevant ? "motion-safe:animate-[soleil-lever_6s_ease-out_both]" : undefined}
          style={soleilLevant ? { transformBox: "view-box" } : undefined}
        >
          <g
            className={vivant ? "motion-safe:animate-[rayons_24s_ease-in-out_infinite]" : undefined}
            style={{ transformOrigin: "380px 230px", transformBox: "view-box" }}
          >
            {[-50, -25, 0, 25, 50, 75, 100, 125].map((angle) => (
              <polygon
                key={angle}
                points="380,230 1500,190 1500,270"
                className="fill-lumiere"
                opacity="0.18"
                transform={`rotate(${angle} 380 230)`}
              />
            ))}
          </g>
          <circle cx="380" cy="230" r="120" className="fill-lumiere" opacity="0.35" />
          <circle cx="380" cy="230" r="80" className="fill-etoile" />
        </g>
      </svg>

      {/* Dunes : plus elles sont proches, plus elles bougent */}
      <svg
        className="absolute inset-0 h-full w-full transition-transform duration-500 ease-out"

        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
      >
        <path
          d="M-60 520 C200 470 360 500 560 480 C760 460 900 500 1100 470 C1260 448 1360 470 1500 460 L1500 900 L-60 900 Z"
          className="fill-dune"
        />
      </svg>
      <svg
        className="absolute inset-0 h-full w-full transition-transform duration-500 ease-out"

        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
      >
        <path
          d="M-60 600 C240 560 420 610 700 580 C960 552 1180 600 1500 570 L1500 900 L-60 900 Z"
          className="fill-ligne"
          opacity="0.8"
        />
      </svg>
      <svg
        className="absolute inset-0 h-full w-full transition-transform duration-500 ease-out"

        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
      >
        <path
          d="M-60 720 C300 680 520 740 820 700 C1080 668 1260 720 1500 690 L1500 940 L-60 940 Z"
          className="fill-sable"
        />
        {/* Chemin de lumière et Porte au loin */}
        <polygon points="560,940 980,940 790,488 760,488" className="fill-lumiere" />
        <path d="M738 520 A40 52 0 0 1 818 520" fill="none" strokeWidth="7" className="stroke-porte" />
      </svg>

      {/* Voiles de sable qui soufflent au ras des dunes (aucun si mouvement réduit) */}
      {(vivant ? SOUFFLES : []).map(([gauche, haut, delai]) => (
        <span
          key={`s-${gauche}`}
          className="bg-sable-clair/60 absolute hidden h-0.5 w-24 rounded-full blur-[1px] motion-safe:block motion-safe:animate-[souffle_5s_ease-out_infinite]"
          style={{ left: `${gauche}%`, top: `${haut}%`, animationDelay: `${delai}s` }}
        />
      ))}

      {/* Grains de sable qui flottent (aucun si mouvement réduit) */}
      {(vivant ? GRAINS : []).map(([gauche, haut, delai, taille]) => (
        <span
          key={`${gauche}-${haut}`}
          className="bg-encre/40 absolute hidden rounded-full motion-safe:block motion-safe:animate-[grain_9s_linear_infinite]"
          style={{
            left: `${gauche}%`,
            top: `${haut}%`,
            width: taille,
            height: taille,
            animationDelay: `${delai}s`,
          }}
        />
      ))}
    </div>
  );
}
