import { Projecteur } from "./Projecteur";
import { Fragment, useMemo } from "react";
import { Color } from "three";
import { OEUVRES, trouverOeuvre } from "@/lib/oeuvres";
import { SALLES } from "@/lib/salles";
import { useMusee } from "@/store";
import { couleurSalle, type CouleursScene } from "../lib/couleurs";
import { ECHELLE_STAND, MODE_NAVIGATION, placerOeuvres } from "../lib/layout";
import { usePrefereMoinsDeMouvement } from "../lib/mouvement";
import { Oeuvre } from "./Oeuvre";

/** Calculé une fois : ajouter une œuvre dans oeuvres.json suffit à la placer. */
export const PLACEMENTS = placerOeuvres(OEUVRES);

/** Image en couleurs réelles (teinte neutre) */
const BLANC = new Color(1, 1, 1);

/**
 * US-2.3 : toutes les œuvres, de part et d'autre du chemin.
 * US-3.2 : les souvenirs du futur non sauvés sont gris et transparents (image comprise, I2).
 * US-3.3 : un clic ou un toucher sur l'un d'eux le sauve, puis ouvre le cartel.
 */
export function Oeuvres({ couleurs }: { couleurs: CouleursScene }) {
  const sauves = useMusee((s) => s.souvenirsSauves);
  // J2 (mode jeu) : pavillon choisi → arches devant ses stands, les autres atténués
  const pavillon = useMusee((s) => (MODE_NAVIGATION === "jeu" ? s.pavillon : null));
  const salleChoisie = pavillon && pavillon !== "libre" ? pavillon : null;
  const reduit = usePrefereMoinsDeMouvement();
  // Gris plus sombre que le brouillard : la silhouette reste repérable dans la brume
  const gris = useMemo(() => couleurs.brume.clone().multiplyScalar(0.75), [couleurs]);
  const couleursPlaque = useMemo(
    () => ({ fond: couleurs.sableClair, texte: couleurs.encre, accent: couleurs.porte }),
    [couleurs],
  );

  const choisir = (id: string) => {
    const etat = useMusee.getState();
    // Pendant la visite de Mariem, un clic sur une œuvre quitte la visite puis agit normalement
    if (etat.etapeGuide !== null) etat.quitterGuide();
    if (trouverOeuvre(id)?.futur && !etat.souvenirsSauves.includes(id)) etat.sauver(id);
    etat.viser(id);
    etat.ouvrir(id);
  };

  return (
    <group name="oeuvres">
      {PLACEMENTS.map((p) => {
        const efface = p.oeuvre.futur && !sauves.includes(p.oeuvre.id);
        return (
          <Fragment key={p.oeuvre.id}>
            {/* Nuit de la Khaïma : projecteur au-dessus de la vitrine (pas sur les souvenirs effacés) */}
            {efface ? null : (
              <group position={p.position} scale={ECHELLE_STAND}>
                <Projecteur c={couleurs} />
              </group>
            )}
            <Oeuvre
              placement={p}
              couleurSalle={efface ? gris : couleurSalle(couleurs, p.oeuvre.salle)}
              couleurPlateau={efface ? gris : couleurs.etoile}
              couleursPlaque={couleursPlaque}
              couleursEnseigne={{
                fond: efface ? gris : couleurSalle(couleurs, p.oeuvre.salle),
                encre: couleurs.nuit,
              }}
              teinteImage={efface ? gris : BLANC}
              efface={efface}
              attenue={salleChoisie !== null && p.oeuvre.salle !== salleChoisie}
              arche={p.oeuvre.salle === salleChoisie ? `Salle ${SALLES[p.oeuvre.salle].nom}` : null}
              reduit={reduit}
              onChoisir={choisir}
            />
          </Fragment>
        );
      })}
    </group>
  );
}
