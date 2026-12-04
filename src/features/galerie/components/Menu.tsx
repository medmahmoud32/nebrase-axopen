"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Bouton, BoutonAudioguide, BoutonSon, Dialog, LienBouton } from "@/components/ui";
import { ROUTES } from "@/lib/constantes";
import { guidePourVisite, useGuideChoisi } from "@/lib/guides";
import { useMusee } from "@/store";
import { estEnMission } from "../lib/mission";
import { MonBillet } from "./MonBillet";

type Props = {
  ouvert: boolean;
  onChange: (ouvert: boolean) => void;
  /** Ouvre le didacticiel (aide et commandes) */
  onAide: () => void;
  /** Sprint 10 : ouvert directement sur « Quitter la mission ? » (clic sur le logo en mission) */
  quitter?: boolean;
  /** Sprint 10 (lot 2) : contenu du jeu (légende des salles, objectifs, chrono), en tête du menu */
  jeu?: ReactNode;
};

/**
 * A9 (Sprint 7) : menu de pause (bouton « Menu » ou Échap quand rien d'autre n'est ouvert).
 * Dialog Radix : piège du focus, Échap ferme, focus rendu à l'élément d'origine.
 * Un seul bouton principal : « Reprendre ».
 */
export function Menu({ ouvert, onChange, onAide, quitter = false, jeu }: Props) {
  const router = useRouter();
  const idGuide = useGuideChoisi();
  const guide = idGuide && idGuide !== "libre" ? guidePourVisite(idGuide) : null;
  const [confirmer, setConfirmer] = useState(false);
  const enVisite = useMusee((s) => s.etapeGuide !== null);
  const enMission = useMusee(estEnMission);
  const [quitterDemande, setQuitterDemande] = useState(false);
  const confirmerQuitter = quitter || quitterDemande;

  const changer = (o: boolean) => {
    if (!o) {
      setConfirmer(false);
      setQuitterDemande(false);
    }
    onChange(o);
  };

  const changerDeGuide = () => {
    // Retour au musée à la MÊME année après le choix (Galerie lit anneeRetour au montage)
    const etat = useMusee.getState();
    etat.garderAnneeRetour(etat.annee);
    changer(false);
    router.push(ROUTES.choixGuide);
  };

  return (
    <Dialog
      ouvert={ouvert}
      onChange={changer}
      titre={confirmerQuitter ? "Quitter la mission ?" : confirmer ? "Changer de guide" : "Menu"}
      description={
        confirmerQuitter || confirmer
          ? "Votre progression est gardée."
          : "Pause : reprendre, aide, son, audioguide, mode simple, guide ou accueil."
      }
      largeur="etroite"
    >
      {confirmerQuitter ? (
        // Sprint 10 (L4) : garde douce, jamais de blocage : quitter reste toujours possible
        <div className="mt-4 flex flex-col gap-3">
          <p className="text-lg leading-relaxed">
            Votre progression est gardée : souvenirs sauvés, rêves et réglages. Vous pourrez reprendre plus
            tard.
          </p>
          <Bouton onClick={() => changer(false)}>Continuer la mission</Bouton>
          <LienBouton href={ROUTES.accueil} variante="secondaire">
            Quitter vers l&apos;accueil
          </LienBouton>
        </div>
      ) : confirmer ? (
        <div className="mt-4 flex flex-col gap-3">
          <p className="text-lg leading-relaxed">
            Votre progression est conservée : souvenirs sauvés, rêves et réglages. Vous reviendrez au musée à
            la même année.
          </p>
          <Bouton onClick={changerDeGuide}>Choisir un autre guide</Bouton>
          <Bouton variante="secondaire" onClick={() => setConfirmer(false)}>
            Annuler
          </Bouton>
        </div>
      ) : (
        <nav aria-label="Menu de pause" className="mt-4 flex flex-col gap-3">
          <Bouton onClick={() => changer(false)}>Reprendre</Bouton>
          {jeu}
          <Bouton
            variante="secondaire"
            onClick={() => {
              changer(false);
              onAide();
            }}
          >
            Aide et commandes
          </Bouton>
          <BoutonSon />
          <BoutonAudioguide />
          {/* R4 (Sprint 7) : pendant une visite, on la reprend (pas de relance depuis 2006) */}
          {enVisite ? (
            <Bouton variante="secondaire" onClick={() => changer(false)}>
              Reprendre la visite
            </Bouton>
          ) : guide ? (
            <LienBouton
              href={ROUTES.visiteGuidee}
              variante="secondaire"
              onClick={() => {
                changer(false);
                useMusee.getState().demarrerGuide();
              }}
            >
              Visite avec {guide.nom}
            </LienBouton>
          ) : null}
          <Bouton variante="secondaire" onClick={() => setConfirmer(true)}>
            {idGuide ? "Changer de guide" : "Choisir un guide"}
          </Bouton>
          <MonBillet />
          <LienBouton href={ROUTES.simple} variante="secondaire">
            Mode simple
          </LienBouton>
          {enMission ? (
            <Bouton variante="secondaire" onClick={() => setQuitterDemande(true)}>
              Quitter vers l&apos;accueil
            </Bouton>
          ) : (
            <LienBouton href={ROUTES.accueil} variante="secondaire">
              Quitter vers l&apos;accueil
            </LienBouton>
          )}
        </nav>
      )}
    </Dialog>
  );
}
