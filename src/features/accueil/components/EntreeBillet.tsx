"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bouton, Dialog, LienBouton } from "@/components/ui";
import { ROUTES } from "@/lib/constantes";
import { useValeurSauvegardee } from "@/lib/hydratation";
import { MODE_JEU } from "@/lib/mode";
import { prenomAffiche } from "@/lib/visiteur";
import { useMusee } from "@/store";

// Le guichet (CSS 3D, billet animé) n'est chargé qu'au clic : jamais dans le premier chargement
/** Hauteur fluide : suit la hauteur de l'écran, jamais sous 44 px (cible tactile) */
const HAUTEUR_PRINCIPAL = { height: "clamp(2.75rem, 7.5svh, 3.5rem)" };
const HAUTEUR_SECONDAIRE = { height: "clamp(2.75rem, 6.5svh, 3rem)" };

const Guichet = dynamic(() => import("./Guichet").then((m) => m.Guichet), { ssr: false });

/**
 * Sprint 11 : entrée de l'Accueil, avec le billet.
 * - Première visite : « Commencer l'aventure » ouvre le guichet (billet), sauf « Entrer sans billet » déjà choisi.
 * - Billet existant : « Bon retour, {Prénom} ! », « Continuer ma mission » (principal) et
 *   « Je ne suis pas {Prénom} » (nouveau billet, progression remise à zéro après confirmation).
 * Le HTML pré-rendu montre la première visite ; la sauvegarde est lue après l'hydratation.
 */
export function EntreeBillet() {
  const router = useRouter();
  const billet = useValeurSauvegardee((s) => (s.billet ? s.billet.prenom : null));
  const sansBillet = useValeurSauvegardee((s) => s.sansBillet);
  const [guichet, setGuichet] = useState(false);
  const [confirmer, setConfirmer] = useState(false);
  const destination = MODE_JEU ? ROUTES.musee : ROUTES.choixGuide;

  const commencer = () => {
    if (sansBillet) router.push(destination);
    else setGuichet(true);
  };

  const nouveauBillet = () => {
    useMusee.getState().nouveauVisiteur();
    setConfirmer(false);
    setGuichet(true);
  };

  const prenom = billet === null || billet === undefined ? null : prenomAffiche({ prenom: billet });
  const aUnPrenom = Boolean(billet?.trim());

  return (
    <div className="flex w-full flex-col gap-[clamp(0.375rem,1.4svh,0.625rem)]">
      {prenom ? (
        <>
          <p className="font-titre text-2xl font-semibold sm:text-[clamp(1.25rem,3.6svh,1.5rem)]">
            Bon retour, <bdi>{prenom}</bdi> !
          </p>
          <LienBouton href={destination} taille="lg" style={HAUTEUR_PRINCIPAL}>
            Continuer ma mission
          </LienBouton>
          <Bouton variante="secondaire" style={HAUTEUR_SECONDAIRE} onClick={() => setConfirmer(true)}>
            {aUnPrenom ? (
              <span>
                Je ne suis pas <bdi>{prenom}</bdi>
              </span>
            ) : (
              "Nouveau billet"
            )}
          </Bouton>
        </>
      ) : (
        <>
          <Bouton taille="lg" style={HAUTEUR_PRINCIPAL} onClick={commencer}>
            {MODE_JEU ? "Commencer l'aventure" : "Commencer la visite"}
          </Bouton>
          <LienBouton href={ROUTES.choixGuide} variante="secondaire" style={HAUTEUR_SECONDAIRE}>
            Visite guidée
          </LienBouton>
        </>
      )}

      <Dialog
        ouvert={confirmer}
        onChange={setConfirmer}
        titre="Nouveau billet ?"
        description="Votre progression sera remise à zéro : souvenirs, mission et guide. Les mots du livre d'or sont gardés."
        largeur="etroite"
      >
        <div className="mt-4 flex flex-col gap-3">
          <Bouton taille="lg" onClick={nouveauBillet}>
            Prendre un nouveau billet
          </Bouton>
          <Bouton variante="secondaire" onClick={() => setConfirmer(false)}>
            Annuler
          </Bouton>
        </div>
      </Dialog>

      {guichet ? <Guichet onFermer={() => setGuichet(false)} /> : null}
    </div>
  );
}
