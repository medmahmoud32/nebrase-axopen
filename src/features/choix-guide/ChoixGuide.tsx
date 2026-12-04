"use client";

import { m, type Variants } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { DesertVivant } from "@/components/decor/DesertVivant";
import { Bouton, BoutonSon, IconeFleche, Vitre } from "@/components/ui";
import { AvecMouvement } from "@/components/ui/Mouvement";
import { ROUTES } from "@/lib/constantes";
import { MODE_JEU } from "@/lib/mode";
import { GUIDES, useGuideChoisi } from "@/lib/guides";
import type { IdGuide } from "@/lib/types";
import { useMusee } from "@/store";
import { CarteGuide } from "./components/CarteGuide";
import { QuestionAudioguide } from "./components/QuestionAudioguide";

const cascade: Variants = { cache: {}, visible: { transition: { staggerChildren: 0.08 } } };

/**
 * C1 à C5 (Sprint 6) : « Choisissez votre guide », comme à l'entrée d'un vrai musée.
 * - Vrais boutons radio (flèches du clavier natives), cartes cliquables, légende du groupe.
 * - « Écouter sa voix » à côté du choix (pas dans le label), avec la voix du guide.
 * - Mobile : carrousel horizontal aimanté + flèches ; desktop : 4 cartes côte à côte.
 * - Un seul bouton principal : « Entrer dans la Khaïma ».
 * Vitres : logo + panneau principal (les cartes ne sont pas des vitres).
 */
export function ChoixGuide() {
  const router = useRouter();
  const memorise = useGuideChoisi();
  // Présélection : le guide déjà choisi (null tant que rien n'est choisi)
  const [choix, setChoix] = useState<IdGuide | null>(null);
  const selection = choix ?? memorise;
  const carrousel = useRef<HTMLUListElement>(null);

  const defiler = (sens: 1 | -1) => {
    const el = carrousel.current;
    if (el) el.scrollBy({ left: sens * el.clientWidth * 0.8, behavior: "smooth" });
  };

  // Audioguide : demandé dans une fenêtre après « Entrer », une seule fois (réponse sauvegardée)
  const [question, setQuestion] = useState(false);
  const entrer = () => {
    if (!selection) return;
    if (useMusee.getState().audioguide === null) return setQuestion(true);
    partir();
  };

  const partir = () => {
    if (!selection) return;
    setQuestion(false);
    const etat = useMusee.getState();
    etat.choisirGuide(selection);
    // A9 (Sprint 7) : venu du menu « Changer de guide » → retour au musée à la même année
    // (sans relancer la visite, qui repartirait de 2006 ; elle reste disponible dans le menu).
    const retour = etat.anneeRetour !== null;
    // Sprint 10 (mode jeu) : on va au musée, où l'écran de départ de la mission attend ;
    // la visite guidée reste disponible dans le Menu.
    router.push(MODE_JEU || retour || selection === "libre" ? ROUTES.musee : ROUTES.visiteGuidee);
  };

  return (
    <main id="contenu" className="court:py-3 relative min-h-svh overflow-hidden p-3 sm:p-8">
      {/* A2 (Sprint 7) : même décor vivant que l'accueil (parallax, nuages, sable, rayons) */}
      <DesertVivant />

      <header className="relative flex flex-wrap items-center justify-between gap-3">
        <Link
          href={ROUTES.accueil}
          aria-label="Khaïma 2046, le musée du futur : retour à l'accueil"
          className="vitre font-titre flex min-h-11 items-center gap-2 px-4 py-2 text-[15px] font-semibold tracking-[0.04em] uppercase no-underline sm:text-lg"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- SVG statique, export sans optimisation d'images */}
          <img src="/logo-khaima.svg" alt="" width={32} height={32} className="block size-8" />
          Khaïma 2046
        </Link>
        <BoutonSon />
      </header>

      <AvecMouvement>
        <Vitre
          as="section"
          aria-labelledby="titre-choix"
          className="court:mt-2 court:gap-2 court:px-5 court:py-3 relative mx-auto mt-4 flex max-w-[1100px] flex-col gap-5 p-4 sm:mt-8 sm:p-8"
        >
          <div className="flex flex-col gap-1 text-center">
            <h1 id="titre-choix" className="font-titre court:text-2xl text-3xl font-semibold sm:text-5xl">
              Choisissez votre guide
            </h1>
            <p className="text-encre-moyenne court:text-base sm:text-lg">
              Comme à l&apos;entrée d&apos;un vrai musée : qui vous accompagne dans la Khaïma ?
            </p>
          </div>

          <fieldset className="m-0 min-w-0 border-0 p-0">
            <legend className="sr-only">Votre guide</legend>

            {/* C5 : flèches du carrousel (mobile seulement ; le doigt fait aussi défiler) */}
            <div className="mb-2 flex justify-end gap-2 sm:hidden">
              <Bouton
                variante="secondaire"
                className="w-11 px-0"
                aria-label="Guides précédents"
                onClick={() => defiler(-1)}
              >
                <IconeFleche direction="gauche" />
              </Bouton>
              <Bouton
                variante="secondaire"
                className="w-11 px-0"
                aria-label="Guides suivants"
                onClick={() => defiler(1)}
              >
                <IconeFleche direction="droite" />
              </Bouton>
            </div>

            <m.ul
              ref={carrousel}
              initial="cache"
              animate="visible"
              variants={cascade}
              className="court:pb-1 m-0 -mx-1 flex snap-x snap-mandatory list-none gap-3 overflow-x-auto p-1 pb-3 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4"
            >
              {/* A3 (Sprint 7) : cartes en 3D (inclinaison, couches, halo) ; même radiogroup accessible */}
              {GUIDES.map((g) => (
                <CarteGuide key={g.id} guide={g} actif={selection === g.id} onChoisir={setChoix} />
              ))}
            </m.ul>
          </fieldset>

          <div className="court:flex-row court:flex-wrap court:justify-center court:gap-x-6 flex flex-col items-center gap-2">
            <Bouton taille="lg" onClick={entrer} disabled={!selection} className="w-full sm:w-auto">
              Entrer dans la Khaïma
            </Bouton>
            <p aria-live="polite" className="text-encre-douce text-sm">
              {selection
                ? `Votre choix : ${GUIDES.find((g) => g.id === selection)?.nom}.`
                : "Choisissez un guide (ou la visite libre) pour entrer."}
            </p>
            <Link
              href={ROUTES.simple}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              Mode simple : texte, gros caractères et lecture audio
            </Link>
          </div>
        </Vitre>
      </AvecMouvement>
      <QuestionAudioguide ouvert={question} onFermer={() => setQuestion(false)} onRepondu={partir} />
    </main>
  );
}
