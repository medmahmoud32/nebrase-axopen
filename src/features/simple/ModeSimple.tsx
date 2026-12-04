"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { EnteteAube } from "@/components/decor/EnteteAube";
import { BarreLecture, IconeSalle } from "@/components/ui";
import LECTURE from "@/data/lecture-simple.json";
import { useLecture } from "@/lib/audio/useLecture";
import { ROUTES } from "@/lib/constantes";
import { FUTUR, OEUVRES, PASSE, SALLES, texteAudio } from "@/lib/oeuvres";
import type { Salle } from "@/lib/types";
import { useMusee } from "@/store";
import { BarreReglages } from "./components/BarreReglages";
import { Frise } from "./components/Frise";
import { idCarte, LigneOeuvre } from "./components/LigneOeuvre";
import { useApparition, useIndicateur } from "./lib/effets";
// CSS global de la feature (classes simple-*) : PAS de CSS module ni de motion sur /simple
import "./simple.css";

type Filtre = Salle | "toutes";
const FILTRES: { valeur: Filtre; nom: string }[] = [
  { valeur: "toutes", nom: "Toutes" },
  ...(Object.keys(SALLES) as Salle[]).map((s) => ({ valeur: s, nom: SALLES[s].nom })),
];

const classeChoix =
  "simple-bouton rounded-bouton border-encre aria-pressed:bg-encre aria-pressed:text-papier min-h-11 border-[1.5px] bg-white px-4 font-medium";
/** Filtres : fond transparent, l'indicateur qui glisse dessous fait le fond du bouton actif */
const classeFiltre =
  "simple-bouton simple-filtre rounded-bouton border-encre aria-pressed:text-papier relative min-h-11 border-[1.5px] px-4 font-medium";

/**
 * Écran 7 du design — US-1.6. Aucune 3D, aucune bibliothèque d'animation : léger et 100 % accessible.
 * Sprint 9 : en-tête aube, frise, cartes animées et filtres à indicateur, en CSS seulement (simple.css).
 * W5 (finalisation) : cartes avec image, filtre par salle ; sur mobile une œuvre par écran
 * (précédente / suivante), ou toute la liste d'un coup (lecteurs d'écran, recherche dans la page).
 */
export function ModeSimple() {
  const taille = useMusee((s) => s.taille);
  const { disponible, enCours, lire } = useLecture();
  const [filtre, setFiltre] = useState<Filtre>("toutes");
  const [index, setIndex] = useState(0);
  const [toutVoir, setToutVoir] = useState(false);
  const listeRef = useRef<HTMLUListElement>(null);
  const filtresRef = useRef<HTMLDivElement>(null);

  // Applique la taille de texte choisie à toute la page
  useEffect(() => {
    document.documentElement.dataset.taille = taille;
    return () => {
      delete document.documentElement.dataset.taille;
    };
  }, [taille]);

  // « Tout lire » : une liste lue à la suite, chaque texte avec sa voix enregistrée (scripts/generer-voix.mjs)
  const toutLire = () =>
    lire("tout", [
      LECTURE.intro,
      LECTURE.passe,
      ...PASSE.map(texteAudio),
      LECTURE.futur,
      ...FUTUR.map(texteAudio),
    ]);

  const liste = filtre === "toutes" ? OEUVRES : OEUVRES.filter((o) => o.salle === filtre);
  const courant = Math.min(index, liste.length - 1);

  useApparition(listeRef, `${filtre}:${toutVoir}:${courant}`);
  useIndicateur(filtresRef, filtre);

  const choisirFiltre = (f: Filtre) => {
    setFiltre(f);
    setIndex(0);
  };

  // Mobile : change d'œuvre et place le focus sur la nouvelle carte (lue par les lecteurs d'écran)
  const aller = (sens: 1 | -1) => {
    const suivant = courant + sens;
    const cible = liste[suivant];
    if (!cible) return;
    setIndex(suivant);
    requestAnimationFrame(() => document.getElementById(idCarte(cible.id))?.focus());
  };

  return (
    <div className="page-claire bg-papier text-encre min-h-svh">
      <BarreLecture />
      <EnteteAube>
        <header className="mx-auto flex max-w-[1040px] flex-col gap-2 px-4 pt-8 pb-16 sm:px-8 sm:pt-12 sm:pb-24">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href={ROUTES.accueil}
              className="font-titre inline-flex min-h-11 flex-wrap items-baseline gap-x-2 text-2xl font-semibold no-underline sm:text-[28px]"
            >
              <span className="whitespace-nowrap">Khaïma 2046</span>
              <span className="font-texte text-lg font-normal">· mode simple</span>
            </Link>
            <Link
              href={ROUTES.musee}
              className="inline-flex min-h-11 items-center text-base font-medium underline underline-offset-4"
            >
              Revenir à l&apos;expérience 3D
            </Link>
          </div>
          <p className="text-encre-moyenne max-w-[52ch] text-lg">
            Toutes les œuvres en texte, en gros caractères et à écouter.
          </p>
        </header>
      </EnteteAube>

      <div className="mx-auto flex max-w-[1040px] flex-col gap-7 px-4 pb-20 sm:px-8 sm:pb-20">
        <BarreReglages lectureDisponible={disponible} enLecture={enCours === "tout"} toutLire={toutLire} />

        <main id="contenu" className="flex flex-col gap-7">
          <h1 className="font-titre text-3xl font-semibold sm:text-4xl">Khaïma 2046, le musée du futur</h1>
          <p className="text-xl leading-relaxed">
            Khaïma, c&apos;est la tente du désert. Ce musée raconte les réussites de l&apos;humanité entre
            2006 et 2046. Le passé est réel et sourcé. Le futur est imaginé : ce sont les « souvenirs » de
            Mariem, venue de 2046.
          </p>

          <section aria-labelledby="titre-oeuvres" className="flex flex-col gap-5">
            <h2 id="titre-oeuvres" className="font-titre text-[28px] font-semibold sm:text-[30px]">
              Les œuvres, de 2006 à 2046
            </h2>

            <div role="group" aria-labelledby="titre-filtre" className="flex flex-col gap-2">
              <p id="titre-filtre" className="font-medium">
                Filtrer par salle
              </p>
              <div ref={filtresRef} className="simple-filtres relative flex flex-wrap gap-2">
                <span aria-hidden="true" className="simple-indicateur" />
                {FILTRES.map((f) => (
                  <button
                    key={f.valeur}
                    type="button"
                    aria-pressed={filtre === f.valeur}
                    onClick={() => choisirFiltre(f.valeur)}
                    className={classeFiltre}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {f.valeur === "toutes" ? null : <IconeSalle salle={f.valeur} taille={18} />}
                      {f.nom}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Annonce seulement après un choix du visiteur (filtre) */}
            <p aria-live="polite" className="text-encre-douce">
              {liste.length} œuvre{liste.length > 1 ? "s" : ""}
              {filtre === "toutes" ? "" : ` dans la salle ${SALLES[filtre].nom}`}
            </p>

            {/* Mobile : une œuvre à la fois, ou toute la liste */}
            <div className="flex flex-wrap items-center gap-2 sm:hidden">
              {toutVoir ? null : (
                <>
                  <button
                    type="button"
                    onClick={() => aller(-1)}
                    disabled={courant <= 0}
                    className={`${classeChoix} disabled:opacity-40`}
                  >
                    Précédente
                  </button>
                  <p className="font-chiffre px-2 font-bold">
                    {courant + 1} sur {liste.length}
                  </p>
                  <button
                    type="button"
                    onClick={() => aller(1)}
                    disabled={courant >= liste.length - 1}
                    className={`${classeChoix} disabled:opacity-40`}
                  >
                    Suivante
                  </button>
                </>
              )}
              <button
                type="button"
                aria-pressed={toutVoir}
                onClick={() => setToutVoir(!toutVoir)}
                className="inline-flex min-h-11 items-center px-2 underline underline-offset-4"
              >
                Voir toute la liste
              </button>
            </div>

            <Frise oeuvres={liste} />

            <ul
              ref={listeRef}
              className="simple-liste m-0 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-1"
            >
              {liste.map((o, i) => (
                <LigneOeuvre
                  key={o.id}
                  oeuvre={o}
                  lectureDisponible={disponible}
                  enLecture={enCours === o.id}
                  lire={lire}
                  masqueeSurMobile={!toutVoir && i !== courant}
                />
              ))}
            </ul>
          </section>
          {/* Crédit demandé par ElevenLabs (forfait gratuit) pour les voix enregistrées */}
          <p className="text-encre-douce mt-10 text-sm">
            Voix des guides et des œuvres : ElevenLabs. Phrases personnalisées : voix de votre navigateur.
          </p>
        </main>
      </div>
    </div>
  );
}
