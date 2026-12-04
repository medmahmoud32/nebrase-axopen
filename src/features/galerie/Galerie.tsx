"use client";

import { useCallback, useEffect, useLayoutEffect, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { ANNEE_DEBUT, ROUTES } from "@/lib/constantes";
import { trouverOeuvre } from "@/lib/oeuvres";
import { useMusee } from "@/store";
import { Annee } from "./components/Annee";
import { Annonce } from "./components/Annonce";
import { BarreTemps } from "./components/BarreTemps";
import { Cartel } from "./components/Cartel";
import { CartelOuvert } from "./components/CartelOuvert";
import { Didacticiel } from "./components/Didacticiel";
import { Indice } from "./components/Indice";
import { Logo } from "./components/Logo";
import { MessagePorte } from "./components/MessagePorte";
import { ToastSouvenir } from "./components/ToastSouvenir";
import { Menu } from "./components/Menu";
import { fermerCartelEtRendreFocus, ID_BOUTON_MENU, suivreOuvreur } from "./lib/focus";
import { estEnMission } from "./lib/mission";
import { useClavier } from "./lib/useClavier";
import { useDidacticielVu } from "./lib/useSouvenirsSauves";

/**
 * Où ranger la mission :
 * - « colonne » (≥ 640 px de large, assez haut) : sous l'année, à sa largeur ;
 * - « telephone » (téléphone à la verticale) : en haut à droite aussi, sous la pastille de score,
 *   pour laisser la scène dégagée ;
 * - « bas » (écran très peu haut : téléphone à l'horizontale) : repliée, au-dessus de la barre du temps.
 */
type PlaceMission = "colonne" | "telephone" | "bas";
function usePlaceMission(): PlaceMission {
  const [place, setPlace] = useState<PlaceMission>("bas");
  useEffect(() => {
    const haut = window.matchMedia("(min-height: 501px)");
    const large = window.matchMedia("(min-width: 640px)");
    const lire = () => setPlace(!haut.matches ? "bas" : large.matches ? "colonne" : "telephone");
    lire();
    haut.addEventListener("change", lire);
    large.addEventListener("change", lire);
    return () => {
      haut.removeEventListener("change", lire);
      large.removeEventListener("change", lire);
    };
  }, []);
  return place;
}

/**
 * Sprint 10 (lot 2) : morceaux d'interface du mini-jeu (features/jeu), assemblés par la page.
 * Chacun est facultatif : sans eux, la galerie reste celle du mode « défilement ».
 */
export type MorceauxJeu = {
  /** Mode jeu : barre du bas simplifiée, lien « Mode simple » sous le logo */
  actif?: boolean;
  /** Pastille score · temps · objectifs, sous l'année */
  pastille?: ReactNode;
  /** Guide en coin, avatar et commandes, juste au-dessus de la barre */
  piste?: ReactNode;
  /** Contenu ajouté en tête du Menu (légende, objectifs, chrono) */
  menu?: ReactNode;
  /** Objectifs + score, à la place de l'indice quand rien d'autre n'occupe la place (4 vitres) */
  hud?: ReactNode;
  /** Écran de mission, carte des pavillons, gains de points (fenêtres et annonces) */
  couche?: ReactNode;
};

type Props = {
  scene: ReactNode;
  /** Visite de Mariem (features/guide), assemblée par la page */
  guide?: ReactNode;
  jeu?: MorceauxJeu;
};

/**
 * Écrans 2 à 5 du design : l'interface posée sur la scène (US-2.4, 2.5, 2.6, 3.1, 3.3, 3.4).
 * Rendue dans le HTML initial. La scène et le guide sont reçus de la page :
 * galerie, scène et guide ne communiquent que par le store.
 *
 * Vitres visibles au maximum : logo, année, cartel OU Mariem, barre du temps (4).
 */
export function Galerie({ scene, guide, jeu }: Props) {
  // US-4.3 : on ne s'abonne qu'à « est-on en 2006 ? » (pas de re-rendu à chaque année)
  const auDebut = useMusee((s) => s.annee === ANNEE_DEBUT);
  const oeuvreOuverte = useMusee((s) => s.oeuvreOuverte);
  const enVisite = useMusee((s) => s.etapeGuide !== null);
  const ouvrir = useMusee((s) => s.ouvrir);
  const viser = useMusee((s) => s.viser);
  const setAnnee = useMusee((s) => s.setAnnee);
  const [histoireOuverte, setHistoireOuverte] = useState(false);
  const place = usePlaceMission();
  const mission = jeu?.hud && !enVisite ? jeu.hud : null;
  // U4 : didacticiel au premier passage (hors visite guidée), ou rouvert par « ? Aide »
  const didacticielVu = useDidacticielVu();
  const [aide, setAide] = useState(false);
  // Jamais pendant la visite de Mariem (sa vitre occupe la place : 4 vitres maximum)
  const didacticiel = !enVisite && (aide || !didacticielVu);
  const fermerDidacticiel = useCallback(() => {
    useMusee.getState().marquerDidacticielVu();
    // Rouvert depuis le menu : le focus revient au bouton « Menu »
    if (aide) requestAnimationFrame(() => document.getElementById(ID_BOUTON_MENU)?.focus());
    setAide(false);
  }, [aide]);
  // A9 (Sprint 7) : menu de pause
  const [menuOuvert, setMenuOuvert] = useState(false);
  const ouvrirMenu = useCallback(() => setMenuOuvert(true), []);
  // Sprint 10 (L4) : en mission, le logo demande « Quitter la mission ? » au lieu de partir
  const [menuQuitter, setMenuQuitter] = useState(false);
  const changerMenu = (o: boolean) => {
    if (!o) setMenuQuitter(false);
    setMenuOuvert(o);
  };
  const surLogo = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!estEnMission(useMusee.getState())) return;
    e.preventDefault();
    setMenuQuitter(true);
    setMenuOuvert(true);
  };

  // Chaque visite repart de 2006 sans œuvre ouverte ni visée.
  // useLayoutEffect : passe avant les useEffect des enfants (guide, message de la Porte),
  // qui ne voient donc jamais cette remise à zéro.
  // A9 (Sprint 7) : au retour de « Changer de guide », la caméra retourne à l'année quittée.
  useLayoutEffect(() => {
    const { anneeRetour, garderAnneeRetour, viserAnnee } = useMusee.getState();
    ouvrir(null);
    viser(null);
    setAnnee(ANNEE_DEBUT);
    if (anneeRetour !== null) {
      viserAnnee(anneeRetour);
      garderAnneeRetour(null);
    }
  }, [ouvrir, viser, setAnnee]);

  // C-1 : retient l'élément qui ouvre le cartel, pour lui rendre le focus à la fermeture
  useEffect(() => suivreOuvreur(), []);

  // Clavier de la galerie coupé pendant les fenêtres (histoire, menu). Échap sans rien d'ouvert → menu.
  useClavier(!histoireOuverte && !menuOuvert, ouvrirMenu);

  const oeuvre = trouverOeuvre(oeuvreOuverte);
  const fermerCartel = () => {
    setHistoireOuverte(false);
    fermerCartelEtRendreFocus();
  };

  return (
    <main id="contenu" className="bg-sable relative h-svh w-full overflow-hidden">
      <h1 className="sr-only">La galerie de Khaïma 2046, de 2006 à 2046</h1>
      <p className="sr-only">
        Faites défiler ou utilisez le curseur « Année » pour avancer dans le temps. Flèches gauche et droite :
        œuvre précédente ou suivante. Entrée : ouvrir le cartel de l&apos;œuvre. Échap : fermer, ou ouvrir le
        menu.
      </p>

      {scene}
      <Annonce />

      <div className="bas:gap-1 bas:p-2 pointer-events-none absolute inset-0 flex flex-col justify-between gap-4 p-3 max-sm:gap-2 sm:p-8">
        <header className="flex items-start justify-between gap-4">
          {/* Colonne de gauche : le logo, puis « Mode simple » et « Visite à plusieurs » dessous, même largeur */}
          <div className="bas:flex bas:items-center flex min-w-0 flex-wrap items-center gap-2 sm:grid sm:grid-cols-2 sm:items-stretch">
            <div className="bas:flex-none grid sm:col-span-2">
              <Logo onClick={surLogo} />
            </div>
            {/* Mode jeu : le mode simple reste visible (accessibilité), pas seulement dans le Menu */}
            {jeu?.actif ? (
              <Link
                href={ROUTES.simple}
                className="vitre text-encre rounded-bouton shadow-vitre-md hover:bg-or/15 pointer-events-auto inline-flex min-h-11 items-center justify-center px-4 text-sm font-medium"
              >
                Mode simple
              </Link>
            ) : null}
            {/* Emplacement des boutons ajoutés par la page (visite à plusieurs) : alignés sur la même ligne */}
            <div id="hud-emplacement" className={jeu?.actif ? "contents" : "contents sm:*:col-span-2"} />
          </div>
          {/* Colonne de droite : l'année, puis la mission dessous, à la largeur de l'année ; la pastille à côté */}
          <div className="bas:gap-1 flex flex-col items-end gap-2 max-sm:min-w-44 xl:flex-row-reverse xl:items-start xl:gap-3">
            <div className="grid gap-2">
              <Annee />
              {place === "colonne" ? mission : null}
            </div>
            {jeu?.pastille}
            {place === "telephone" ? mission : null}
          </div>
        </header>

        <div className="flex flex-1 flex-col items-center gap-2">
          <MessagePorte />
          <ToastSouvenir />
        </div>

        <div className="bas:gap-1 flex flex-col gap-2 sm:gap-4">
          {guide}
          {didacticiel ? (
            <Didacticiel onFermer={fermerDidacticiel} depuisAide={aide} />
          ) : oeuvre && !enVisite ? (
            <Cartel
              oeuvre={oeuvre}
              masque={histoireOuverte}
              onLire={() => {
                setHistoireOuverte(true);
                // Sprint 10 (lot 2) : histoire lue (+25 la première fois)
                useMusee.getState().lireHistoire(oeuvre.id);
              }}
              onFermer={fermerCartel}
            />
          ) : mission ? (
            place !== "bas" ? null : (
              mission
            )
          ) : auDebut && !enVisite ? (
            <Indice />
          ) : null}
          {/* R2 (Sprint 7) : la barre reste visible pendant la visite, aussi sur mobile
              (logo, année, bulle du guide, barre = 4 vitres) */}
          {jeu?.piste}
          <BarreTemps onMenu={ouvrirMenu} simple={jeu?.actif} />
        </div>
      </div>

      <Menu
        ouvert={menuOuvert}
        onChange={changerMenu}
        onAide={() => setAide(true)}
        quitter={menuQuitter}
        jeu={jeu?.menu}
      />
      {jeu?.couche}

      {oeuvre && !enVisite ? (
        <CartelOuvert oeuvre={oeuvre} ouvert={histoireOuverte} onChange={setHistoireOuverte} />
      ) : null}
    </main>
  );
}
