"use client";

import { m, type Variants } from "motion/react";
import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { Animation, BoutonSon, PortraitGuide } from "@/components/ui";
import { AvecMouvement } from "@/components/ui/Mouvement";
import { ROUTES } from "@/lib/constantes";
import { declencherEclat } from "@/lib/eclats";
import { EntreeBillet } from "./EntreeBillet";

const TITRE = "Khaïma 2046";

/** Premier affichage du site (module) : pas de cascade, contenu visible dès le HTML */
let premierAffichage = true;
const estPremierAffichage = () => premierAffichage;
const marquerAffiche = () => {
  premierAffichage = false;
};

/** A3 : cascade (chaque bloc apparaît après le précédent). Mouvement réduit : opacité seule. */
const cascade: Variants = {
  cache: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};
const bloc: Variants = {
  cache: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
};
const lettres: Variants = {
  cache: {},
  visible: { transition: { staggerChildren: 0.05 } },
};
const lettre: Variants = {
  cache: { opacity: 0, y: "0.4em" },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" } },
};

function Bloc({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <m.div variants={bloc} className={className}>
      {children}
    </m.div>
  );
}

/**
 * A4 (Sprint 7) : grand éclat à CHAQUE ouverture de l'accueil (plus de limite par session).
 * En développement, React (StrictMode) lance l'effet deux fois de suite : on ignore un second
 * appel arrivé moins de 500 ms après le premier → un seul éclat par ouverture.
 * Mouvement réduit : rien (géré dans lib/eclats.ts).
 */
let dernierEclat = 0;
function eclatDeBienvenue() {
  const maintenant = performance.now();
  if (maintenant - dernierEclat < 500) return;
  dernierEclat = maintenant;
  void declencherEclat("grand");
}

/**
 * A3 (Sprint 6) : contenu de la vitre d'accueil, avec entrée en cascade (motion).
 * Le titre apparaît lettre par lettre : le vrai texte est lu par les lecteurs d'écran (sr-only),
 * les lettres animées sont aria-hidden.
 * Perf (LCP, Speed Index) : au PREMIER chargement du site, aucune cascade : le HTML pré-rendu
 * montre tout de suite le titre et le texte (aucune opacité 0 en attendant JavaScript). La cascade
 * (et le titre lettre par lettre) ne jouent qu'en revenant sur l'Accueil depuis une autre page.
 */
export function EntreeAccueil() {
  useEffect(eclatDeBienvenue, []);
  // Lu au rendu : identique au serveur (toujours vrai) et à l'hydratation
  const sansCascade = estPremierAffichage();
  useEffect(marquerAffiche, []);

  return (
    <AvecMouvement>
      <m.div
        initial={sansCascade ? false : "cache"}
        animate="visible"
        variants={cascade}
        className="court:gap-3 flex w-full flex-col items-center gap-5 text-center"
      >
        <Bloc>
          <p className="font-chiffre text-encre-douce text-xs tracking-[0.08em] sm:text-[13px]">
            LA NUIT DE L&apos;INFO 2026 · NOUAKCHOTT
          </p>
        </Bloc>

        {/* U1 : Khaïma 2046, le musée du futur. W7 : animation « bienvenue », logo fixe en secours. */}
        <Bloc className="flex flex-col items-center gap-2">
          <Animation
            nom="bienvenue"
            className="court:hidden block size-14 sm:size-16"
            secours={
              // eslint-disable-next-line @next/next/no-img-element -- SVG statique, export sans optimisation d'images
              <img src="/logo-khaima.svg" alt="" width={64} height={64} className="block size-full" />
            }
          />
          <h1
            id="titre-accueil"
            className="font-titre court:text-6xl text-5xl leading-none font-semibold sm:text-[80px]"
          >
            <span className="sr-only">{TITRE}</span>
            <m.span aria-hidden="true" variants={lettres} className="inline-block whitespace-nowrap">
              {TITRE.split("").map((c, i) => (
                <m.span key={i} variants={lettre} className="inline-block">
                  {c === " " ? " " : c}
                </m.span>
              ))}
            </m.span>
            <span className="font-texte text-encre-moyenne court:mt-1 court:text-xl mt-2 block text-lg font-medium sm:text-2xl">
              le musée du futur
            </span>
          </h1>
        </Bloc>

        <Bloc>
          <p className="text-encre-moyenne text-base leading-relaxed sm:text-[19px]">
            Quarante ans de réussites humaines, de 2006 à 2046.
          </p>
        </Bloc>

        <Bloc>
          <figure className="rounded-bouton bg-or/20 court:p-3 m-0 flex items-start gap-3 p-4 text-left">
            {/* A1 (Sprint 7) : portrait réel de Mariem, narratrice (décoratif : son nom est dans la légende) */}
            <PortraitGuide guide="mariem" className="court:size-11 size-14" />
            <div>
              <blockquote className="m-0 text-[15px] leading-normal sm:text-base">
                « J&apos;ai vu l&apos;avenir. Il est beau, mais mes souvenirs s&apos;effacent. Aidez-moi à les
                sauver. »
              </blockquote>
              <figcaption className="text-encre-douce mt-1 text-sm">— Mariem, venue de 2046</figcaption>
            </div>
          </figure>
        </Bloc>

        {/* Sprint 11 : billet d'entrée (guichet à la première visite, « Bon retour » ensuite) */}
        <Bloc className="w-full">
          <EntreeBillet />
        </Bloc>

        <Bloc className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <Link
            href={ROUTES.simple}
            className="inline-flex min-h-11 items-center text-[15px] underline underline-offset-4"
          >
            Mode simple : texte, gros caractères et lecture audio
          </Link>
          {/* A4 : son d'ambiance (actif par défaut, démarre au premier geste) */}
          <BoutonSon />
        </Bloc>

        <Bloc className="court:hidden">
          <p className="text-encre-douce text-[13px]">
            Environ 5 minutes · Son d&apos;ambiance au premier clic
          </p>
        </Bloc>
      </m.div>
    </AvecMouvement>
  );
}
