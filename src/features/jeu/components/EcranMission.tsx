"use client";

import { useState } from "react";
import { Bouton, PortraitGuide } from "@/components/ui";
import { guidePourVisite } from "@/lib/guides";
import { prenomAffiche } from "@/lib/visiteur";
import { useMusee, type EtatMusee } from "@/store";
import { EcranPlein, IconeJouer } from "./EcranPlein";
import { ListeObjectifs } from "./ListeObjectifs";

/** Une progression existe déjà (mission commencée, souvenirs, points) : on demande avant d'effacer */
const aUneProgression = (s: EtatMusee) =>
  s.missionCommencee || s.score > 0 || s.souvenirsSauves.length > 0 || s.standsVisites.length > 0;

/**
 * J1 : ÉCRAN DE DÉPART, plein écran (voile nuit), avec le guide qui parle et les 4 objectifs.
 * Affiché dès que le guide est choisi et que la mission n'est pas commencée — quelle que soit la
 * façon d'arriver (accueil, /guide, rechargement, ancienne sauvegarde) — et quand on le rouvre depuis
 * le Menu. Avant de commencer, rien ne le ferme (ni Échap, ni un clic à côté) : pas de scène vide.
 * « Commencer » avec une progression existante → « Nouvelle partie ? » d'abord.
 */
export function EcranMission() {
  const guide = useMusee((s) => s.guide);
  const billet = useMusee((s) => s.billet);
  const enCours = useMusee((s) => s.missionCommencee);
  const visible = useMusee((s) => s.guide !== null && (s.ecranMission || !s.missionCommencee));
  const [confirmer, setConfirmer] = useState(false);

  const g = guidePourVisite(guide);
  const parole = g.etapes.bienvenue ?? "Les souvenirs de 2046 s'effacent. Aidez-moi à les sauver !";

  const fermer = () => {
    setConfirmer(false);
    useMusee.getState().ouvrirEcranMission(false);
  };
  const commencer = () => {
    if (!confirmer && aUneProgression(useMusee.getState())) {
      setConfirmer(true);
      return;
    }
    setConfirmer(false);
    useMusee.getState().commencerMission();
  };

  if (confirmer) {
    return (
      <EcranPlein
        ouvert={visible}
        titre="Nouvelle partie ?"
        description="Vos souvenirs sauvés et vos points seront remis à zéro. Vos mots dans le livre d'or sont gardés."
        onEchap={() => setConfirmer(false)}
      >
        <Bouton taille="lg" onClick={commencer}>
          Commencer
        </Bouton>
        <Bouton variante="secondaire" onClick={() => setConfirmer(false)}>
          Annuler
        </Bouton>
      </EcranPlein>
    );
  }

  return (
    <EcranPlein
      ouvert={visible}
      titre={
        <>
          Votre mission, <bdi>{prenomAffiche(billet)}</bdi>
        </>
      }
      description="Sauvez les souvenirs de 2046 avant que le sable ne les efface."
      onEchap={enCours ? fermer : undefined}
    >
      <figure className="m-0 flex items-start gap-3">
        <PortraitGuide guide={g.id} className="court:size-12 size-16 flex-none" />
        <blockquote className="bg-sable border-ligne rounded-vitre court:py-2 court:text-[15px] court:leading-normal m-0 border p-3 text-base leading-relaxed">
          <span className="font-bold">{g.nom} : </span>
          {parole}
        </blockquote>
      </figure>
      <ListeObjectifs />
      <Bouton taille="lg" onClick={commencer}>
        <IconeJouer />
        {enCours ? "Recommencer la mission" : "Commencer la mission"}
      </Bouton>
      {enCours ? (
        <Bouton variante="secondaire" onClick={fermer}>
          Continuer la mission en cours
        </Bouton>
      ) : null}
    </EcranPlein>
  );
}
