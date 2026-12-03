import { Billboard, useCursor } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { createElement, Suspense, useEffect, useRef, useState } from "react";
import { Mesh, type CanvasTexture, type Color, type Group, type Material } from "three";
import { quandInactif } from "@/lib/inactif";
import { formePour } from "../formes";
import { creerEnseigne, RATIO_ENSEIGNE } from "../lib/enseigne";
import { ArchePavillon } from "./ArchePavillon";
import { ECHELLE_STAND, type Placement } from "../lib/layout";
import { creerPlaque, RATIO_PLAQUE } from "../lib/plaque";
import { LimiteErreur, Vitrine } from "./Vitrine";

type Props = {
  placement: Placement;
  couleurSalle: Color;
  couleurPlateau: Color;
  /** Plaque : fond, texte et liseré (couleurs des tokens) */
  couleursPlaque: { fond: Color; texte: Color; accent: Color };
  /** Sprint 10 : enseigne au-dessus du stand (couleur de la salle, ou gris si effacé) */
  couleursEnseigne: { fond: Color; encre: Color };
  /** Teinte de l'image : blanc (réelle) ou gris (souvenir effacé) */
  teinteImage: Color;
  /** US-3.2 : souvenir du futur non sauvé → semi-transparent */
  efface?: boolean;
  /** J2 (Sprint 10) : un autre pavillon est choisi → stand atténué */
  attenue?: boolean;
  /** J2 : stand du pavillon choisi → arche « Pavillon … » (texte), sinon null */
  arche?: string | null;
  /** Mouvement réduit : les formes ne tournent pas */
  reduit: boolean;
  onChoisir: (id: string) => void;
};

const HAUTEUR_SOCLE = 1.1;
const EPAISSEUR_PLATEAU = 0.08;
const OPACITE_EFFACEE = 0.5;
const OPACITE_ATTENUEE = 0.3;
/** U3 : rotation lente des formes (radians par seconde) */
const VITESSE_ROTATION = 0.35;
const LARGEUR_PLAQUE = 0.86;
/** Sprint 10 : enseigne (année + icône de salle) au-dessus de la vitrine, face à la caméra */
const LARGEUR_ENSEIGNE = 1.6;
/** Sprint 10 : dalle ronde au sol, à la couleur de la salle (zone de pavillon) */
const RAYON_DALLE = 1.25;
/** Bas de l'enseigne (3,35 − 0,47) au-dessus du haut de la vitrine survolée (≈ 2,84) : rien ne la cache */
const HAUTEUR_ENSEIGNE = 3.35;

/**
 * Une œuvre : socle à la couleur de sa salle, plateau sable clair, plaque (année + titre),
 * et par-dessus soit la vitrine avec l'image (I2), soit la forme 3D qui tourne lentement (U3).
 */
export function Oeuvre({
  placement,
  couleurSalle,
  couleurPlateau,
  couleursPlaque,
  couleursEnseigne,
  teinteImage,
  efface = false,
  attenue = false,
  arche = null,
  reduit,
  onChoisir,
}: Props) {
  const { oeuvre, position, cote } = placement;
  const [survol, setSurvol] = useState(false);
  const groupe = useRef<Group>(null);
  const forme = useRef<Group>(null);
  useCursor(survol);

  // Perf : plaque et enseigne (textures canvas) dessinées quand le navigateur est libre, une par une
  // (pas 24 canvas d'un coup au montage) ; chacune apparaît dès qu'elle est prête.
  const { fond, texte, accent } = couleursPlaque;
  const [plaque, setPlaque] = useState<CanvasTexture | null>(null);
  useEffect(() => {
    let creee: CanvasTexture | null = null;
    const annuler = quandInactif(() => {
      creee = creerPlaque(oeuvre.annee, oeuvre.titre, fond, texte, accent);
      setPlaque(creee);
    });
    return () => {
      annuler();
      creee?.dispose();
    };
  }, [oeuvre.annee, oeuvre.titre, fond, texte, accent]);

  const { fond: fondEnseigne, encre: encreEnseigne } = couleursEnseigne;
  const [enseigne, setEnseigne] = useState<ReturnType<typeof creerEnseigne> | null>(null);
  useEffect(() => {
    let creee: ReturnType<typeof creerEnseigne> | null = null;
    const annuler = quandInactif(() => {
      creee = creerEnseigne(oeuvre.annee, oeuvre.salle, fondEnseigne, encreEnseigne);
      setEnseigne(creee);
    });
    return () => {
      annuler();
      creee?.liberer();
    };
  }, [oeuvre.annee, oeuvre.salle, fondEnseigne, encreEnseigne]);

  // Les formes ne connaissent que leur couleur : la transparence est appliquée à toutes leurs matières.
  useEffect(() => {
    groupe.current?.traverse((objet) => {
      // Dalle et enseigne (userData.fixe) gardent leur propre transparence
      if (!(objet instanceof Mesh) || objet.userData.fixe) return;
      const materiau = objet.material as Material;
      const transparent = efface || attenue;
      materiau.transparent = transparent;
      materiau.opacity = attenue ? OPACITE_ATTENUEE : efface ? OPACITE_EFFACEE : 1;
      materiau.depthWrite = !transparent;
      materiau.needsUpdate = true;
    });
  }, [efface, attenue, plaque]);

  // U3 : rotation lente (aucune si mouvement réduit). Mutation directe : aucun re-rendu React.
  useFrame((_, delta) => {
    if (!reduit && forme.current) forme.current.rotation.y += delta * VITESSE_ROTATION;
  });

  const choisir = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    // W3 : un glisser pour regarder autour (> 6 px) n'est pas un clic
    if (e.delta > 6) return;
    onChoisir(oeuvre.id);
  };

  const formeSeule = (
    <group ref={forme}>{createElement(formePour(oeuvre.forme), { couleur: couleurSalle })}</group>
  );

  return (
    <group
      ref={groupe}
      position={position}
      rotation-y={-cote * 0.35}
      scale={ECHELLE_STAND}
      onClick={choisir}
      onPointerOver={(e) => {
        e.stopPropagation();
        setSurvol(true);
      }}
      onPointerOut={() => setSurvol(false)}
    >
      <mesh position-y={HAUTEUR_SOCLE / 2}>
        <boxGeometry args={[0.9, HAUTEUR_SOCLE, 0.9]} />
        <meshLambertMaterial color={couleurSalle} flatShading />
      </mesh>
      {/* U3 : plaque sur la face du socle tournée vers le chemin */}
      {plaque ? (
        <mesh position={[0, HAUTEUR_SOCLE * 0.55, 0.451]}>
          <planeGeometry args={[LARGEUR_PLAQUE, LARGEUR_PLAQUE / RATIO_PLAQUE]} />
          <meshBasicMaterial map={plaque} toneMapped={false} />
        </mesh>
      ) : null}
      {/* Sprint 10 : dalle de pavillon, posée au sol sous le stand */}
      <mesh position-y={0.02} rotation-x={-Math.PI / 2} userData={{ fixe: true }}>
        <circleGeometry args={[RAYON_DALLE, 40]} />
        <meshBasicMaterial
          color={couleurSalle}
          transparent
          opacity={attenue ? 0.2 : 0.55}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {/* Sprint 10 : enseigne lisible de loin, toujours tournée vers la caméra */}
      {enseigne ? (
        <Billboard position-y={HAUTEUR_ENSEIGNE}>
          <mesh userData={{ fixe: true }}>
            <planeGeometry args={[LARGEUR_ENSEIGNE, LARGEUR_ENSEIGNE / RATIO_ENSEIGNE]} />
            <meshBasicMaterial
              map={enseigne.texture}
              transparent
              opacity={attenue ? 0.4 : 1}
              toneMapped={false}
            />
          </mesh>
        </Billboard>
      ) : null}
      {arche ? <ArchePavillon texte={arche} couleur={couleurSalle} encre={couleursEnseigne.encre} /> : null}
      <mesh position-y={HAUTEUR_SOCLE + EPAISSEUR_PLATEAU / 2}>
        <boxGeometry args={[1.06, EPAISSEUR_PLATEAU, 1.06]} />
        <meshLambertMaterial color={couleurPlateau} flatShading />
      </mesh>
      <group position-y={HAUTEUR_SOCLE + EPAISSEUR_PLATEAU} scale={survol ? 1.08 : 1}>
        {oeuvre.image ? (
          // I2 : chaque vitrine charge son image seule (la scène n'attend pas) ; en cas d'échec, la forme 3D
          <LimiteErreur secours={formeSeule}>
            <Suspense fallback={formeSeule}>
              <Vitrine src={oeuvre.image} teinte={teinteImage} cadre={couleurSalle} efface={efface} />
            </Suspense>
          </LimiteErreur>
        ) : (
          formeSeule
        )}
      </group>
    </group>
  );
}
