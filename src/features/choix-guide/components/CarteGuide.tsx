"use client";

import { m, useMotionValue, useReducedMotion, useSpring, type Variants } from "motion/react";
import type { PointerEvent } from "react";
import { BoutonEcouter, PortraitGuide } from "@/components/ui";
import type { Guide, IdGuide } from "@/lib/types";

/** Inclinaison maximale (degrés) sur chaque axe */
const INCLINAISON = 10;
const RESSORT = { stiffness: 220, damping: 20 };

export const variantesCarte: Variants = {
  cache: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
};

type Props = {
  guide: Guide;
  actif: boolean;
  onChoisir: (id: IdGuide) => void;
};

/**
 * A3 (Sprint 7) : carte de guide en 3D.
 * - Inclinaison qui suit la souris (ou le doigt posé sur mobile), en perspective, avec un ressort.
 * - Couches en profondeur : fond derrière, texte au milieu, portrait devant.
 * - Carte choisie : se soulève, halo doré.
 * - Mouvement réduit : aucune inclinaison ni soulèvement (préférence lue avec useReducedMotion,
 *   car une valeur posée à la main n'est pas une animation que MotionConfig peut couper).
 * Le choix reste un vrai bouton radio (clavier, lecteurs d'écran) : rien ne change pour eux.
 */
export function CarteGuide({ guide: g, actif, onChoisir }: Props) {
  const reduit = useReducedMotion();
  const inclinaisonX = useMotionValue(0);
  const inclinaisonY = useMotionValue(0);
  const rotateX = useSpring(inclinaisonX, RESSORT);
  const rotateY = useSpring(inclinaisonY, RESSORT);

  const incliner = (e: PointerEvent<HTMLDivElement>) => {
    if (reduit) return;
    // Au toucher : seulement quand le doigt est posé (pas de survol sur mobile)
    if (e.pointerType !== "mouse" && e.buttons === 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    inclinaisonY.set(x * INCLINAISON * 2);
    inclinaisonX.set(-y * INCLINAISON * 2);
  };
  const redresser = () => {
    inclinaisonX.set(0);
    inclinaisonY.set(0);
  };

  return (
    <m.li variants={variantesCarte} className="w-[78%] flex-none snap-center [perspective:900px] sm:w-auto">
      <m.div
        onPointerMove={incliner}
        onPointerLeave={redresser}
        onPointerUp={redresser}
        onPointerCancel={redresser}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        animate={reduit ? undefined : { y: actif ? -10 : 0, scale: actif ? 1.03 : 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className={`rounded-vitre bg-sable-clair has-focus-visible:outline-porte court:gap-2 court:p-3 relative flex h-full flex-col gap-3 border-2 p-4 transition-[box-shadow,border-color] duration-200 has-focus-visible:outline-3 has-focus-visible:outline-offset-3 ${
          actif
            ? "border-or shadow-[0_0_0_2px_var(--color-or),0_0_36px_color-mix(in_srgb,var(--color-or)_45%,transparent)]"
            : "border-ligne shadow-vitre-sm hover:border-or/60 hover:shadow-vitre-md cursor-pointer"
        }`}
      >
        {/* Couche du fond, derrière la carte (décorative) */}
        <span
          aria-hidden="true"
          className="from-lumiere/40 to-dune/30 rounded-vitre pointer-events-none absolute inset-2 bg-linear-to-b"
          style={{ transform: "translateZ(-14px)" }}
        />

        <label
          className="court:grid court:grid-cols-[auto_1fr] court:grid-rows-[auto_auto_1fr_auto] court:items-center court:gap-x-3 court:gap-y-0.5 court:text-left relative flex flex-1 cursor-pointer flex-col items-center gap-2 text-center"
          style={{ transformStyle: "preserve-3d" }}
        >
          <input
            type="radio"
            name="guide"
            value={g.id}
            checked={actif}
            onChange={() => onChoisir(g.id)}
            className="sr-only"
          />
          {/* Portrait devant (il « respire » en CSS, voir PortraitGuide) */}
          <span className="court:row-span-2 block" style={{ transform: "translateZ(36px)" }}>
            <PortraitGuide guide={g.id} className="court:size-16 size-24 sm:size-28" taille={112} />
          </span>
          <span
            className="font-titre court:text-lg court:leading-tight court:self-end text-2xl font-semibold"
            style={{ transform: "translateZ(18px)" }}
          >
            {g.nom}
          </span>
          <span className="text-encre-douce court:self-start court:leading-snug text-sm font-medium">
            {g.role}
          </span>
          <span className="text-encre-moyenne court:col-span-2 court:mt-2 court:text-sm court:leading-snug text-[15px] leading-relaxed">
            {g.presentation}
          </span>
          {/* Indique clairement que la carte se choisit (le vrai bouton radio est masqué, lu par les lecteurs d'écran) */}
          <span
            aria-hidden="true"
            className={`court:col-span-2 court:self-end rounded-bouton mt-auto inline-flex min-h-9 items-center justify-center gap-1.5 self-stretch border px-3 text-sm font-bold transition-colors ${
              actif ? "bg-or border-or text-nuit" : "border-or/60 text-encre"
            }`}
          >
            {actif ? "✓ Choisi" : "Choisir"}
          </span>
        </label>

        {/* Place réservée : « Écouter sa voix » n'apparaît qu'une fois la synthèse vocale détectée */}
        <div className="relative mt-auto flex min-h-12 justify-center">
          <BoutonEcouter
            key={g.id}
            cle={`voix-${g.id}`}
            texte={g.presentation}
            voix={g.voix}
            libelle="Écouter sa voix"
            nom={g.id === "libre" ? ": visite libre" : `: ${g.nom}`}
          />
        </div>
      </m.div>
    </m.li>
  );
}
