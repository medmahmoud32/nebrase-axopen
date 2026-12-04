"use client";

import { useEffect, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useMusee } from "@/store";
import type { Marche } from "@/store/sliceJeu";
import { allerAuStand, toucheIgnoree } from "../lib/marche";

const classeBouton =
  "jeu-bouton-marche bg-sable-clair/85 border-or/60 shadow-vitre-sm hover:bg-or/20 pointer-events-auto grid size-11 place-items-center sm:size-12 bas:size-11 rounded-full border text-encre";

const arreter = () => useMusee.getState().marcher(0);

function Fleche({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}

/**
 * Bouton ▲ / ▼ : MAINTENIR = marche continue.
 * Pointer events + setPointerCapture ; arrêt garanti sur pointerup, pointercancel, lostpointercapture
 * (et, plus haut, sur blur de la fenêtre et visibilitychange). Clavier : Espace / Entrée maintenus.
 */
function BoutonMarche({ sens, nom, children }: { sens: Marche; nom: string; children: ReactNode }) {
  const demarrer = (e: PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    useMusee.getState().marcher(sens);
  };
  const touche = (e: KeyboardEvent<HTMLButtonElement>, bas: boolean) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (bas && !e.repeat) useMusee.getState().marcher(sens);
    if (!bas) arreter();
  };
  return (
    <button
      type="button"
      aria-label={nom}
      className={classeBouton}
      onPointerDown={demarrer}
      onPointerUp={arreter}
      onPointerCancel={arreter}
      onLostPointerCapture={arreter}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => touche(e, true)}
      onKeyUp={(e) => touche(e, false)}
      onBlur={arreter}
    >
      {children}
    </button>
  );
}

/**
 * J2 : commandes à côté de l'avatar : ▲ Avancer, ▼ Reculer (maintenus), ◀ ▶ stand précédent / suivant.
 * Clavier partout : ↑/W avancer, ↓/S reculer (← → restent les stands, gérés par la galerie).
 */
export function CommandesMarche() {
  // ↑/W et ↓/S : marche tant que la touche est enfoncée ; arrêt sur blur et changement d'onglet
  useEffect(() => {
    const sensPour = (e: globalThis.KeyboardEvent): Marche => {
      const k = e.key.toLowerCase();
      if (k === "arrowup" || k === "w" || k === "z") return 1;
      if (k === "arrowdown" || k === "s") return -1;
      return 0;
    };
    const bas = (e: globalThis.KeyboardEvent) => {
      const sens = sensPour(e);
      if (sens === 0 || toucheIgnoree(e)) return;
      e.preventDefault();
      if (!e.repeat) useMusee.getState().marcher(sens);
    };
    const haut = (e: globalThis.KeyboardEvent) => {
      if (sensPour(e) !== 0) arreter();
    };
    const visibilite = () => {
      if (document.hidden) arreter();
    };
    window.addEventListener("keydown", bas);
    window.addEventListener("keyup", haut);
    window.addEventListener("blur", arreter);
    document.addEventListener("visibilitychange", visibilite);
    return () => {
      arreter();
      window.removeEventListener("keydown", bas);
      window.removeEventListener("keyup", haut);
      window.removeEventListener("blur", arreter);
      document.removeEventListener("visibilitychange", visibilite);
    };
  }, []);

  return (
    <div role="group" aria-label="Se déplacer" className="bas:grid-cols-4 grid grid-cols-2 gap-2">
      <BoutonMarche sens={1} nom="Avancer (maintenir)">
        <Fleche d="M6 15l6-6 6 6" />
      </BoutonMarche>
      <button
        type="button"
        aria-label="Stand suivant"
        className={classeBouton}
        onClick={() => allerAuStand(1)}
      >
        <Fleche d="M9 6l6 6-6 6" />
      </button>
      <BoutonMarche sens={-1} nom="Reculer (maintenir)">
        <Fleche d="M6 9l6 6 6-6" />
      </BoutonMarche>
      <button
        type="button"
        aria-label="Stand précédent"
        className={classeBouton}
        onClick={() => allerAuStand(-1)}
      >
        <Fleche d="M15 6l-6 6 6 6" />
      </button>
    </div>
  );
}
