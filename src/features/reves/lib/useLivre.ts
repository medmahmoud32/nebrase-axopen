import { useEffect, useRef, useState } from "react";
import {
  fusionner,
  LIMITE_MOTS,
  memeMot,
  messageErreur,
  motsLocaux,
  obtenirStockage,
  type MotLivre,
  type NouveauMot,
  type StockageLivre,
} from "@/lib/livreStockage";
import { useMusee } from "@/store";
import { useReves } from "./useHydrate";

/** Au plus une annonce « nouveau mot » toutes les 10 s (aria-live) */
const INTERVALLE_ANNONCE_MS = 10_000;

export type Arrivee = { n: number; prenom: string; annoncer: boolean };
export type ResultatPartage = { ok: true } | { ok: false; message: string };

/** Ce mot est-il l'un des miens (copie locale déjà écrite) ? */
const estAMoi = (mot: MotLivre) => motsLocaux(useMusee.getState().reves).some((m) => memeMot(m, mot));

/**
 * Musée vivant : le livre d'or partagé de navigateur à navigateur (P2P, src/p2p/livre.ts), avec repli local automatique.
 * - Lecture des 60 mots les plus récents + compteur ; écoute en direct des nouveaux mots.
 * - Mes mots locaux sont fusionnés SANS doublon (id du mot partagé, sinon billet + texte + date à 1 min).
 * - Si le livre en ligne échoue ou met plus de 4 s : mode hors ligne (mots de cet appareil seulement).
 * Désabonnement du temps réel au démontage.
 */
export function useLivre() {
  const reves = useReves();
  const stockage = useRef<StockageLivre | null>(null);
  const derniereAnnonce = useRef(0);
  const [enLigne, setEnLigne] = useState<MotLivre[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [horsLigne, setHorsLigne] = useState(false);
  const [arrivee, setArrivee] = useState<Arrivee | null>(null);

  useEffect(() => {
    let actif = true;
    let desabonner = () => {};
    void (async () => {
      const s = await obtenirStockage();
      if (!actif) return;
      if (!s.enLigne) {
        setHorsLigne(true);
        return;
      }
      try {
        const [mots, nombre] = await Promise.all([s.lire(), s.compter()]);
        if (!actif) return;
        stockage.current = s;
        setEnLigne(mots);
        setTotal(nombre);
        desabonner = s.ecouter((mot) => {
          setEnLigne((avant) =>
            avant.some((m) => memeMot(m, mot)) ? avant : [mot, ...avant].slice(0, LIMITE_MOTS),
          );
          // Mon propre mot (déjà compté et affiché) : ni compteur, ni étoile, ni annonce
          if (estAMoi(mot)) return;
          setTotal((t) => (t ?? 0) + 1);
          const maintenant = Date.now();
          const annoncer = maintenant - derniereAnnonce.current >= INTERVALLE_ANNONCE_MS;
          if (annoncer) derniereAnnonce.current = maintenant;
          setArrivee((a) => ({ n: (a?.n ?? 0) + 1, prenom: mot.prenom, annoncer }));
        });
      } catch {
        if (actif) setHorsLigne(true);
      }
    })();
    return () => {
      actif = false;
      desabonner();
    };
  }, []);

  /** Partage en ligne d'un mot déjà gardé localement (`dateLocale` : date de la copie locale) */
  const partager = async (mot: NouveauMot, dateLocale: string | undefined): Promise<ResultatPartage> => {
    const s = stockage.current;
    if (!s) return { ok: false, message: "Mode hors ligne : votre mot reste sur cet appareil." };
    try {
      const enregistre = await s.ajouter(mot);
      if (dateLocale) useMusee.getState().lierReve(dateLocale, enregistre.id);
      setEnLigne((avant) => fusionner([enregistre], avant).slice(0, LIMITE_MOTS));
      setTotal((t) => (t ?? 0) + 1);
      return { ok: true };
    } catch (erreur) {
      const message = messageErreur(erreur);
      if (message === "Le livre en ligne ne répond pas.") setHorsLigne(true);
      return { ok: false, message };
    }
  };

  const mots = fusionner(enLigne, motsLocaux(reves)).slice(0, LIMITE_MOTS);
  return {
    mots,
    total: horsLigne ? reves.length : total,
    horsLigne,
    arrivee,
    partager,
  };
}
