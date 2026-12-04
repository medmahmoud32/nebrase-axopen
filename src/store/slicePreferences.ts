import type { StateCreator } from "zustand";
import { ANNEE_DEBUT } from "@/lib/constantes";
import type { IdGuide, Reve, Taille } from "@/lib/types";
import { nettoyerPrenom, nouveauNumeroBillet } from "@/lib/visiteur";
import type { EtatMusee } from "./index";

/** Responsable : Ingénieur B (interface). Préférences du visiteur et rêves. */
export type SlicePreferences = {
  taille: Taille;
  son: boolean;
  /** Sprint 8 (persist v4) : chaque mot garde sa signature */
  reves: Reve[];
  /** U4 (Sprint 5) : le didacticiel de /musee a déjà été vu (ou passé) */
  didacticielVu: boolean;
  /** C2 (Sprint 6) : guide choisi sur /guide/ (null = pas encore choisi) */
  guide: IdGuide | null;
  /** Livre d'or (Sprint 8) : prénom signé dans le livre de 2046 ("" = un voyageur du temps) */
  signature: string;
  /**
   * Audioguide : chaque œuvre est racontée dès que son cartel s'ouvre (voix enregistrée + sous-titres).
   * null = pas encore demandé (aucune lecture automatique), true / false = choix du visiteur.
   */
  audioguide: boolean | null;
  setTaille: (t: Taille) => void;
  basculerSon: () => void;
  choisirAudioguide: (actif: boolean) => void;
  /** `extra` : mission accomplie et rang au moment de signer (musée vivant) */
  ajouterReve: (texte: string, signature: string, extra?: Pick<Reve, "missionAccomplie" | "rang">) => void;
  /** Musée vivant : relie un mot local à son identifiant dans le livre en ligne (pas de doublon) */
  lierReve: (date: string, id: string) => void;
  marquerDidacticielVu: () => void;
  choisirGuide: (guide: IdGuide) => void;
  signer: (prenom: string) => void;
  /** Billet d'entrée (Sprint 11) : numéro stable + prénom facultatif ; null = pas encore de billet */
  billet: { numero: string; prenom: string } | null;
  /** « Entrer sans billet » : on ne redemande pas le billet */
  sansBillet: boolean;
  prendreBillet: (prenom: string) => void;
  entrerSansBillet: () => void;
  /**
   * « Je ne suis pas … » : nouveau visiteur. Billet, guide, souvenirs, mission et signature repartent
   * de zéro ; les mots du livre d'or (rêves) et les réglages (taille, son) sont gardés.
   */
  nouveauVisiteur: () => void;
};

/** Texte nettoyé et borné, même si la valeur reçue est vide ou inattendue (jamais d'exception) */
const nettoyer = (valeur: unknown, max: number) => `${valeur ?? ""}`.trim().slice(0, max);

export const creerSlicePreferences: StateCreator<EtatMusee, [], [], SlicePreferences> = (set, get) => ({
  taille: "normal",
  // A4 (Sprint 6) : son d'ambiance actif par défaut ; il démarre au premier geste du visiteur
  // (règle des navigateurs) et le visiteur peut le couper à tout moment.
  son: true,
  reves: [],
  didacticielVu: false,
  guide: null,
  signature: "",
  audioguide: null,
  setTaille: (taille) => set({ taille }),
  choisirAudioguide: (audioguide) => set({ audioguide }),
  basculerSon: () => set((s) => ({ son: !s.son })),
  ajouterReve: (texte, signature, extra) => {
    set((s) => ({
      reves: [
        ...s.reves,
        {
          texte: nettoyer(texte, 120),
          signature: nettoyer(signature, 40),
          billet: s.billet?.numero,
          date: new Date().toISOString(),
          guide: s.guide && s.guide !== "libre" ? s.guide : undefined,
          ...extra,
        },
      ],
    }));
    // Sprint 10 (lot 2) : signer le livre d'or = objectif rempli, +100 la première fois
    get().signerLivre();
  },
  lierReve: (date, id) =>
    set((s) => ({ reves: s.reves.map((r) => (r.date === date && !r.id ? { ...r, id } : r)) })),
  marquerDidacticielVu: () => set({ didacticielVu: true }),
  choisirGuide: (guide) => set({ guide }),
  signer: (prenom) => set({ signature: nettoyer(prenom, 40) }),
  billet: null,
  sansBillet: false,
  prendreBillet: (prenom) =>
    set((s) => ({
      // Le numéro est tiré une seule fois : reprendre un billet garde le même numéro
      billet: { numero: s.billet?.numero ?? nouveauNumeroBillet(), prenom: nettoyerPrenom(prenom) },
      sansBillet: false,
    })),
  entrerSansBillet: () => set({ sansBillet: true }),
  nouveauVisiteur: () => {
    set({
      billet: null,
      sansBillet: false,
      guide: null,
      signature: "",
      souvenirsSauves: [],
      anneeMax: ANNEE_DEBUT,
    });
    get().recommencerJeu();
  },
});
