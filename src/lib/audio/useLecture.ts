"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { fichierVoix } from "./voixEnregistrees";

const rien = () => () => {};

/** Un seul son à la fois sur tout le site (voix enregistrée en cours, quel que soit le bouton) */
let audioCourant: HTMLAudioElement | null = null;

function toutArreter() {
  if (audioCourant) {
    audioCourant.pause();
    audioCourant = null;
  }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

/**
 * Lecture à voix haute : voix enregistrée (ElevenLabs, fichier statique) quand le texte a été enregistré,
 * sinon Web Speech API (aucune dépendance), par exemple pour les phrases avec le prénom du visiteur.
 */
export function useLecture() {
  // false côté serveur, vrai si le navigateur sait lire à voix haute
  const disponible = useSyncExternalStore(
    rien,
    () => "speechSynthesis" in window || "Audio" in window,
    () => false,
  );
  const [enCours, setEnCours] = useState<string | null>(null);

  useEffect(() => toutArreter, []);

  /** `voix` (Sprint 6) : débit et hauteur propres à un guide (facultatif, voix du navigateur seulement). */
  const lire = useCallback(
    (cle: string, texte: string, voix?: { rate: number; pitch: number }) => {
      if (!disponible) return;
      toutArreter();
      if (enCours === cle) {
        setEnCours(null);
        return;
      }

      const parle = () => {
        if (!("speechSynthesis" in window)) return setEnCours(null);
        const u = new SpeechSynthesisUtterance(texte);
        u.lang = "fr-FR";
        u.rate = voix?.rate ?? 0.95;
        u.pitch = voix?.pitch ?? 1;
        u.onend = () => setEnCours(null);
        u.onerror = () => setEnCours(null);
        window.speechSynthesis.speak(u);
      };

      setEnCours(cle);
      const fichier = fichierVoix(texte);
      if (!fichier) return parle();

      const audio = new Audio(fichier);
      audioCourant = audio;
      audio.onended = () => {
        if (audioCourant === audio) audioCourant = null;
        setEnCours(null);
      };
      // Coupé par un autre bouton « Écouter » : ce bouton-ci revient à « Écouter »
      audio.onpause = () => {
        if (!audio.ended) setEnCours((c) => (c === cle ? null : c));
      };
      // Fichier introuvable ou lecture refusée : la voix du navigateur prend le relais
      audio.play().catch(() => {
        if (audioCourant !== audio) return;
        audioCourant = null;
        parle();
      });
    },
    [disponible, enCours],
  );

  return { disponible, enCours, lire };
}
