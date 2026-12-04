"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { attenuerVent } from "./ambiance";
import { fichierVoix } from "./voixEnregistrees";

/**
 * Lecteur partagé : UN seul son à la fois sur tout le site.
 * Uniquement des voix enregistrées (ElevenLabs, fichiers statiques générés par `npm run voix`) :
 * aucun serveur, aucune voix de synthèse du navigateur. Un texte non enregistré n'a pas de bouton « Écouter ».
 */
export type EtatLecteur = {
  /** Identifiant de la lecture en cours (une œuvre, une étape…), null si rien ne joue */
  cle: string | null;
  statut: "arret" | "lecture" | "pause";
};

const ARRET: EtatLecteur = { cle: null, statut: "arret" };
let etat: EtatLecteur = ARRET;
let audio: HTMLAudioElement | null = null;
const abonnes = new Set<() => void>();

function publier(suivant: EtatLecteur) {
  etat = suivant;
  // Le vent d'ambiance baisse pendant que la voix parle
  attenuerVent(suivant.statut === "lecture");
  abonnes.forEach((f) => f());
}

const sAbonner = (f: () => void) => {
  abonnes.add(f);
  return () => abonnes.delete(f);
};

/** Identifiant de la lecture en cours (null si rien ne joue) */
export const cleEnCours = () => (etat.statut === "arret" ? null : etat.cle);

/** Élément audio de la voix en cours (pour le temps écoulé et la durée), ou null */
export const audioEnCours = () => audio;

/** Le texte a-t-il une voix enregistrée ? (sinon, pas de bouton « Écouter ») */
export const aUneVoix = (texte: string) => fichierVoix(texte) !== null;

export function arreterLecture() {
  if (audio) {
    const a = audio;
    audio = null;
    a.pause();
  }
  if (etat.statut !== "arret") publier(ARRET);
}

export function mettreEnPause() {
  if (etat.statut !== "lecture" || !audio) return;
  audio.pause();
  publier({ ...etat, statut: "pause" });
}

export function reprendreLecture() {
  if (etat.statut !== "pause" || !audio) return;
  void audio.play().catch(arreterLecture);
  publier({ ...etat, statut: "lecture" });
}

/** Numéro de la lecture en cours : une lecture coupée n'enchaîne plus sur la suivante */
let generation = 0;

/** Lance la lecture de `texte` (coupe celle en cours). */
export function lireTexte(cle: string, texte: string) {
  lireSuite(cle, [texte]);
}

/**
 * Lit plusieurs textes à la suite sous une seule clé (« Tout lire » du mode simple) : chaque texte joue sa
 * voix enregistrée, l'un après l'autre (un texte non enregistré est sauté).
 */
export function lireSuite(cle: string, textes: string[]) {
  arreterLecture();
  const numero = ++generation;
  const actuelle = () => numero === generation && etat.cle === cle && etat.statut !== "arret";

  const jouer = (i: number) => {
    if (i >= textes.length) return publier(ARRET);
    const suivant = () => {
      if (actuelle()) jouer(i + 1);
    };
    const fichier = fichierVoix(textes[i]);
    if (!fichier) return suivant();

    const a = new Audio(fichier);
    audio = a;
    a.onended = () => {
      if (audio !== a) return;
      audio = null;
      suivant();
    };
    // Pause / lecture venues d'ailleurs (touches multimédia du système) : l'état suit
    a.onpause = () => {
      if (audio === a && !a.ended && etat.statut === "lecture") publier({ ...etat, statut: "pause" });
    };
    a.onplay = () => {
      if (audio === a && etat.statut === "pause") publier({ ...etat, statut: "lecture" });
    };
    // Lecture refusée ou fichier introuvable : on passe au texte suivant
    a.play().catch(() => {
      if (audio !== a) return;
      audio = null;
      suivant();
    });
  };

  publier({ cle, statut: "lecture" });
  jouer(0);
}

/** État du lecteur partagé (se met à jour à chaque lecture, pause, fin) */
export function useEtatLecteur(): EtatLecteur {
  return useSyncExternalStore(
    sAbonner,
    () => etat,
    () => ARRET,
  );
}

const rien = () => () => {};

/**
 * Bouton « Écouter » simple : lire / arrêter. La lecture lancée par ce composant s'arrête quand il est
 * démonté (donner une `key` liée au contenu pour couper la lecture au changement d'œuvre ou d'étape).
 */
export function useLecture() {
  // false côté serveur, vrai si le navigateur sait jouer un fichier audio
  const disponible = useSyncExternalStore(
    rien,
    () => "Audio" in window,
    () => false,
  );
  const lecteur = useEtatLecteur();
  const enCours = lecteur.statut === "arret" ? null : lecteur.cle;
  const lancees = useRef(new Set<string>());

  useEffect(() => {
    const miennes = lancees.current;
    return () => {
      if (etat.cle && miennes.has(etat.cle)) arreterLecture();
    };
  }, []);

  /** `texte` : un texte, ou une liste lue à la suite (chaque texte avec sa voix enregistrée). */
  const lire = useCallback(
    (cle: string, texte: string | string[]) => {
      if (!disponible) return;
      if (etat.cle === cle && etat.statut !== "arret") return arreterLecture();
      lancees.current.add(cle);
      lireSuite(cle, Array.isArray(texte) ? texte : [texte]);
    },
    [disponible],
  );

  return { disponible, enCours, lire };
}
