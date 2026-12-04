"use client";

/**
 * Store global (Zustand), composé de slices.
 * Chaque slice a UN responsable → presque aucun conflit Git.
 * Ajouter une slice : créer store/sliceX.ts puis l'ajouter ci-dessous.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { creerSliceGuide, type SliceGuide } from "./sliceGuide";
import { CHAMPS_JEU_SAUVES, creerSliceJeu, type SliceJeu } from "./sliceJeu";
import { creerSlicePreferences, type SlicePreferences } from "./slicePreferences";
import { creerSliceSouvenirs, type SliceSouvenirs } from "./sliceSouvenirs";
import { creerSliceTemps, type SliceTemps } from "./sliceTemps";
import type { Reve } from "@/lib/types";

/**
 * v3 → v4 : les anciens rêves (textes seuls) deviennent { texte, signature } avec le prénom déjà
 * sauvegardé (c'est celui qu'ils affichaient). Aucun rêve perdu ; une liste absente reste absente.
 */
function migrerReves(anciens: unknown, signature: unknown): Reve[] | undefined {
  if (!Array.isArray(anciens)) return undefined;
  const prenom = typeof signature === "string" ? signature : "";
  return anciens.flatMap((r): Reve[] => {
    if (typeof r === "string") return [{ texte: r, signature: prenom }];
    if (r && typeof r === "object" && typeof (r as Reve).texte === "string") {
      return [{ texte: (r as Reve).texte, signature: String((r as Reve).signature ?? "") }];
    }
    return [];
  });
}

/**
 * v5 → v6 : retire les champs du jeu (et l'ancien chronoActif) de la sauvegarde ; l'état initial
 * les complète (mission non commencée, score 0). Rien d'autre n'est touché.
 */
function sansChampsJeu(etat: Partial<EtatMusee>): Partial<EtatMusee> {
  const copie: Record<string, unknown> = { ...etat };
  for (const champ of [...CHAMPS_JEU_SAUVES, "chronoActif"]) delete copie[champ];
  return copie as Partial<EtatMusee>;
}

export type EtatMusee = SliceTemps & SliceSouvenirs & SliceGuide & SlicePreferences & SliceJeu;

export const useMusee = create<EtatMusee>()(
  persist(
    (...a) => ({
      ...creerSliceTemps(...a),
      ...creerSliceSouvenirs(...a),
      ...creerSliceGuide(...a),
      ...creerSlicePreferences(...a),
      ...creerSliceJeu(...a),
    }),
    {
      // Nom de sauvegarde inchangé malgré le nouveau nom du site (Khaïma 2046) :
      // le changer effacerait les souvenirs déjà sauvés par les visiteurs.
      name: "musee-2046",
      // Version 3 (Sprint 6) : le son d'ambiance redevient actif par défaut (il démarre au premier
      // geste, en fondu). Les versions 1 et 2 ne permettent pas de savoir si le visiteur l'avait coupé
      // lui-même : on le réactive pour tous, et on garde tout le reste (souvenirs, rêves, taille…).
      // Version 4 (Sprint 8) : chaque rêve devient { texte, signature }. Seul `reves` change.
      // Version 5 (Sprint 10, mini-jeu) : nouveaux champs du jeu seulement. Rien à transformer : la fusion
      // de persist les complète avec l'état initial ; souvenirs, rêves, guide… sont gardés tels quels.
      // Version 6 (Sprint 10, jeu simplifié) : SEULS les champs du jeu repartent de zéro (ils ne datent
      // que de la version 5, missions de test). Souvenirs, rêves, guide, réglages : gardés tels quels.
      // Version 7 (Sprint 11, billet d'entrée) : nouveaux champs seulement (billet, sansBillet),
      // complétés par l'état initial. Rien d'existant ne change.
      // Version 8 (musée vivant) : les mots du livre gagnent des champs FACULTATIFS (billet, date,
      // guide, mission, rang, id en ligne). Rien à transformer : les anciens mots restent lisibles.
      version: 8,
      migrate: (sauvegarde, version) => {
        let etat = (sauvegarde ?? {}) as Partial<EtatMusee>;
        if (version < 3) etat = { ...etat, son: true };
        if (version < 4) {
          const reves = migrerReves(etat.reves, etat.signature);
          // Pas de liste sauvegardée : on n'écrit rien (undefined écraserait la valeur initiale [])
          if (reves) etat = { ...etat, reves };
        }
        // version < 5 : aucun champ existant ne change (les champs du jeu viennent de l'état initial)
        if (version < 6) etat = sansChampsJeu(etat);
        // version < 7 : rien à transformer (billet et sansBillet viennent de l'état initial)
        // version < 8 : rien à transformer (nouveaux champs facultatifs des mots)
        // Les champs absents (ex. guide) sont complétés par l'état initial (fusion par défaut de persist)
        return etat as EtatMusee;
      },
      // On ne garde que la progression et les préférences, pas l'état d'affichage
      partialize: (s) => ({
        souvenirsSauves: s.souvenirsSauves,
        taille: s.taille,
        son: s.son,
        // Audioguide : nouveau champ, complété par l'état initial (null) pour les anciennes sauvegardes
        audioguide: s.audioguide,
        reves: s.reves,
        didacticielVu: s.didacticielVu,
        guide: s.guide,
        // Livre d'or : nouveau champ, complété par l'état initial pour les anciennes sauvegardes (pas de migration)
        signature: s.signature,
        // Sprint 10 : année la plus lointaine atteinte (nouveau champ, complété par l'état initial)
        anneeMax: s.anneeMax,
        // Sprint 10 : progression du jeu (pas l'affichage : gain en cours, carte, marche)
        missionCommencee: s.missionCommencee,
        pavillon: s.pavillon,
        standsVisites: s.standsVisites,
        histoiresLues: s.histoiresLues,
        gainsComptes: s.gainsComptes,
        score: s.score,
        livreSigne: s.livreSigne,
        anneeMaxMission: s.anneeMaxMission,
        chronoDepart: s.chronoDepart,
        chronoFin: s.chronoFin,
        tempsMasque: s.tempsMasque,
        victoireVue: s.victoireVue,
        // Sprint 11 : billet d'entrée
        billet: s.billet,
        sansBillet: s.sansBillet,
      }),
    },
  ),
);
