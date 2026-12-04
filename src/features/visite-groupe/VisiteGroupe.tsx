"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { IconeFermer } from "@/components/ui";
import { useClicExterieur } from "@/lib/useClicExterieur";
import { normaliserCode } from "./lib/session";
import { positionActuelle, usePublierPosition, useSuivreGuide, type Contexte } from "./lib/synchro";
import { useVisite } from "./lib/useVisite";
import { Accueil } from "./components/Accueil";
import { Salon } from "./components/Salon";

const CLE_INVITATION = "khaima-visite-invitation";
/** Emplacement prévu par la galerie dans sa ligne du haut (à côté de « Mode simple ») */
const ID_EMPLACEMENT = "hud-emplacement";

/** L'emplacement de la galerie, dès qu'il existe (la galerie s'affiche après l'hydratation) */
function useEmplacement(actif: boolean) {
  const [emplacement, setEmplacement] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!actif) return;
    const chercher = () => {
      const el = document.getElementById(ID_EMPLACEMENT);
      setEmplacement((avant) => (avant === el ? avant : el));
    };
    chercher();
    const observateur = new MutationObserver(chercher);
    observateur.observe(document.body, { childList: true, subtree: true });
    return () => observateur.disconnect();
  }, [actif]);
  return emplacement;
}

/**
 * Défi « Débranchez le serveur ! » : la visite à plusieurs, en pair à pair.
 * Posée par la page à côté de la galerie (/musee) ou du mode simple (/simple), sans modifier ces features :
 * elle lit et pilote le musée uniquement par le store (année, cartel, caméra).
 * Lien d'invitation : ?visite=<code> sur la page courante.
 */
export function VisiteGroupe({ contexte }: { contexte: Contexte }) {
  const code = useVisite((s) => s.code);
  const nombre = useVisite((s) => s.visiteurs.length);
  const annonce = useVisite((s) => s.annonce);
  const [ouvert, setOuvert] = useState(false);
  const bouton = useRef<HTMLButtonElement>(null);
  const titre = useRef<HTMLHeadingElement>(null);
  const panneau = useRef<HTMLElement>(null);
  useClicExterieur(panneau, ouvert, () => setOuvert(false));

  const emplacement = useEmplacement(contexte === "musee");
  usePublierPosition(contexte);
  const guideSuivi = useSuivreGuide(contexte);
  const suivre = useVisite((s) => s.suivre);

  // Lien d'invitation : rejoindre automatiquement et ouvrir le panneau
  // (gardée en sessionStorage : la garde de /musee peut d'abord rediriger vers /guide, sans la query string)
  useEffect(() => {
    const dansUrl = normaliserCode(new URLSearchParams(window.location.search).get("visite") ?? "");
    if (dansUrl) sessionStorage.setItem(CLE_INVITATION, dansUrl);
    const invite = dansUrl ?? normaliserCode(sessionStorage.getItem(CLE_INVITATION) ?? "");
    if (!invite) return;
    if (useVisite.getState().code === invite) {
      sessionStorage.removeItem(CLE_INVITATION);
      return;
    }
    // Laisse la galerie se remettre à zéro (2006), ou la garde rediriger, avant de rejoindre
    const t = window.setTimeout(() => {
      sessionStorage.removeItem(CLE_INVITATION);
      void useVisite
        .getState()
        .rejoindre(invite, positionActuelle(contexte))
        .then(() => {
          // Au musée, le panneau ne s'ouvre pas tout seul (didacticiel, mission, cartel restent visibles) :
          // le bouton affiche « Visite à plusieurs · n » et l'arrivée est annoncée. En mode simple, il s'ouvre,
          // sauf par-dessus une fenêtre ouverte.
          if (
            contexte === "simple" &&
            !document.querySelector('[role="dialog"][data-state="open"], [aria-modal="true"]')
          )
            setOuvert(true);
          useVisite.getState().annoncer(`Vous avez rejoint la visite ${invite}.`);
        });
    }, 600);
    return () => window.clearTimeout(t);
  }, [contexte]);

  useEffect(() => {
    if (ouvert) titre.current?.focus();
  }, [ouvert]);

  const fermer = () => {
    setOuvert(false);
    requestAnimationFrame(() => bouton.current?.focus());
  };

  const libelle = !code
    ? "Visite à plusieurs"
    : suivre && guideSuivi
      ? `Vous suivez ${guideSuivi.nom}`
      : `Visite à plusieurs · ${nombre}`;

  // Musée : dans la ligne du haut de la galerie (portail) ; sinon (mode simple) en bas à droite
  const position = emplacement
    ? "pointer-events-auto"
    : contexte === "musee"
      ? "fixed top-20 left-1/2 -translate-x-1/2 sm:top-8"
      : // Téléphone : icône seule (+ nombre de visiteurs), pour ne pas cacher le texte qui défile dessous
        "fixed right-4 bottom-4 max-sm:px-3 bas:px-3";

  // Musée : colonne de droite, SOUS l'année et la pastille, AU-DESSUS de la barre du temps : il ne cache
  // ni l'année, ni le score, ni la mission (à gauche), ni le centre de la scène. Mode simple : au-dessus du bouton.
  const placementPanneau =
    contexte === "musee"
      ? "inset-x-3 top-36 max-h-[calc(100svh-15rem)] sm:inset-x-auto sm:top-48 sm:right-8 sm:bottom-[8.5rem] sm:max-h-none sm:w-[360px] court:top-40"
      : "inset-x-3 bottom-20 max-h-[calc(100svh-7rem)] sm:inset-x-auto sm:right-4 sm:w-[360px]";

  const lanceur = (
    <button
      ref={bouton}
      type="button"
      aria-expanded={ouvert}
      aria-controls="vg-panneau"
      onClick={() => (ouvert ? fermer() : setOuvert(true))}
      className={`vitre text-encre rounded-bouton shadow-vitre-md hover:bg-or/15 z-30 inline-flex min-h-11 items-center justify-center gap-2 px-4 text-sm font-medium ${position}`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current stroke-2">
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M3 19c0-3.3 2.7-5 6-5s6 1.7 6 5M15 14.5c3 0 6 1.3 6 4.5" strokeLinecap="round" />
      </svg>
      {/* Téléphone : icône seule (+ nombre de visiteurs) ; le libellé reste lu par les lecteurs d'écran */}
      <span className={contexte === "simple" ? "bas:sr-only max-sm:sr-only" : "max-sm:sr-only"}>
        {libelle}
      </span>
      {code ? (
        <span
          aria-hidden="true"
          className={`font-chiffre hidden max-sm:inline ${contexte === "simple" ? "bas:inline" : ""}`}
        >
          {nombre}
        </span>
      ) : null}
    </button>
  );

  return (
    <>
      {emplacement ? createPortal(lanceur, emplacement) : lanceur}

      {ouvert ? (
        <section
          ref={panneau}
          data-bloque-defilement
          id="vg-panneau"
          aria-labelledby="vg-titre"
          onKeyDown={(e: KeyboardEvent) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              fermer();
            }
          }}
          className={`affiche fixed z-40 overflow-y-auto p-5 ${placementPanneau}`}
        >
          <div className="mb-4 flex items-start justify-between gap-2">
            <h2 id="vg-titre" ref={titre} tabIndex={-1} className="font-titre text-xl font-semibold">
              Visite à plusieurs
            </h2>
            <button
              type="button"
              onClick={fermer}
              aria-label="Fermer le panneau de la visite à plusieurs"
              className="rounded-bouton hover:bg-encre/5 inline-grid size-11 shrink-0 place-items-center"
            >
              <IconeFermer />
            </button>
          </div>
          {code ? <Salon /> : <Accueil contexte={contexte} />}
        </section>
      ) : null}

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {/* Espace insécable alterné : un même message répété est bien ré-annoncé */}
        {annonce.texte + (annonce.n % 2 ? " " : "")}
      </p>
    </>
  );
}
