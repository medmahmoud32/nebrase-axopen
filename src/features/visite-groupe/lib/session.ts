import * as Y from "yjs";
import { IndexeddbPersistence } from "y-indexeddb";
import { connect } from "@/p2p/transport";
import { P2PYjsProvider } from "@/p2p/yjsProvider";

/** Où se trouve un visiteur, et son rôle. Éphémère (awareness Yjs) : jamais stocké. */
export type Presence = {
  nom: string;
  /** Index dans COULEURS_VISITEURS (jamais une couleur libre venue d'un pair) */
  couleur: number;
  page: "musee" | "simple";
  annee: number;
  /** Œuvre ouverte (cartel) au musée, ou carte lue en mode simple */
  oeuvre: string | null;
  /** 0 = visiteur ; sinon horodatage de la prise du rôle de guide (le plus récent l'emporte) */
  guide: number;
};

export type Visiteur = Presence & { idClient: number; moi: boolean };

export type Message = {
  id: string;
  idClient: number;
  auteur: string;
  couleur: number;
  texte: string;
  date: number;
};

export const TEXTE_MAX = 300;
const NOM_MAX = 30;

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export function nouveauCode(): string {
  const octets = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(octets, (o) => ALPHABET[o % ALPHABET.length]).join("");
}
export function normaliserCode(brut: string): string | null {
  const code = brut.trim().toLowerCase();
  return /^[a-z0-9]{4,16}$/.test(code) ? code : null;
}

/** Une presence reçue d'un pair est-elle exploitable ? (un pair peut envoyer n'importe quoi) */
function presenceValide(p: unknown): p is Presence {
  if (!p || typeof p !== "object") return false;
  const x = p as Partial<Presence>;
  return (
    typeof x.nom === "string" &&
    x.nom.length <= NOM_MAX &&
    typeof x.couleur === "number" &&
    (x.page === "musee" || x.page === "simple") &&
    typeof x.annee === "number" &&
    (x.oeuvre === null || typeof x.oeuvre === "string") &&
    typeof x.guide === "number"
  );
}

function messageValide(m: unknown): m is Message {
  if (!m || typeof m !== "object") return false;
  const x = m as Partial<Message>;
  return (
    typeof x.id === "string" &&
    typeof x.texte === "string" &&
    x.texte.length <= TEXTE_MAX &&
    typeof x.auteur === "string" &&
    x.auteur.length <= NOM_MAX &&
    typeof x.date === "number" &&
    typeof x.couleur === "number"
  );
}

/**
 * Une visite de groupe = un document Yjs partagé par les navigateurs des participants, sans serveur :
 * - présence (qui est où, qui guide) par l'awareness Yjs ;
 * - discussion dans un Y.Array, copie locale dans IndexedDB (relisible hors ligne, fusion au retour).
 */
export class SessionVisite extends EventTarget {
  readonly doc = new Y.Doc();
  readonly messages = this.doc.getArray<Message>("discussion");
  readonly fournisseur: P2PYjsProvider;
  private readonly persistance: IndexeddbPersistence;
  private nomsConnus = new Map<number, string>();

  constructor(
    readonly code: string,
    presence: Presence,
  ) {
    super();
    this.persistance = new IndexeddbPersistence(`khaima-visite-${code}`, this.doc);
    this.persistance.on("synced", () => this.emettre("discussion"));
    this.fournisseur = new P2PYjsProvider(this.doc, connect(`visite-${code}`, code));
    this.fournisseur.awareness.setLocalState(presence);

    this.fournisseur.awareness.on("change", ({ added, removed }: { added: number[]; removed: number[] }) => {
      for (const id of added) {
        const p = this.fournisseur.awareness.getStates().get(id);
        if (id !== this.doc.clientID && presenceValide(p)) {
          this.nomsConnus.set(id, p.nom);
          this.emettre("arrivee", p.nom);
        }
      }
      for (const id of removed) {
        if (id === this.doc.clientID) continue;
        this.emettre("depart", this.nomsConnus.get(id) ?? "Un visiteur");
        this.nomsConnus.delete(id);
      }
      this.emettre("presence");
    });
    this.messages.observe(() => this.emettre("discussion"));
  }

  private emettre(type: string, detail?: string) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  get moi(): Presence {
    return this.fournisseur.awareness.getLocalState() as Presence;
  }

  modifier(changement: Partial<Presence>): void {
    const suivant = { ...this.moi, ...changement };
    const avant = this.moi;
    // Rien de changé : pas de message réseau
    if ((Object.keys(changement) as (keyof Presence)[]).every((k) => avant[k] === suivant[k])) return;
    this.fournisseur.awareness.setLocalState(suivant);
  }

  visiteurs(): Visiteur[] {
    const liste: Visiteur[] = [];
    this.fournisseur.awareness.getStates().forEach((p, idClient) => {
      if (presenceValide(p)) liste.push({ ...p, idClient, moi: idClient === this.doc.clientID });
    });
    return liste.sort((a, b) => Number(b.moi) - Number(a.moi) || a.nom.localeCompare(b.nom));
  }

  /** Le guide actuel : celui qui a pris le rôle le plus récemment */
  guide(): Visiteur | null {
    return this.visiteurs().reduce<Visiteur | null>((g, v) => (v.guide > (g?.guide ?? 0) ? v : g), null);
  }

  envoyer(texte: string): void {
    const propre = texte.replace(/\s+/g, " ").trim().slice(0, TEXTE_MAX);
    if (!propre) return;
    this.messages.push([
      {
        id: crypto.randomUUID(),
        idClient: this.doc.clientID,
        auteur: this.moi.nom,
        couleur: this.moi.couleur,
        texte: propre,
        date: Date.now(),
      },
    ]);
  }

  lireMessages(): Message[] {
    return this.messages
      .toArray()
      .filter(messageValide)
      .sort((a, b) => a.date - b.date)
      .slice(-150);
  }

  get transport() {
    return this.fournisseur.transport;
  }

  async quitter(): Promise<void> {
    await this.fournisseur.destroy();
    await this.persistance.destroy();
    this.doc.destroy();
  }
}
