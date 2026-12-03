"use client";

import { useEffect, useRef } from "react";
import { trouverOeuvre } from "@/lib/oeuvres";
import { useMusee } from "@/store";
import type { Visiteur } from "./session";
import { sessionActive, useVisite } from "./useVisite";

export type Contexte = "musee" | "simple";

/** Préfixe des cartes du mode simple (idCarte de features/simple) : lu dans le DOM, sans import interne */
const PREFIXE_CARTE = "carte-";

/** Ma position actuelle, telle que les autres la verront */
export function positionActuelle(contexte: Contexte) {
  const { annee, oeuvreOuverte } = useMusee.getState();
  return { page: contexte, annee, oeuvre: contexte === "musee" ? oeuvreOuverte : null } as const;
}

/** Publie ma position : au musée depuis le store (année, cartel) ; en mode simple, la carte lue. */
export function usePublierPosition(contexte: Contexte) {
  const code = useVisite((s) => s.code);
  useEffect(() => {
    if (!code) return;
    sessionActive()?.modifier({ page: contexte });

    if (contexte === "musee") {
      const publier = () => {
        const { annee, oeuvreOuverte } = useMusee.getState();
        sessionActive()?.modifier({ annee, oeuvre: oeuvreOuverte });
      };
      publier();
      return useMusee.subscribe((etat, avant) => {
        if (etat.annee !== avant.annee || etat.oeuvreOuverte !== avant.oeuvreOuverte) publier();
      });
    }

    // Mode simple : la carte la plus visible à l'écran, ou celle qui a le focus
    const visibles = new Map<string, number>();
    const publierCarte = (id: string | null) => {
      const oeuvre = trouverOeuvre(id);
      sessionActive()?.modifier({ oeuvre: oeuvre?.id ?? null, ...(oeuvre ? { annee: oeuvre.annee } : {}) });
    };
    const observateur = new IntersectionObserver(
      (entrees) => {
        for (const e of entrees) visibles.set(e.target.id.slice(PREFIXE_CARTE.length), e.intersectionRatio);
        // Une carte a le focus (clavier, lecteur d'écran) : c'est elle qu'on lit, pas la plus visible
        const active = document.activeElement?.closest(`[id^="${PREFIXE_CARTE}"]`);
        if (active) return publierCarte(active.id.slice(PREFIXE_CARTE.length));
        const [meilleure] = [...visibles.entries()].sort((a, b) => b[1] - a[1]);
        publierCarte(meilleure && meilleure[1] > 0.5 ? meilleure[0] : null);
      },
      { threshold: [0, 0.5, 0.75, 1] },
    );
    const observerCartes = () =>
      document.querySelectorAll(`[id^="${PREFIXE_CARTE}"]`).forEach((c) => observateur.observe(c));
    observerCartes();
    // Les cartes changent avec les filtres : on observe les nouvelles
    const mutations = new MutationObserver(observerCartes);
    mutations.observe(document.body, { childList: true, subtree: true });
    const surFocus = (e: FocusEvent) => {
      const carte = e.target instanceof Element ? e.target.closest(`[id^="${PREFIXE_CARTE}"]`) : null;
      if (carte) publierCarte(carte.id.slice(PREFIXE_CARTE.length));
    };
    document.addEventListener("focusin", surFocus);
    return () => {
      observateur.disconnect();
      mutations.disconnect();
      document.removeEventListener("focusin", surFocus);
    };
  }, [code, contexte]);
}

const mouvementReduit = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Mode « suivre le guide » : les déplacements du guide s'appliquent chez moi. */
export function useSuivreGuide(contexte: Contexte) {
  const suivre = useVisite((s) => s.suivre);
  const visiteurs = useVisite((s) => s.visiteurs);
  const dernier = useRef<{ oeuvre: string | null; annee: number } | null>(null);

  const guide = visiteurs.reduce<Visiteur | null>((g, v) => (v.guide > (g?.guide ?? 0) ? v : g), null);
  const guideAutre = guide && !guide.moi ? guide : null;

  useEffect(() => {
    if (!suivre) dernier.current = null;
    if (!suivre || !guideAutre) return;
    const avant = dernier.current;
    dernier.current = { oeuvre: guideAutre.oeuvre, annee: guideAutre.annee };
    const oeuvre = trouverOeuvre(guideAutre.oeuvre);
    const oeuvreChangee = avant?.oeuvre !== guideAutre.oeuvre;

    if (contexte === "musee") {
      const etat = useMusee.getState();
      if (oeuvre && oeuvreChangee) {
        etat.viser(oeuvre.id);
        etat.ouvrir(oeuvre.id);
      } else if (!oeuvre) {
        if (oeuvreChangee && etat.oeuvreOuverte) etat.ouvrir(null);
        const anneeChangee = !avant || avant.annee !== guideAutre.annee || oeuvreChangee;
        if (anneeChangee && Math.abs(etat.annee - guideAutre.annee) >= 1) etat.viserAnnee(guideAutre.annee);
      }
    } else if (oeuvre && oeuvreChangee) {
      document
        .getElementById(`${PREFIXE_CARTE}${oeuvre.id}`)
        ?.scrollIntoView({ block: "center", behavior: mouvementReduit() ? "auto" : "smooth" });
    }

    if (oeuvre && oeuvreChangee) {
      useVisite.getState().annoncer(`${guideAutre.nom} présente : ${oeuvre.titre} (${oeuvre.annee}).`);
    }
  }, [suivre, guideAutre, contexte]);

  // Plus de guide : on arrête de suivre
  useEffect(() => {
    if (suivre && !guideAutre) useVisite.getState().setSuivre(false);
  }, [suivre, guideAutre]);

  return guideAutre;
}

/** Où est ce visiteur, en mots */
export function decrirePosition(v: Pick<Visiteur, "page" | "annee" | "oeuvre">): string {
  const oeuvre = trouverOeuvre(v.oeuvre);
  const lieu = v.page === "simple" ? "Mode simple" : "Musée 3D";
  return oeuvre ? `${lieu} · ${oeuvre.titre} (${oeuvre.annee})` : `${lieu} · vers ${v.annee}`;
}
