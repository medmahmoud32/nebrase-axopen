import { Bouton, BoutonEcouter, IconeFleche, PortraitGuide, Vitre } from "@/components/ui";
import { texteEtape } from "@/lib/guides";
import type { EtapeGuide, Guide } from "@/lib/types";
import { ID_VITRE_MARIEM } from "../lib/focus";

type Props = {
  /** C4 (Sprint 6) : le guide qui mène la visite (portrait, nom, ton, voix) */
  guide: Guide;
  etape: EtapeGuide;
  index: number;
  total: number;
  onPrecedent: () => void;
  onSuivant: () => void;
  onQuitter: () => void;
};

/**
 * US-3.5 puis R2 (Sprint 7) : la visite devient une BULLE DE JEU compacte.
 * - Desktop : en haut à gauche, sous le logo (à la place du cartel, masqué pendant la visite),
 *   jamais sur le compteur d'année (à droite) ni sur la barre (hauteur limitée, défilement interne).
 * - Mobile : en bas, au-dessus de la barre (qui reste visible : logo, année, bulle, barre = 4 vitres).
 * Le stand visé est au centre de l'écran, sous l'horizon : la bulle ne le cache pas.
 * « Changer de guide » et « Mode simple » sont dans le Menu (et le mode simple dans la barre).
 * Texte ≥ 16 px, boutons ≥ 44 px. Nom de fichier conservé pour ne rien casser.
 */
export function VitreMariem({ guide, etape, index, total, onPrecedent, onSuivant, onQuitter }: Props) {
  const derniere = index === total - 1;
  const texte = texteEtape(guide, etape);

  return (
    <Vitre
      as="section"
      id={ID_VITRE_MARIEM}
      tabIndex={-1}
      aria-labelledby="titre-mariem"
      aria-describedby="texte-mariem"
      className="pointer-events-auto flex w-full flex-col gap-3 p-4 sm:absolute sm:top-36 sm:left-8 sm:max-h-[calc(100svh-24rem)] sm:w-80 sm:overflow-y-auto lg:w-96"
    >
      <div className="flex items-center gap-3">
        {/* Portrait du guide (décoratif, son nom est écrit juste à côté) */}
        <PortraitGuide guide={guide.id} className="size-11" />
        <div className="flex min-w-0 flex-col">
          <h2 id="titre-mariem" className="text-base leading-tight font-bold">
            {guide.nom}
          </h2>
          <p className="font-chiffre text-encre-douce text-[13px]">
            Étape {index + 1} sur {total}
          </p>
        </div>
        {/* R3 : terminer à tout moment ; on reste à l'année actuelle */}
        <Bouton variante="secondaire" className="ml-auto px-3" onClick={onQuitter}>
          Terminer
        </Bouton>
      </div>

      <p id="texte-mariem" aria-live="polite" className="text-base leading-snug">
        « {texte} »
      </p>
      {/* U5 : la flèche et la bulle « Cliquez ici pour lire » sont dans la scène ; ici l'équivalent clavier */}
      {etape.oeuvreId ? (
        <p className="text-encre-douce text-sm">Stand indiqué par la flèche : clic ou Entrée pour lire.</p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {/* US-3.6 : la key coupe la lecture au changement d'étape (ou de guide). C3 : voix enregistrée du guide. */}
        <BoutonEcouter
          key={`${guide.id}-${etape.id}`}
          cle={`guide-${etape.id}`}
          texte={texte}
          nom={guide.nom}
        />
        <Bouton variante="secondaire" className="px-4" disabled={index === 0} onClick={onPrecedent}>
          Précédent
        </Bouton>
        <Bouton className="px-4" onClick={onSuivant}>
          {derniere ? "Fin de la visite" : "Suivant"}
          {derniere ? null : <IconeFleche direction="droite" />}
        </Bouton>
      </div>
    </Vitre>
  );
}
