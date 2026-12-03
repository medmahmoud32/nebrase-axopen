"use client";

/**
 * Fenêtre modale accessible (Radix UI) au style « affiche » (toile, cadre nuit, ombre violette : globals.css).
 * Gère pour nous : piège du focus, touche Échap, retour du focus, aria-modal.
 * Utilisée par le cartel ouvert (Sprint 2).
 */
import * as RadixDialog from "@radix-ui/react-dialog";
import type { ReactNode } from "react";
import { IconeFermer } from "./icones";

type Props = {
  ouvert: boolean;
  onChange: (ouvert: boolean) => void;
  titre: string;
  /** Titre visuellement masqué si le contenu affiche déjà un titre */
  titreMasque?: boolean;
  description?: string;
  children: ReactNode;
  className?: string;
  /** A9 (Sprint 7) : « etroite » pour un menu (480 px), « large » par défaut (cartel ouvert) */
  largeur?: "large" | "etroite";
};

export function Dialog({
  ouvert,
  onChange,
  titre,
  titreMasque,
  description,
  children,
  className = "",
  largeur = "large",
}: Props) {
  const classeLargeur =
    largeur === "etroite" ? "sm:w-[min(480px,92vw)] sm:p-8" : "sm:w-[min(1200px,92vw)] sm:p-12";
  return (
    <RadixDialog.Root open={ouvert} onOpenChange={onChange}>
      <RadixDialog.Portal>
        {/* B2 (Sprint 5) : panneau OPAQUE. Sprint 10 (L3) : fond nuit à 70 % + flou, rien de lisible derrière */}
        <RadixDialog.Overlay className="bg-nuit/70 fixed inset-0 z-40 backdrop-blur-sm" />
        <RadixDialog.Content
          className={`affiche fixed inset-x-0 bottom-0 z-50 max-h-[92svh] overflow-y-auto p-6 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 ${classeLargeur} ${className}`}
        >
          <div className="flex items-start justify-between gap-4">
            <RadixDialog.Title className={titreMasque ? "sr-only" : "font-titre text-3xl font-semibold"}>
              {titre}
            </RadixDialog.Title>
            <RadixDialog.Close
              aria-label="Fermer"
              className="rounded-bouton border-encre/35 ml-auto flex size-11 flex-none items-center justify-center border"
            >
              <IconeFermer />
            </RadixDialog.Close>
          </div>
          <RadixDialog.Description className="sr-only">{description ?? titre}</RadixDialog.Description>
          {children}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
