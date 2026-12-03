import { useScroll } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils } from "three";
import { trouverOeuvre } from "@/lib/oeuvres";
import { useMusee, type EtatMusee } from "@/store";
import {
  anneeVersOffset,
  courbe,
  offsetVersAnnee,
  penteCourbe,
  PLONGEE,
  PORTEE_REGARD,
  positionCamera,
} from "../lib/layout";
import { usePrefereMoinsDeMouvement } from "../lib/mouvement";
import { PLACEMENTS } from "./Oeuvres";

type Cible = NonNullable<EtatMusee["cible"]>;

/** W3 : regard vers le stand qui arrive (au plus 8°), quand il est à ~10 unités devant */
const ANGLE_STAND = MathUtils.degToRad(8);
const DISTANCE_STAND = 10;
const PORTEE_STAND = 7;
/** W3 : regard libre en glissant (au plus 25° de chaque côté), au-delà de 6 px de geste */
const ANGLE_LIBRE = MathUtils.degToRad(25);
const SEUIL_GLISSER = 6;

/** R1 (Sprint 7) : lissage de la caméra (≈ 95 % du trajet en 0,5 s ; aucun si mouvement réduit) */
const LISSAGE = 6;
/** R1-bis : un trajet programmé est considéré fini à 2 px de l'arrivée, ou au plus tard après 1,5 s */
const MARGE_ARRIVEE = 2;
const DUREE_MAX_TRAJET = 1500;
/** R1 : si le conteneur n'est pas encore prêt (pas encore haut), on réessaie, ~30 images au plus */
const ESSAIS_MAX = 30;
/** Touches qui font défiler le conteneur quand il a le focus */
const TOUCHES_DEFILEMENT = new Set(["PageUp", "PageDown", "Home", "End", " ", "ArrowUp", "ArrowDown"]);

const DEV = process.env.NODE_ENV !== "production";
/** R1 debug : traces en développement seulement (rien en production) */
const journal = (...args: unknown[]) => {
  if (DEV) console.debug("[CameraTemps]", ...args);
};

/** Position de défilement réelle du conteneur, de 0 à 1 */
function offsetReel(el: HTMLElement): number {
  const max = el.scrollHeight - el.clientHeight;
  return max > 0 ? MathUtils.clamp(el.scrollTop / max, 0, 1) : 0;
}

/**
 * US-2.2 : le défilement fait avancer la caméra sur le chemin et met à jour l'année du store.
 * US-2.6 : une « cible » du store (œuvre ou année) fait défiler jusqu'à elle.
 *
 * R1 (Sprint 7) : la caméra lit DIRECTEMENT la position réelle du conteneur de défilement, avec
 * son propre lissage. Avant, elle lisait la valeur interne de drei (scroll.offset), mise à jour
 * seulement par l'écouteur de drei (branché une image plus tard, muet pendant sa première image,
 * longueur mesurée une fois) : un défilement programmé tombé dans cette fenêtre désynchronisait
 * la caméra, qui restait figée (ex. sur 2031, dernière étape de la visite).
 * ScrollControls reste utilisé pour le conteneur de défilement et les clics sur les stands.
 */
export function CameraTemps() {
  const scroll = useScroll();
  const reduit = usePrefereMoinsDeMouvement();
  // Orientation du regard (radians). Mutée dans les gestionnaires et useFrame : aucun re-rendu.
  const regard = useRef({ stand: 0, libre: 0, actuel: 0 });
  // Position lissée de la caméra sur le chemin (0 → 1) ; null = pas encore initialisée
  const offsetLisse = useRef<number | null>(null);

  // Le conteneur de défilement est dans une zone aria-hidden : il ne doit pas recevoir le focus.
  useEffect(() => {
    scroll.el.setAttribute("tabindex", "-1");
  }, [scroll]);

  useEffect(() => {
    const el = scroll.el;
    /** R1-bis : trajet programmé en cours (position visée, heure limite) */
    let trajet: { top: number; fin: number } | null = null;
    let essai = 0;

    const effacerCible = (raison: string) => {
      trajet = null;
      const etat = useMusee.getState();
      if (!etat.cible) return;
      journal("cible effacée :", raison);
      etat.viser(null);
    };

    const aller = (cible: Cible) => {
      // Une œuvre (son année) ou directement une année (étape du guide, frise, ±)
      const annee = cible.id !== undefined ? trouverOeuvre(cible.id)?.annee : cible.annee;
      if (annee === undefined) return;
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 0) {
        // R1 : conteneur pas encore prêt (montage de la scène) → on réessaie à l'image suivante
        if (essai++ < ESSAIS_MAX) {
          journal("conteneur pas prêt, scrollTo relancé (essai", essai, ")");
          requestAnimationFrame(() => {
            if (useMusee.getState().cible === cible) aller(cible);
          });
        }
        return;
      }
      essai = 0;
      const top = Math.round(anneeVersOffset(annee) * max);
      trajet = { top, fin: performance.now() + DUREE_MAX_TRAJET };
      // « instant » : jamais de défilement progressif, quel que soit le CSS
      el.scrollTo({ top, behavior: "instant" });
    };

    // B6 (Sprint 5) : une cible demandée AVANT que la scène soit prête est appliquée à l'arrivée.
    const enAttente = useMusee.getState().cible;
    if (enAttente) requestAnimationFrame(() => aller(enAttente));

    const desabonner = useMusee.subscribe((etat, avant) => {
      if (!etat.cible || etat.cible === avant.cible) return;
      aller(etat.cible);
    });

    // A8 + R1-bis : pendant un trajet programmé, aucun événement « scroll » n'efface la cible
    // (fin du trajet à l'arrivée ou après 1,5 s). Hors trajet, un défilement qui ne vient pas de
    // nous (barre de défilement, trackpad…) efface la cible.
    const surDefilement = () => {
      if (trajet) {
        if (Math.abs(el.scrollTop - trajet.top) < MARGE_ARRIVEE || performance.now() > trajet.fin) {
          trajet = null;
        }
        return;
      }
      effacerCible("défilement hors trajet programmé");
    };
    // Vraies entrées du visiteur : elles annulent le trajet en cours et effacent la cible
    const molette = () => effacerCible("molette");
    const toucher = () => effacerCible("toucher");
    const pointeur = () => effacerCible("pointeur sur la zone de défilement");
    const clavier = (e: KeyboardEvent) => {
      if (TOUCHES_DEFILEMENT.has(e.key)) effacerCible(`touche ${e.key}`);
    };

    el.addEventListener("scroll", surDefilement, { passive: true });
    el.addEventListener("wheel", molette, { passive: true });
    el.addEventListener("touchstart", toucher, { passive: true });
    el.addEventListener("pointerdown", pointeur);
    el.addEventListener("keydown", clavier);

    return () => {
      desabonner();
      el.removeEventListener("scroll", surDefilement);
      el.removeEventListener("wheel", molette);
      el.removeEventListener("touchstart", toucher);
      el.removeEventListener("pointerdown", pointeur);
      el.removeEventListener("keydown", clavier);
    };
  }, [scroll]);

  // Une fenêtre non modale est ouverte (cartel, didacticiel, visite à plusieurs : [data-bloque-defilement]) :
  // la molette et le doigt ne font plus voyager dans le temps tant qu'elle n'est pas fermée.
  // Les trajets programmés (← →, frise, suivre le guide) passent toujours : scrollTo marche sans overflow.
  useEffect(() => {
    const el = scroll.el;
    const appliquer = () => {
      const bloque = document.querySelector("[data-bloque-defilement]") !== null;
      el.style.setProperty("overflow-y", bloque ? "hidden" : "auto");
    };
    appliquer();
    const observateur = new MutationObserver(appliquer);
    observateur.observe(document.body, { childList: true, subtree: true });
    return () => {
      observateur.disconnect();
      el.style.setProperty("overflow-y", "auto");
    };
  }, [scroll]);

  // W3 : glisser horizontalement (souris ou doigt) pour regarder autour, retour au centre au relâchement.
  // Le défilement vertical reste celui du conteneur (touch-action: pan-y).
  useEffect(() => {
    const el = scroll.el;
    el.style.setProperty("touch-action", "pan-y");
    let depart: number | null = null;
    const bas = (e: PointerEvent) => {
      depart = e.clientX;
    };
    const bouge = (e: PointerEvent) => {
      if (depart === null) return;
      const ecart = e.clientX - depart;
      if (Math.abs(ecart) < SEUIL_GLISSER) return;
      // Geste « attraper le décor » : glisser vers la droite tourne le regard vers la gauche
      regard.current.libre = MathUtils.clamp((ecart / el.clientWidth) * 1.4, -ANGLE_LIBRE, ANGLE_LIBRE);
    };
    const haut = () => {
      depart = null;
      regard.current.libre = 0;
    };
    el.addEventListener("pointerdown", bas);
    window.addEventListener("pointermove", bouge);
    window.addEventListener("pointerup", haut);
    window.addEventListener("pointercancel", haut);
    return () => {
      el.removeEventListener("pointerdown", bas);
      window.removeEventListener("pointermove", bouge);
      window.removeEventListener("pointerup", haut);
      window.removeEventListener("pointercancel", haut);
    };
  }, [scroll]);

  useFrame(({ camera }, delta) => {
    // R1 : position réelle du conteneur, lissée ici (instantanée au premier affichage et si
    // mouvement réduit : pas de traversée du chemin au chargement)
    const vise = offsetReel(scroll.el);
    const precedent = offsetLisse.current;
    const offset =
      precedent === null || reduit ? vise : MathUtils.damp(precedent, vise, LISSAGE, Math.min(delta, 0.1));
    offsetLisse.current = offset;

    const anneeDecimale = offsetVersAnnee(offset);
    const z = positionCamera(anneeDecimale);
    // W3 : la caméra suit la courbe et regarde dans l'axe du chemin (même plongée qu'avant)
    const x = courbe(z);
    camera.position.x = x;
    camera.position.z = z;
    camera.lookAt(x - penteCourbe(z) * PORTEE_REGARD, camera.position.y - PLONGEE, z - PORTEE_REGARD);

    // W3 : se tourner un peu vers le stand qui arrive, puis ajouter le regard libre
    let vers = 0;
    let meilleurPoids = 0;
    for (const p of PLACEMENTS) {
      const devant = z - p.position[2];
      const poids = 1 - Math.abs(devant - DISTANCE_STAND) / PORTEE_STAND;
      if (poids <= meilleurPoids) continue;
      meilleurPoids = poids;
      const angle = Math.atan2(-(p.position[0] - x), devant);
      vers = MathUtils.clamp(angle * 0.45, -ANGLE_STAND, ANGLE_STAND) * poids;
    }
    const r = regard.current;
    // Mouvement réduit : aucun lissage (le regard suit directement le geste et le défilement)
    const lissage = reduit ? 1 : Math.min(1, delta * 3);
    r.stand += (vers - r.stand) * lissage;
    r.actuel += (r.libre - r.actuel) * lissage;
    camera.rotateY(r.stand + r.actuel);

    // Lecture sans abonnement : aucun re-rendu React à chaque image
    const annee = Math.round(anneeDecimale);
    const etat = useMusee.getState();
    if (etat.annee !== annee) etat.setAnnee(annee);
  });

  return null;
}
