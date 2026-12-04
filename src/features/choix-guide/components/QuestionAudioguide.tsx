"use client";

import { Bouton, Dialog } from "@/components/ui";
import { useMusee } from "@/store";

type Props = {
  ouvert: boolean;
  /** Échap ou « Fermer » : on reste sur la page, rien n'est enregistré */
  onFermer: () => void;
  /** Réponse enregistrée : on entre dans la Khaïma */
  onRepondu: () => void;
};

/**
 * Audioguide, demandé UNE fois, dans une fenêtre qui s'ouvre après « Entrer dans la Khaïma »
 * (impossible à manquer, contrairement à une question posée dans la page).
 * Oui = la voix démarre dès qu'un cartel s'ouvre (Pause / Reprendre, sous-titres). Non = bouton « Écouter ».
 * Déjà répondu = la fenêtre ne s'ouvre plus ; on change d'avis dans le Menu (bouton « Audioguide »).
 */
export function QuestionAudioguide({ ouvert, onFermer, onRepondu }: Props) {
  const repondre = (actif: boolean) => {
    useMusee.getState().choisirAudioguide(actif);
    onRepondu();
  };

  return (
    <Dialog
      ouvert={ouvert}
      onChange={(o) => (o ? null : onFermer())}
      // Espace insécable avant « ? » : le point d'interrogation ne passe jamais seul à la ligne
      titre={"Une voix vous raconte chaque œuvre ?"}
      largeur="etroite"
    >
      <p className="text-encre-moyenne mt-3 text-base leading-relaxed">
        Dès que vous ouvrez une œuvre, elle est racontée à voix haute, avec les sous-titres. Vous pourrez la
        mettre en pause, et changer d&apos;avis à tout moment dans le Menu.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Bouton className="flex-1 whitespace-nowrap" onClick={() => repondre(true)}>
          Oui, racontez-moi
        </Bouton>
        <Bouton variante="secondaire" className="flex-1 whitespace-nowrap" onClick={() => repondre(false)}>
          Non, je préfère lire
        </Bouton>
      </div>
    </Dialog>
  );
}
