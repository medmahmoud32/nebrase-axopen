"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { useEffect, useRef, type ReactNode } from "react";

/** Touches du jeu et du défilement de la scène, bloquées tant que l'écran est ouvert */
const TOUCHES_JEU = new Set([
  "arrowleft",
  "arrowright",
  "arrowup",
  "arrowdown",
  "w",
  "s",
  "z",
  "pageup",
  "pagedown",
  "home",
  "end",
]);

type Props = {
  ouvert: boolean;
  titre: ReactNode;
  description: string;
  /** Échap : ignoré si absent (écran de départ, victoire : on ne laisse pas une scène vide) */
  onEchap?: () => void;
  children: ReactNode;
};

/**
 * Sprint 10 : écran plein écran du jeu (départ, victoire), sur un voile nuit opaque.
 * Radix Dialog : piège du focus, aria-modal, titre et description lus. Pas de bouton « Fermer » :
 * on en sort par ses propres boutons ; un clic à côté ne ferme rien.
 */
export function EcranPlein({ ouvert, titre, description, onEchap, children }: Props) {
  const contenu = useRef<HTMLDivElement>(null);
  const echap = useRef(onEchap);
  useEffect(() => {
    echap.current = onEchap;
  });

  // Garde clavier en phase de CAPTURE (avant la galerie, le didacticiel, la visite et la scène) :
  // Échap n'ouvre pas le Menu, les touches du jeu ne font rien. Tab reste libre : Radix garde le
  // focus piégé dans l'écran. Entrée / Espace restent libres sur les boutons de l'écran.
  useEffect(() => {
    if (!ouvert) return;
    const garde = (e: KeyboardEvent) => {
      if (e.key === "Tab") return;
      const dedans = e.target instanceof Node && contenu.current?.contains(e.target);
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        echap.current?.();
        return;
      }
      const valider = e.key === "Enter" || e.key === " ";
      const bloquer = TOUCHES_JEU.has(e.key.toLowerCase()) || (!dedans && valider);
      if (bloquer) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    window.addEventListener("keydown", garde, true);
    return () => window.removeEventListener("keydown", garde, true);
  }, [ouvert]);

  return (
    <RadixDialog.Root open={ouvert}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="bg-nuit/90 fixed inset-0 z-40 backdrop-blur-sm" />
        <RadixDialog.Content
          onEscapeKeyDown={(e) => {
            e.preventDefault();
            onEchap?.();
          }}
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
          ref={contenu}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4"
        >
          <div className="bg-sable-clair text-encre rounded-vitre shadow-vitre-lg court:gap-3 court:p-7 my-auto flex w-full max-w-[600px] flex-col gap-5 p-6 sm:p-10">
            <RadixDialog.Title className="font-titre court:text-4xl text-4xl leading-tight font-semibold sm:text-5xl">
              {titre}
            </RadixDialog.Title>
            <RadixDialog.Description className="court:text-lg court:leading-snug text-lg leading-relaxed sm:text-xl">
              {description}
            </RadixDialog.Description>
            {children}
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

/** Icône « lecture » (triangle) en SVG : pas d'emoji dans l'interface */
export function IconeJouer() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      className="block flex-none fill-current"
    >
      <path d="M7 4.5v15l13-7.5z" />
    </svg>
  );
}
