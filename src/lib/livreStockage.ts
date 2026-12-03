import type { Reve } from "@/lib/types";
import { useMusee } from "@/store";

/**
 * Musée vivant : TOUTE lecture / écriture du livre d'or passe par cette interface.
 * - « enLigne » (défi « Débranchez le serveur ! ») : livre partagé DE PAIR À PAIR, sans serveur
 *   (document Yjs synchronisé entre navigateurs via WebRTC, copie locale dans IndexedDB : src/p2p/livre.ts).
 * - « locale » : le store (localStorage), comme avant.
 * Repli automatique : si le P2P ne peut pas démarrer (WebRTC ou IndexedDB indisponibles), on passe en local.
 * Les textes sont affichés tels quels par React (échappés) : jamais de dangerouslySetInnerHTML.
 */
export type MotLivre = {
  /** identifiant unique (UUID) du mot partagé, ou « local-… » pour un mot jamais partagé */
  id: string;
  texte: string;
  prenom: string;
  billet: string | null;
  /** ISO ; vide pour les très anciens mots locaux */
  date: string;
  guide: string | null;
  missionAccomplie: boolean;
  rang: string | null;
  score: number;
};

export type NouveauMot = Omit<MotLivre, "id" | "date">;

export interface StockageLivre {
  readonly enLigne: boolean;
  /** Les mots les plus récents d'abord (60 au plus) */
  lire(): Promise<MotLivre[]>;
  compter(): Promise<number>;
  /** Renvoie le mot enregistré (avec son id) ; erreur en français sinon */
  ajouter(mot: NouveauMot): Promise<MotLivre>;
  /** Nouveaux mots des autres visiteurs, en direct ; renvoie la fonction de désabonnement */
  ecouter(rappel: (mot: MotLivre) => void): () => void;
}

export const LIMITE_MOTS = 60;

const propre = (texte: string | null | undefined) => (texte ?? "").replace(/\s+/g, " ").trim();

/** Message d'erreur lisible (erreurs du livre P2P, déjà en français) */
export function messageErreur(erreur: unknown): string {
  if (erreur && typeof erreur === "object" && "message" in erreur && typeof erreur.message === "string") {
    return erreur.message;
  }
  return "Le livre en ligne est indisponible.";
}

/** Mots du store, au format du livre (les plus récents d'abord) */
export function motsLocaux(reves: Reve[]): MotLivre[] {
  return reves
    .map((r, i) => ({
      id: r.id ?? `local-${i}`,
      texte: propre(typeof r === "string" ? r : r.texte),
      prenom: propre(typeof r === "string" ? "" : r.signature),
      billet: r.billet ?? null,
      date: r.date ?? "",
      guide: r.guide ?? null,
      missionAccomplie: Boolean(r.missionAccomplie),
      rang: r.rang ?? null,
      score: 0,
    }))
    .reverse();
}

export const stockageLocal: StockageLivre = {
  enLigne: false,
  lire: async () => motsLocaux(useMusee.getState().reves),
  compter: async () => useMusee.getState().reves.length,
  // La copie locale est déjà écrite par le store (ajouterReve) : rien d'autre à faire
  ajouter: async (mot) => ({ ...mot, id: `local-${Date.now()}`, date: new Date().toISOString() }),
  ecouter: () => () => {},
};

/** Stockage à utiliser : le livre P2P (chargé à la demande), local s'il ne peut pas démarrer */
export async function obtenirStockage(): Promise<StockageLivre> {
  try {
    const { stockageP2P } = await import("@/p2p/livre");
    return await stockageP2P();
  } catch {
    return stockageLocal;
  }
}

/**
 * Même mot ? D'abord par id ; sinon (copie locale pas encore reliée) par billet + texte + date
 * à une minute près : mon mot ne s'affiche jamais deux fois.
 */
export function memeMot(a: MotLivre, b: MotLivre): boolean {
  if (a.id === b.id) return true;
  if (a.texte !== b.texte || (a.billet ?? "") !== (b.billet ?? "")) return false;
  if (!a.date || !b.date) return false;
  return Math.abs(Date.parse(a.date) - Date.parse(b.date)) <= 60_000;
}

/** Fusionne des mots sans doublon, les plus récents d'abord (les mots sans date en dernier) */
export function fusionner(...listes: MotLivre[][]): MotLivre[] {
  const resultat: MotLivre[] = [];
  for (const mot of listes.flat()) {
    if (!resultat.some((m) => memeMot(m, mot))) resultat.push(mot);
  }
  return resultat.sort((a, b) => (b.date ? Date.parse(b.date) : 0) - (a.date ? Date.parse(a.date) : 0));
}
