"use client";

import { m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { BoutonSon, LienBouton, PortraitGuide, Vitre } from "@/components/ui";
import { AvecMouvement } from "@/components/ui/Mouvement";
import { DesertVivant } from "@/components/decor/DesertVivant";
import exemples from "@/data/reves-exemples.json";
import textes from "@/data/livre-or.json";
import { guidePourMessages, useGuideChoisi } from "@/lib/guides";
import { ANNEE_FIN, ROUTES } from "@/lib/constantes";
import { FUTUR } from "@/lib/oeuvres";
import { rangPour } from "@/lib/rang";
import { useMusee } from "@/store";
import { LivreOr } from "./components/LivreOr";
import { LumieresDorees } from "./components/LumieresDorees";
import { classesPolices } from "./lib/polices";
import type { NouveauMot } from "@/lib/livreStockage";
import { useSouvenirsSauves } from "./lib/useHydrate";
import { useLivre } from "./lib/useLivre";
// CSS global de la feature (classes livre-*) : PAS de CSS module, voir la règle Turbopack de next.config.ts
import "./livre.css";

/*
 * Hauteur d'écran : ≤ 820 px → mot du guide caché, titre dans la ligne du haut (≥ 1024 px de large), titre plus petit, marges réduites (place au livre) ;
 * < 500 px (téléphone en paysage) → titre masqué visuellement.
 * Classes écrites en toutes lettres (Tailwind ne voit pas les classes construites par interpolation).
 */
const CLASSES_ENTETE =
  "relative z-10 flex shrink-0 flex-wrap items-start justify-between gap-3 p-3 sm:gap-4 sm:p-8 [@media(max-height:820px)]:p-3 [@media(max-height:499.98px)]:p-2";
const CLASSES_BOITE_ANNEE =
  "vitre px-4 py-2 text-right sm:px-6 sm:py-4 [@media(max-height:820px)]:py-2 [@media(max-height:499.98px)]:py-1";
const CLASSES_ANNEE =
  "font-chiffre text-[32px] leading-none font-bold sm:mt-1 sm:text-[64px] [@media(max-height:820px)]:text-[32px] [@media(max-height:499.98px)]:text-[28px]";
const CLASSES_TITRE =
  "relative z-10 mx-auto flex max-w-[60ch] shrink-0 flex-col items-center gap-2 px-4 text-center [@media(min-width:1180px)_and_(max-height:820px)]:pointer-events-none [@media(min-width:1180px)_and_(max-height:820px)]:absolute [@media(min-width:1180px)_and_(max-height:820px)]:inset-x-0 [@media(min-width:1180px)_and_(max-height:820px)]:top-5 [@media(max-height:499.98px)]:sr-only";
const CLASSES_H1 =
  "font-titre text-[28px] leading-tight font-semibold sm:text-[40px] [@media(max-height:820px)]:text-[24px]";
const CLASSES_GUIDE = "flex items-start gap-3 text-left [@media(max-height:820px)]:hidden";

const CLASSES_PAGE = "bg-sable text-encre relative flex min-h-svh flex-col overflow-x-clip";
const CLASSES_KHAIMA =
  "pointer-events-none absolute right-[2%] bottom-[10%] -z-10 h-auto w-[min(30%,340px)] opacity-70";
const CLASSES_FIN =
  "flex w-full max-w-[860px] flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 py-3 text-center sm:text-left [@media(max-height:820px)]:py-2";
const CLASSES_BADGE =
  "border-or text-encre bg-lumiere font-chiffre grid size-12 flex-none place-items-center rounded-full border-2 text-lg font-bold [@media(max-height:820px)]:size-10 [@media(max-height:820px)]:text-base";
const CLASSES_ENVOL =
  "font-plume text-encre pointer-events-none fixed z-30 w-max max-w-[min(80vw,28rem)] text-center text-2xl leading-snug";

type Envol = { texte: string; x: number; y: number; dx: number; dy: number } | null;

/** Le mot file vers sa lumière en rétrécissant ; en mouvement réduit, simple fondu sur place */
function animationEnvol(envol: NonNullable<Envol>, reduit: boolean) {
  if (reduit) return { opacity: [0, 1, 0] };
  return { opacity: [0, 1, 1, 0], x: envol.dx, y: envol.dy, scale: 0.06 };
}

/**
 * Écran 6 du design — US-4.1, devenu « Le livre d'or de 2046 » (Sprint 8).
 * Ambiance « Aube de 2046 » : désert vivant (soleil levant, dunes en parallaxe, sable), khaïma
 * discrète, tapis, et un livre d'or en CSS 3D (aucun WebGL ici).
 * Après la signature : tampon, la page se tourne, le mot s'envole et devient une lumière dorée,
 * puis le score et « Recommencer la visite ». Vitres : logo, année, fin de visite (3 au plus).
 */
export function MurDesReves() {
  const sauves = useSouvenirsSauves();
  // Musée vivant : livre partagé en P2P (sans serveur), repli local automatique
  const livre = useLivre();
  const total = FUTUR.length;
  const nombre = FUTUR.filter((o) => sauves.includes(o.id)).length;
  const guide = useGuideChoisi();
  const oublierTout = useMusee((s) => s.oublierTout);
  const pointsJeu = useMusee((s) => s.score);
  const reduit = useReducedMotion() ?? false;

  const [statut, setStatut] = useState("");
  const [etoileEnAttente, setEtoileEnAttente] = useState(false);
  const [envol, setEnvol] = useState<Envol>(null);
  const [fini, setFini] = useState(false);

  const score = `${nombre}/${total} souvenirs sauvés${nombre > 0 ? " · merci !" : ""}`;

  const surSigne = () => {
    setStatut(textes.statut);
    setEtoileEnAttente(true);
    setFini(false);
  };

  const surEnvol = (texte: string, depuis: DOMRect) => {
    const x = depuis.left + depuis.width / 2;
    const y = depuis.top + depuis.height / 2;
    const cible = document.querySelector("[data-nouvelle-etoile]")?.getBoundingClientRect();
    const dx = cible ? cible.left + cible.width / 2 - x : 0;
    const dy = cible ? cible.top + cible.height / 2 - y : -y;
    setEnvol({ texte, x, y, dx, dy });
  };

  // Partage en ligne : le résultat (ou l'erreur du livre en ligne, en français) va dans le role="status"
  const partager = (mot: NouveauMot, date: string | undefined) => {
    void livre.partager(mot, date).then((resultat) => {
      if (resultat.ok) setStatut(`${textes.statut} Il est partagé avec tous les visiteurs.`);
      else setStatut(`${textes.statut} Il reste sur cet appareil : ${resultat.message}`);
    });
  };

  const finEnvol = () => {
    setEnvol(null);
    setEtoileEnAttente(false);
    setFini(true);
  };

  return (
    <AvecMouvement>
      <main id="contenu" className={`${classesPolices} ${CLASSES_PAGE}`}>
        <DesertVivant soleilLevant />
        <LumieresDorees
          nombre={exemples.length + livre.mots.length}
          cacherDerniere={etoileEnAttente}
          derniereEstAuVisiteur={livre.mots.length > 0}
        />

        <header className={CLASSES_ENTETE}>
          <Link
            href={ROUTES.accueil}
            aria-label="Khaïma 2046, le musée du futur : retour à l'accueil"
            className="vitre text-encre font-titre flex min-h-11 items-center px-4 py-2 text-[15px] font-semibold tracking-[0.04em] uppercase no-underline sm:px-6 sm:py-3 sm:text-lg"
          >
            Khaïma 2046
          </Link>
          {/* A4 (Sprint 6) : interrupteur du son toujours accessible */}
          <BoutonSon variante="secondaire" className="ml-auto self-center" />
          <div className={CLASSES_BOITE_ANNEE}>
            <p className="text-encre-douce text-[11px] tracking-[0.1em] uppercase sm:text-xs">Vous êtes en</p>
            <p className={CLASSES_ANNEE}>{ANNEE_FIN}</p>
          </div>
        </header>

        {/* Titre et mot du guide : masqués visuellement sur un téléphone en paysage (place au livre) */}
        <div className={CLASSES_TITRE}>
          <h1 className={CLASSES_H1}>{textes.titrePage}</h1>
          {/* C4 (Sprint 6) : accueil dans le ton du guide choisi (neutre en visite libre) */}
          <div className={CLASSES_GUIDE}>
            {guide && guide !== "libre" ? (
              <PortraitGuide guide={guide} className="size-11 flex-none" />
            ) : null}
            <p className="text-encre text-[15px] leading-relaxed sm:text-base">
              {guide && guide !== "libre" ? (
                <span className="font-bold">{guidePourMessages(guide).nom} : </span>
              ) : null}
              {guidePourMessages(guide).messages.reves}
            </p>
          </div>
        </div>

        {/* Le livre : hauteur de son contenu ; si l'écran est trop bas, la page du site défile */}
        <div className="relative z-10">
          {/* Khaïma : décor discret derrière le livre (30 % de la largeur au plus), taille fixée */}
          <svg aria-hidden="true" viewBox="0 0 360 170" width="340" height="160" className={CLASSES_KHAIMA}>
            <path d="M10 168 L70 52 Q180 -2 290 52 L350 168 Z" className="fill-cuir" />
            <path d="M70 52 Q180 26 290 52" fill="none" strokeWidth="4" className="stroke-or" opacity="0.6" />
            <path d="M180 22 L180 2" strokeWidth="5" className="stroke-cuir-sombre" />
            <path d="M155 168 L165 98 L195 98 L205 168 Z" className="fill-lumiere" opacity="0.75" />
          </svg>
          <LivreOr
            mots={livre.mots}
            total={livre.total}
            onPartager={partager}
            onSigne={surSigne}
            onEnvol={surEnvol}
          />
        </div>

        {/* Pied : toujours entièrement visible, au-dessus du décor */}
        <div className="relative z-20 flex shrink-0 flex-col items-center gap-2 px-4 pb-4 [@media(max-height:820px)]:gap-1 [@media(max-height:820px)]:pb-2">
          <p
            role="status"
            // Écran peu haut : une fois le panneau de fin affiché (il dit déjà merci), la ligne reste lue mais n'occupe plus de place
            className={`text-encre bg-nuit/85 rounded-bouton min-h-6 px-3 py-0.5 text-center text-[15px] font-medium empty:bg-transparent empty:p-0 [@media(max-height:820px)]:min-h-0 ${fini ? "[@media(max-height:820px)]:sr-only" : ""}`}
          >
            {statut}
          </p>
          {/* Musée vivant : nouveau mot d'un autre visiteur (au plus une annonce toutes les 10 s) */}
          <p aria-live="polite" className="sr-only">
            {livre.arrivee?.annoncer
              ? `Nouveau mot dans le livre de 2046${livre.arrivee.prenom ? `, signé ${livre.arrivee.prenom}` : ""}.`
              : ""}
          </p>
          {livre.horsLigne ? (
            <p className="text-encre-douce text-xs">Mode hors ligne : les mots restent sur cet appareil.</p>
          ) : null}
          {fini ? (
            <Vitre as="section" aria-labelledby="titre-fin" className={CLASSES_FIN}>
              {/* Badge : le score de la visite */}
              <span aria-hidden="true" className={CLASSES_BADGE}>
                {nombre}/{total}
              </span>
              <div className="min-w-0 flex-1 basis-56">
                <h2
                  id="titre-fin"
                  className="font-titre text-lg leading-snug font-semibold [@media(max-height:820px)]:text-base"
                >
                  {textes.merci}
                </h2>
                {/* Score et rang sur une même ligne (elle passe à la ligne si la place manque) */}
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <p className="font-chiffre text-encre-douce text-xs tracking-[0.06em] uppercase">{score}</p>
                  {/* Sprint 10 (lot 2) : rang final du mini-jeu, d'après le score */}
                  {pointsJeu > 0 ? (
                    <p className="font-chiffre text-sm font-bold">
                      Rang : {rangPour(pointsJeu)} · {pointsJeu} points
                    </p>
                  ) : null}
                </div>
              </div>
              <LienBouton href={ROUTES.accueil} variante="secondaire" onClick={() => oublierTout()}>
                Recommencer la visite
              </LienBouton>
            </Vitre>
          ) : (
            // Nuit : bandeau de verre sombre, le texte clair reste lisible même sur le chemin de lumière
            <div className="vitre text-encre flex flex-wrap items-center justify-center gap-x-6 gap-y-1 px-4 py-1">
              <p className="font-chiffre text-encre text-xs tracking-[0.06em] uppercase sm:text-[13px]">
                {score}
              </p>
              <Link
                href={ROUTES.accueil}
                onClick={() => oublierTout()}
                className="inline-flex min-h-11 items-center justify-center px-4 text-[15px] underline underline-offset-4"
              >
                Recommencer la visite
              </Link>
            </div>
          )}
        </div>

        {/* Le mot s'envole et devient une lumière dorée (simple fondu en mouvement réduit) */}
        {envol ? (
          <m.p
            aria-hidden="true"
            dir="auto"
            className={CLASSES_ENVOL}
            style={{ left: envol.x, top: envol.y, translate: "-50% -50%" }}
            initial={{ opacity: 0, x: 0, y: 0, scale: 1 }}
            animate={animationEnvol(envol, reduit)}
            transition={{ duration: reduit ? 0.8 : 1.1, ease: "easeInOut" }}
            onAnimationComplete={finEnvol}
          >
            {envol.texte}
          </m.p>
        ) : null}
      </main>
    </AvecMouvement>
  );
}
