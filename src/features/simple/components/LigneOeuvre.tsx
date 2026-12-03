import Link from "next/link";
import { IconeSalle, IconeSon, ImageOeuvre } from "@/components/ui";
import { ROUTES } from "@/lib/constantes";
import { creditImage, SALLES, texteAudio } from "@/lib/oeuvres";
import type { Oeuvre } from "@/lib/types";

type Props = {
  oeuvre: Oeuvre;
  lectureDisponible: boolean;
  enLecture: boolean;
  lire: (cle: string, texte: string) => void;
  /** W5 : masquée sur mobile quand on lit une œuvre à la fois (toujours visible sur desktop) */
  masqueeSurMobile: boolean;
};

export const idCarte = (id: string) => `carte-${id}`;

/**
 * W5 (finalisation) : une œuvre du mode simple, en carte (image, réel / imaginé, histoire, écoute).
 * Sprint 9 : année en grand, pastille colorée, carte qui se soulève au survol ET au focus clavier,
 * image qui zoome doucement (simple.css) ; apparition en cascade (classe simple-apparait).
 */
export function LigneOeuvre({ oeuvre: o, lectureDisponible, enLecture, lire, masqueeSurMobile }: Props) {
  const credit = creditImage(o.imageCredit, o.id);
  return (
    <li className={`simple-apparait ${masqueeSurMobile ? "hidden sm:block" : ""}`}>
      <article
        id={idCarte(o.id)}
        tabIndex={-1}
        aria-labelledby={`titre-${o.id}`}
        className="simple-carte border-ligne rounded-vitre shadow-vitre-sm flex h-full flex-col gap-3 border bg-white p-4 sm:p-5 lg:flex-row lg:gap-6"
      >
        {/* I3 : image chargée à l'approche (lazy), crédit en petit */}
        {o.image ? (
          // Grand écran : image à gauche (240 px), texte à droite : une œuvre tient sur l'écran
          <figure className="m-0 flex flex-col gap-1 lg:w-60 lg:flex-none">
            <ImageOeuvre src={o.image} alt={o.imageAlt} taille={320} className="w-full" />
            {credit ? (
              <figcaption className="text-encre-douce text-[13px]">Image : {credit}</figcaption>
            ) : null}
          </figure>
        ) : null}
        <div className="flex flex-1 flex-col gap-3">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="font-chiffre text-3xl leading-none font-bold sm:text-4xl">{o.annee}</span>
            {/* Contraste : sable-clair sur nuit 15:1, encre sur dune 9:1 */}
            <span
              className={`rounded-full px-3 py-1 text-[13px] font-bold ${o.futur ? "bg-nuit text-sable-clair" : "bg-dune text-encre"}`}
            >
              {o.futur ? "Futur · imaginé" : "Passé · réel"}
            </span>
            <span className="text-encre-douce inline-flex items-center gap-1.5 text-[15px]">
              <IconeSalle salle={o.salle} taille={18} />
              Salle {SALLES[o.salle].nom}
            </span>
          </p>
          <h3 id={`titre-${o.id}`} className="text-lg font-bold sm:text-xl">
            {o.titre}
          </h3>
          <p className="text-[17px] leading-relaxed sm:text-lg">{o.histoire}</p>
          <p className="text-encre-douce text-[15px]">
            {o.qui}
            {o.source && (
              <>
                {" · "}
                <a href={o.source} className="underline underline-offset-2" target="_blank" rel="noreferrer">
                  Source<span className="sr-only"> (nouvel onglet)</span>
                </a>
              </>
            )}
          </p>
          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2">
            {/* U6 : icône + texte « Écouter », jamais l'icône seule */}
            {lectureDisponible && (
              <button
                type="button"
                onClick={() => lire(o.id, texteAudio(o))}
                aria-label={enLecture ? `Arrêter la lecture : ${o.titre}` : `Écouter : ${o.titre}`}
                aria-pressed={enLecture}
                className="rounded-bouton border-encre aria-pressed:bg-encre aria-pressed:text-papier bg-papier flex min-h-12 items-center gap-2 border-[1.5px] px-4 font-medium"
              >
                <IconeSon />
                {enLecture ? "Arrêter" : "Écouter"}
              </button>
            )}
            {/* W6 : page de l'œuvre */}
            <Link
              href={ROUTES.oeuvre(o.id)}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              Page de l&apos;œuvre<span className="sr-only"> : {o.titre}</span>
            </Link>
          </div>
        </div>
      </article>
    </li>
  );
}
