import * as Y from "yjs";
import { IndexeddbPersistence } from "y-indexeddb";
import { contientGrossierete, MESSAGE_BIENVEILLANCE } from "@/lib/bienveillance";
import { LIMITE_MOTS, type MotLivre, type StockageLivre } from "@/lib/livreStockage";
import { connect } from "./transport";
import { P2PYjsProvider } from "./yjsProvider";

/**
 * Défi « Débranchez le serveur ! » : le livre d'or partagé, SANS serveur.
 *
 * - Un document Yjs (tableau « mots ») commun à tous les visiteurs du musée.
 * - Synchronisé de navigateur à navigateur (WebRTC, via Trystero) : quand deux visiteurs sont
 *   en ligne en même temps, leurs livres fusionnent (CRDT, sans conflit, sans arbitre).
 * - Copie locale dans IndexedDB : le livre s'ouvre hors ligne et se resynchronise au retour.
 * - Modération : pas de conservateur central. Chaque navigateur filtre ce qu'il AFFICHE (mots grossiers,
 *   textes trop longs, champs invalides), y compris ce qui vient d'un pair qui aurait contourné le filtre.
 *
 * Le salon est public (le livre l'est aussi) : le « secret » ci-dessous chiffre seulement les offres de
 * connexion publiées sur les relais de signalisation, pour qu'ils ne les lisent pas.
 */
const SALON = "livre-or-2046";
const SECRET = "khaima-2046-livre-public";
const BASE_LOCALE = "khaima-2046-livre-p2p";
const TEXTE_MAX = 200;
const PRENOM_MAX = 40;
/** Anti-spam côté client : un mot toutes les 20 s au plus */
const INTERVALLE_MIN_MS = 20_000;

const propre = (texte: unknown, max: number) =>
  typeof texte === "string" ? texte.replace(/\s+/g, " ").trim().slice(0, max) : "";

/** Un mot reçu d'un pair est-il affichable ? (le pair n'est pas forcément honnête) */
function valide(m: unknown): m is MotLivre {
  if (!m || typeof m !== "object") return false;
  const mot = m as Partial<MotLivre>;
  if (typeof mot.id !== "string" || typeof mot.texte !== "string" || typeof mot.date !== "string")
    return false;
  if (!mot.texte.trim() || mot.texte.length > TEXTE_MAX) return false;
  if (typeof mot.prenom !== "string" || mot.prenom.length > PRENOM_MAX) return false;
  if (Number.isNaN(Date.parse(mot.date)) || Date.parse(mot.date) > Date.now() + 86_400_000) return false;
  return !contientGrossierete(mot.texte) && !contientGrossierete(mot.prenom);
}

const recents = (a: MotLivre, b: MotLivre) => Date.parse(b.date) - Date.parse(a.date);

let instance: Promise<StockageLivre> | null = null;

/** Livre P2P unique pour tout le site (démarré à la première visite de /reves) */
export function stockageP2P(): Promise<StockageLivre> {
  instance ??= demarrer().catch((erreur: unknown) => {
    instance = null;
    throw erreur;
  });
  return instance;
}

async function demarrer(): Promise<StockageLivre> {
  if (typeof RTCPeerConnection === "undefined" || typeof indexedDB === "undefined") {
    throw new Error("WebRTC ou IndexedDB indisponible");
  }
  const doc = new Y.Doc();
  const persistance = new IndexeddbPersistence(BASE_LOCALE, doc);
  // La copie locale d'abord (au plus 2 s), pour que les mots déjà connus ne soient pas « nouveaux »
  await Promise.race([persistance.whenSynced, new Promise((r) => setTimeout(r, 2000))]);
  new P2PYjsProvider(doc, connect(SALON, SECRET));
  const mots = doc.getArray<MotLivre>("mots");
  let dernierAjout = 0;

  const tous = () => mots.toArray().filter(valide);

  return {
    enLigne: true,
    lire: async () => tous().sort(recents).slice(0, LIMITE_MOTS),
    compter: async () => tous().length,
    async ajouter(nouveau) {
      const texte = propre(nouveau.texte, TEXTE_MAX);
      const prenom = propre(nouveau.prenom, PRENOM_MAX);
      if (!texte) throw new Error("Votre mot est vide.");
      if (contientGrossierete(texte) || contientGrossierete(prenom)) throw new Error(MESSAGE_BIENVEILLANCE);
      const maintenant = Date.now();
      if (maintenant - dernierAjout < INTERVALLE_MIN_MS) {
        throw new Error("Un instant : patientez quelques secondes avant de signer à nouveau.");
      }
      dernierAjout = maintenant;
      const mot: MotLivre = {
        ...nouveau,
        texte,
        prenom,
        id: crypto.randomUUID(),
        date: new Date(maintenant).toISOString(),
      };
      mots.push([mot]);
      return mot;
    },
    ecouter(rappel) {
      const observateur = (evenement: Y.YArrayEvent<MotLivre>) => {
        if (evenement.transaction.local) return;
        for (const item of evenement.changes.added) {
          for (const mot of item.content.getContent() as unknown[]) if (valide(mot)) rappel(mot);
        }
      };
      mots.observe(observateur);
      return () => mots.unobserve(observateur);
    },
  };
}
