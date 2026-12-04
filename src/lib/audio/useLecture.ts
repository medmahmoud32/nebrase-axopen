"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { attenuerVent } from "./ambiance";
import { fichierVoix } from "./voixEnregistrees";

/**
 * Lecteur partagé : UN seul son à la fois sur tout le site.
 * Voix enregistrée (ElevenLabs, fichier statique) quand le texte a été enregistré, sinon Web Speech API
 * (par exemple les phrases avec le prénom du visiteur). Aucun serveur : des fichiers et le navigateur.
 */
export type EtatLecteur = {
  /** Identifiant de la lecture en cours (une œuvre, une étape…), null si rien ne joue */
  cle: string | null;
  statut: "arret" | "lecture" | "pause";
  /** Vrai pour une voix enregistrée (fichier) : temps et durée connus, sous-titres synchronisés */
  fichier: boolean;
};

const ARRET: EtatLecteur = { cle: null, statut: "arret", fichier: false };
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

/** Élément audio de la voix enregistrée en cours (pour le temps écoulé et la durée), ou null */
export const audioEnCours = () => audio;

export function arreterLecture() {
  if (audio) {
    const a = audio;
    audio = null;
    a.pause();
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  if (etat.statut !== "arret") publier(ARRET);
}

export function mettreEnPause() {
  if (etat.statut !== "lecture") return;
  if (audio) audio.pause();
  else window.speechSynthesis.pause();
  publier({ ...etat, statut: "pause" });
}

export function reprendreLecture() {
  if (etat.statut !== "pause") return;
  if (audio) void audio.play().catch(arreterLecture);
  else window.speechSynthesis.resume();
  publier({ ...etat, statut: "lecture" });
}

/** Lance la lecture de `texte` (coupe celle en cours). `voix` : débit et hauteur de la voix du navigateur. */
export function lireTexte(cle: string, texte: string, voix?: { rate: number; pitch: number }) {
  arreterLecture();

  const parle = () => {
    if (!("speechSynthesis" in window)) return publier(ARRET);
    const u = new SpeechSynthesisUtterance(texte);
    u.lang = "fr-FR";
    u.rate = voix?.rate ?? 0.95;
    u.pitch = voix?.pitch ?? 1;
    const fin = () => {
      if (etat.cle === cle) publier(ARRET);
    };
    u.onend = fin;
    u.onerror = fin;
    publier({ cle, statut: "lecture", fichier: false });
    window.speechSynthesis.speak(u);
  };

  const fichier = fichierVoix(texte);
  if (!fichier) return parle();

  const a = new Audio(fichier);
  audio = a;
  a.onended = () => {
    if (audio !== a) return;
    audio = null;
    publier(ARRET);
  };
  // Pause / lecture venues d'ailleurs (touches multimédia du système) : l'état suit
  a.onpause = () => {
    if (audio === a && !a.ended && etat.statut === "lecture") publier({ ...etat, statut: "pause" });
  };
  a.onplay = () => {
    if (audio === a && etat.statut === "pause") publier({ ...etat, statut: "lecture" });
  };
  publier({ cle, statut: "lecture", fichier: true });
  // Fichier introuvable ou lecture refusée : la voix du navigateur prend le relais
  a.play().catch(() => {
    if (audio !== a) return;
    audio = null;
    parle();
  });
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
  // false côté serveur, vrai si le navigateur sait lire à voix haute
  const disponible = useSyncExternalStore(
    rien,
    () => "speechSynthesis" in window || "Audio" in window,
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

  /** `voix` (Sprint 6) : débit et hauteur propres à un guide (facultatif, voix du navigateur seulement). */
  const lire = useCallback(
    (cle: string, texte: string, voix?: { rate: number; pitch: number }) => {
      if (!disponible) return;
      if (etat.cle === cle && etat.statut !== "arret") return arreterLecture();
      lancees.current.add(cle);
      lireTexte(cle, texte, voix);
    },
    [disponible],
  );

  return { disponible, enCours, lire };
}
