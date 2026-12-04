"use client";

import { aUneVoix, useLecture } from "@/lib/audio/useLecture";
import { Bouton } from "./Bouton";
import { IconeSon } from "./icones";

type Props = {
  /** Identifiant de la lecture (une œuvre, une étape…) */
  cle: string;
  texte: string;
  /** Complète le nom accessible : « Écouter le cartel », « Écouter Mariem »… */
  nom?: string;
  /** Texte visible (par défaut « Écouter ») */
  libelle?: string;
  className?: string;
  /** Sprint 9 : « principal » quand c'est l'action principale de l'écran (page d'une œuvre) */
  variante?: "principal" | "secondaire";
};

/**
 * Bouton « Écouter » : voix enregistrée (ElevenLabs, via useLecture). N'apparaît pas si le texte n'a pas de
 * voix enregistrée ou si le navigateur ne sait pas jouer un fichier audio.
 * U6 (Sprint 5) : toujours icône + texte (jamais l'icône seule).
 * La lecture s'arrête quand le bouton est démonté : donner une `key` liée au contenu
 * (œuvre, étape) pour couper la lecture au changement.
 */
export function BoutonEcouter({
  cle,
  texte,
  nom,
  libelle = "Écouter",
  className = "",
  variante = "secondaire",
}: Props) {
  const { disponible, enCours, lire } = useLecture();
  if (!disponible || !aUneVoix(texte)) return null;

  const enLecture = enCours === cle;
  const visible = enLecture ? "Arrêter" : libelle;
  // Le nom accessible commence par le texte visible (critère « label dans le nom »)
  const nomAccessible = enLecture ? `Arrêter la lecture de ${nom}` : `${libelle} ${nom}`;

  return (
    <Bouton
      variante={variante}
      className={`px-4 ${className}`}
      aria-label={nom ? nomAccessible : undefined}
      onClick={() => lire(cle, texte)}
    >
      <IconeSon />
      {visible}
    </Bouton>
  );
}
