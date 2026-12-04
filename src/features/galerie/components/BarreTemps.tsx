"use client";

import Link from "next/link";
import { Bouton, IconeFleche } from "@/components/ui";
import { ANNEE_DEBUT, ANNEE_FIN, ANNEE_PORTE, ROUTES } from "@/lib/constantes";
import { useMusee } from "@/store";
import { ID_BOUTON_MENU, ID_BOUTON_PRECEDENTE, ID_BOUTON_SUIVANTE } from "../lib/focus";
import { naviguer, voisine } from "../lib/navigation";
import { Compteur } from "./Compteur";

const DUREE = ANNEE_FIN - ANNEE_DEBUT;
const pourcent = (annee: number) => ((annee - ANNEE_DEBUT) / DUREE) * 100;
/** U2 : pas des boutons − et + */
const PAS = 5;
const ID_FRISE = "frise-annee";

/**
 * A6 (Sprint 7) : libellés placés à LEUR position sur la frise (plus de chevauchement).
 * Selon la largeur de la frise elle-même (requêtes de conteneur) :
 * étroite → 2006 · 2026 · 2046 ; moyenne → + 2016 · 2036 ; large → « · la Porte ».
 */
const REPERES = [
  { annee: 2006, classe: "" },
  { annee: 2016, classe: "hidden @sm:block" },
  { annee: ANNEE_PORTE, classe: "text-encre font-bold" },
  { annee: 2036, classe: "hidden @sm:block" },
  { annee: 2046, classe: "" },
];

/** Aligne le premier libellé à gauche, le dernier à droite, les autres centrés sur leur année. */
const ancrage = (annee: number) =>
  annee === ANNEE_DEBUT ? "translate-x-0" : annee === ANNEE_FIN ? "-translate-x-full" : "-translate-x-1/2";

const borner = (annee: number) => Math.min(ANNEE_FIN, Math.max(ANNEE_DEBUT, annee));

/**
 * B7 : en bout de liste, le bouton se désactive alors qu'il a le focus (le focus serait perdu) :
 * on le donne au bouton opposé.
 */
function allerEtGarderFocus(sens: 1 | -1) {
  naviguer(sens);
  requestAnimationFrame(() => {
    const bouton = document.getElementById(sens === 1 ? ID_BOUTON_SUIVANTE : ID_BOUTON_PRECEDENTE);
    if (bouton instanceof HTMLButtonElement && bouton.disabled) {
      document.getElementById(sens === 1 ? ID_BOUTON_PRECEDENTE : ID_BOUTON_SUIVANTE)?.focus();
    }
  });
}

type Props = {
  /** A9 (Sprint 7) : ouvre le menu de pause */
  onMenu: () => void;
  /** Sprint 10 (mode jeu) : barre simplifiée : ◀ stand, frise, stand ▶, souvenirs, Menu */
  simple?: boolean;
};

/**
 * Repère fixe en bas : œuvre précédente / suivante, frise du temps (curseur et ±5 ans),
 * souvenirs, Menu, et le mode simple en lien discret (A9 : aide, son, guide passent dans le menu).
 */
export function BarreTemps({ onMenu, simple = false }: Props) {
  const annee = useMusee((s) => s.annee);
  const cibleId = useMusee((s) => s.cible?.id ?? null);
  const cibleAnnee = useMusee((s) => s.cible?.annee ?? null);
  const ouverteId = useMusee((s) => s.oeuvreOuverte);
  const enVisite = useMusee((s) => s.etapeGuide !== null);
  const viserAnnee = useMusee((s) => s.viserAnnee);
  const precedente = voisine(-1, cibleId, ouverteId, annee);
  const suivante = voisine(1, cibleId, ouverteId, annee);

  // U2 : pendant un glissement (ou un trajet vers une année), le curseur montre l'année demandée,
  // pas l'année que la caméra traverse : il ne « saute » pas en arrière.
  const valeur = cibleAnnee ?? annee;

  return (
    <div className="vitre bas:flex-row bas:items-center bas:gap-3 bas:px-3 bas:py-1 pointer-events-auto flex flex-row flex-wrap items-center gap-2 p-2 sm:flex-col sm:flex-nowrap sm:items-stretch sm:gap-3 sm:p-4 lg:flex-row lg:items-center lg:gap-6 lg:px-6">
      <div className="flex min-w-0 flex-1 basis-40 items-center gap-1.5 sm:basis-auto sm:gap-3">
        <Bouton
          id={ID_BOUTON_PRECEDENTE}
          variante="secondaire"
          // Téléphone : la frise et les flèches de marche suffisent, la barre reste sur une ligne
          className="w-11 flex-none px-0 max-sm:hidden sm:w-12"
          aria-label={precedente ? `Stand précédent : ${precedente.titre}` : "Stand précédent"}
          disabled={!precedente}
          onClick={() => allerEtGarderFocus(-1)}
        >
          <IconeFleche direction="gauche" />
        </Bouton>
        {simple ? null : (
          <Bouton
            variante="secondaire"
            className="font-chiffre w-11 flex-none px-0 text-xl sm:w-12"
            aria-label={`Reculer de ${PAS} ans`}
            disabled={valeur <= ANNEE_DEBUT}
            onClick={() => viserAnnee(borner(valeur - PAS))}
          >
            <span aria-hidden="true">−</span>
          </Bouton>
        )}

        <div className="@container flex min-w-0 flex-1 flex-col">
          <label htmlFor={ID_FRISE} className="sr-only">
            Année
          </label>
          <div className="relative">
            {/* Repère de la Porte, sous le curseur */}
            <div
              aria-hidden="true"
              className="bg-porte pointer-events-none absolute top-1/2 h-[18px] w-1 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${pourcent(ANNEE_PORTE)}%` }}
            />
            <input
              id={ID_FRISE}
              type="range"
              min={ANNEE_DEBUT}
              max={ANNEE_FIN}
              step={1}
              value={valeur}
              aria-valuetext={String(valeur)}
              onChange={(e) => viserAnnee(Number(e.target.value))}
              // A8 (Sprint 7) : après un glisser à la souris ou au doigt, le focus quitte le curseur,
              // sinon ← → changeaient l'année d'un an au lieu de passer d'une œuvre à l'autre.
              // Au clavier (focus arrivé par Tab), le comportement natif du curseur est conservé.
              onPointerUp={(e) => e.currentTarget.blur()}
              className="accent-encre relative block h-11 w-full min-w-0 cursor-pointer"
            />
          </div>
          <div aria-hidden="true" className="font-chiffre text-encre-douce relative h-4 text-xs">
            {REPERES.map((r) => (
              <span
                key={r.annee}
                className={`absolute top-0 whitespace-nowrap ${ancrage(r.annee)} ${r.classe}`}
                style={{ left: `${pourcent(r.annee)}%` }}
              >
                {r.annee}
                {r.annee === ANNEE_PORTE ? <span className="hidden @lg:inline"> · la Porte</span> : null}
              </span>
            ))}
          </div>
        </div>

        {simple ? null : (
          <Bouton
            variante="secondaire"
            className="font-chiffre w-11 flex-none px-0 text-xl sm:w-12"
            aria-label={`Avancer de ${PAS} ans`}
            disabled={valeur >= ANNEE_FIN}
            onClick={() => viserAnnee(borner(valeur + PAS))}
          >
            <span aria-hidden="true">+</span>
          </Bouton>
        )}
        <Bouton
          id={ID_BOUTON_SUIVANTE}
          variante="secondaire"
          className="w-11 flex-none px-0 max-sm:hidden sm:w-12"
          aria-label={suivante ? `Stand suivant : ${suivante.titre}` : "Stand suivant"}
          disabled={!suivante}
          onClick={() => allerEtGarderFocus(1)}
        >
          <IconeFleche direction="droite" />
        </Bouton>
      </div>

      {/* B3 : passe à la ligne plutôt que de sortir de l'écran (1024 px, zoom 125 %…) */}
      <div className="bas:flex-none bas:flex-nowrap flex flex-none flex-wrap items-center justify-between gap-2 sm:flex-auto lg:flex-none lg:justify-end lg:gap-4">
        <Compteur />
        <div className="flex flex-wrap items-center gap-2">
          {/* U5 : pendant la visite, le mode simple reste accessible par un lien texte dans la vitre du guide */}
          {enVisite || simple ? null : (
            <Link
              href={ROUTES.simple}
              className="inline-flex min-h-11 items-center px-1 text-sm underline underline-offset-4"
            >
              Mode simple
            </Link>
          )}
          {/* A9 (Sprint 7) : menu de pause (aussi avec Échap), visible et ≥ 44 px sur mobile */}
          <Bouton
            id={ID_BOUTON_MENU}
            variante="secondaire"
            className="px-3 sm:px-4"
            aria-haspopup="dialog"
            onClick={onMenu}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
              focusable="false"
              className="block flex-none"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            <span className="max-sm:sr-only">Menu</span>
          </Bouton>
        </div>
      </div>
    </div>
  );
}
