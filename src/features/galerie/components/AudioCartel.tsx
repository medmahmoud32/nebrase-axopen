"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bouton, IconeSon } from "@/components/ui";
import {
  arreterLecture,
  audioEnCours,
  cleEnCours,
  lireTexte,
  mettreEnPause,
  reprendreLecture,
  useEtatLecteur,
} from "@/lib/audio/useLecture";
import { chargerMinutage, estimerDebuts, indexMot, motsDe } from "@/lib/audio/voixEnregistrees";
import { texteAudio } from "@/lib/oeuvres";
import type { Oeuvre } from "@/lib/types";

/** Anneau de progression autour de l'icône pause / lecture (rayon 9, circonférence ≈ 56,5) */
function Anneau({ progression, enPause }: { progression: number; enPause: boolean }) {
  const tour = 2 * Math.PI * 9;
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 22 22"
      aria-hidden="true"
      focusable="false"
      className="block flex-none"
    >
      <circle cx="11" cy="11" r="9" fill="none" strokeWidth="2" className="stroke-current opacity-25" />
      <circle
        cx="11"
        cy="11"
        r="9"
        fill="none"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray={tour}
        strokeDashoffset={tour * (1 - progression)}
        transform="rotate(-90 11 11)"
        className="stroke-current"
      />
      {enPause ? (
        <path d="M9 7.5v7l5.5-3.5z" className="fill-current" />
      ) : (
        <path d="M8.5 7.5h1.8v7H8.5zM11.7 7.5h1.8v7h-1.8z" className="fill-current" />
      )}
    </svg>
  );
}

/**
 * Audioguide du cartel : la voix enregistrée raconte l'œuvre, les sous-titres suivent mot à mot,
 * le bouton propose Pause / Reprendre (anneau de progression).
 * - `auto` (préférence « audioguide ») : la lecture démarre dès l'ouverture du cartel (le clic sur le
 *   stand est le geste qui autorise le son). Jamais en mode simple (le cartel n'y existe pas).
 * - Fermer le cartel ou changer d'œuvre coupe la voix (démontage, `key` = œuvre).
 * Sous-titres : minutage ElevenLabs (public/audio/<empreinte>.json), sinon début des mots estimé.
 * Ils sont cachés aux lecteurs d'écran (le texte complet reste dans « Lire l'histoire »).
 */
export function useAudioCartel(
  oeuvre: Oeuvre,
  auto: boolean,
): { actif: boolean; sousTitres: ReactNode; bouton: ReactNode } {
  const cle = `cartel-${oeuvre.id}`;
  const texte = texteAudio(oeuvre);
  const lecteur = useEtatLecteur();
  const actif = lecteur.cle === cle && lecteur.statut !== "arret";
  const enPause = actif && lecteur.statut === "pause";

  const mots = motsDe(texte);
  // Les premiers mots (année, titre) sont déjà affichés dans le cartel : les sous-titres montrent l'histoire
  const debutHistoire = mots.length - motsDe(oeuvre.histoire).length;

  // États rangés par œuvre (cle) : changer d'œuvre repart de zéro sans remise à zéro explicite
  const [minutageDe, setMinutageDe] = useState<{ cle: string; debuts: number[] } | null>(null);
  const minutage = minutageDe?.cle === cle ? minutageDe.debuts : null;
  const [positionDe, setPositionDe] = useState({ cle: "", mot: -1, progression: 0 });
  const position = positionDe.cle === cle ? positionDe : { cle, mot: -1, progression: 0 };
  const boite = useRef<HTMLParagraphElement>(null);

  // Lecture automatique à l'ouverture (et à chaque nouvelle œuvre) ; arrêt à la fermeture ou au changement
  useEffect(() => {
    if (auto) lireTexte(cle, texte);
    return () => {
      if (cleEnCours() === cle) arreterLecture();
    };
    // Seulement quand l'œuvre change : basculer la préférence ne relance pas la voix
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);

  useEffect(() => {
    if (!actif || !lecteur.fichier || minutage) return;
    let vivant = true;
    void chargerMinutage(texte).then((m) => {
      if (vivant && m) setMinutageDe({ cle, debuts: m });
    });
    return () => {
      vivant = false;
    };
  }, [actif, lecteur.fichier, minutage, texte, cle]);

  // Suivi du temps : une image sur deux suffit, l'état ne change que si le mot ou l'anneau bougent
  useEffect(() => {
    if (!actif || !lecteur.fichier || enPause) return;
    let image = 0;
    const suivre = () => {
      const a = audioEnCours();
      if (a && a.duration > 0) {
        const debuts = minutage ?? estimerDebuts(mots, a.duration);
        const mot = indexMot(debuts, a.currentTime);
        const progression = a.currentTime / a.duration;
        setPositionDe((p) =>
          p.cle === cle && p.mot === mot && Math.abs(p.progression - progression) < 0.01
            ? p
            : { cle, mot, progression },
        );
      }
      image = requestAnimationFrame(suivre);
    };
    image = requestAnimationFrame(suivre);
    return () => cancelAnimationFrame(image);
    // mots dépend du texte (stable pour une œuvre)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actif, lecteur.fichier, enPause, minutage, cle]);

  // Le mot prononcé reste visible : la boîte défile ligne par ligne
  useEffect(() => {
    const b = boite.current;
    const span = b?.children[position.mot - debutHistoire] as HTMLElement | undefined;
    if (b && span) b.scrollTop = Math.max(0, span.offsetTop - span.offsetHeight * 1.2);
  }, [position.mot, debutHistoire]);

  const sousTitres = actif ? (
    <p
      ref={boite}
      aria-hidden="true"
      className="text-encre-moyenne relative max-h-[4.6rem] overflow-hidden scroll-smooth text-[15px] leading-relaxed motion-reduce:scroll-auto"
    >
      {mots.slice(debutHistoire).map((m, i) => {
        const n = i + debutHistoire;
        const classe =
          !lecteur.fichier || n > position.mot
            ? ""
            : n === position.mot
              ? "bg-lumiere text-encre rounded-sm"
              : "text-encre";
        return (
          <span key={n} className={classe}>
            {m}{" "}
          </span>
        );
      })}
    </p>
  ) : null;

  const bouton = !actif ? (
    <Bouton
      variante="secondaire"
      className="px-4"
      aria-label="Écouter le cartel"
      onClick={() => lireTexte(cle, texte)}
    >
      <IconeSon />
      Écouter
    </Bouton>
  ) : (
    <Bouton
      variante="secondaire"
      className="px-4"
      aria-label={enPause ? "Reprendre la lecture du cartel" : "Mettre en pause la lecture du cartel"}
      onClick={enPause ? reprendreLecture : mettreEnPause}
    >
      <Anneau progression={lecteur.fichier ? position.progression : 0} enPause={enPause} />
      {enPause ? "Reprendre" : "Pause"}
    </Bouton>
  );

  return { actif, sousTitres, bouton };
}
