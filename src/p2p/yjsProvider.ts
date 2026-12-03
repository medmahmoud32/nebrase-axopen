/**
 * Fournisseur Yjs minimal au-dessus de notre Transport P2P.
 *
 * Protocole (3 canaux) :
 *  - "y-sv"  : à l'arrivée d'un pair, on lui envoie notre vecteur d'état (ce qu'on connaît).
 *  - "y-up"  : mise à jour Yjs (réponse à un vecteur d'état, ou modification locale diffusée).
 *  - "y-aw"  : présence (awareness) : nom, couleur, salle courante, rôle de guide…
 *
 * Les CRDT de Yjs garantissent que toutes les copies convergent, quel que soit l'ordre
 * de réception, même après des heures hors-ligne : aucun serveur d'arbitrage n'est nécessaire.
 */
import * as Y from 'yjs';
import {
  Awareness,
  applyAwarenessUpdate,
  encodeAwarenessUpdate,
  removeAwarenessStates,
} from 'y-protocols/awareness';
import type { Transport } from './transport';

const REMOTE = Symbol('p2p-remote');
const LOCAL = Symbol('p2p-local');

interface PeerOrigin {
  fromPeer: string;
}
const isPeerOrigin = (o: unknown): o is PeerOrigin =>
  typeof o === 'object' && o !== null && typeof (o as PeerOrigin).fromPeer === 'string';

interface AwarenessChange {
  added: number[];
  updated: number[];
  removed: number[];
}

export class P2PYjsProvider {
  readonly awareness: Awareness;
  /** Pour chaque pair, les clientID Yjs qu'il annonce (pour nettoyer sa présence à son départ). */
  private peerClients = new Map<string, Set<number>>();
  private destroyed = false;

  constructor(
    readonly doc: Y.Doc,
    readonly transport: Transport,
  ) {
    this.awareness = new Awareness(doc);

    transport.onPeerJoin((peerId) => {
      transport.send('y-sv', Y.encodeStateVector(doc), peerId);
      const all = Array.from(this.awareness.getStates().keys());
      transport.send('y-aw', encodeAwarenessUpdate(this.awareness, all), peerId);
    });

    transport.onPeerLeave((peerId) => {
      const clients = this.peerClients.get(peerId);
      this.peerClients.delete(peerId);
      if (clients?.size) removeAwarenessStates(this.awareness, Array.from(clients), REMOTE);
    });

    transport.onMessage('y-sv', (sv, peerId) => {
      transport.send('y-up', Y.encodeStateAsUpdate(doc, sv), peerId);
    });

    transport.onMessage('y-up', (update) => {
      Y.applyUpdate(doc, update, REMOTE);
    });

    transport.onMessage('y-aw', (update, peerId) => {
      // Origine = objet marqué (y-protocols utilise lui-même la chaîne 'local' pour nos changements).
      applyAwarenessUpdate(this.awareness, update, { fromPeer: peerId } satisfies PeerOrigin);
    });

    doc.on('update', this.onDocUpdate);
    this.awareness.on('update', this.onAwarenessUpdate);
    window.addEventListener('beforeunload', this.onUnload);
  }

  private onDocUpdate = (update: Uint8Array, origin: unknown) => {
    // On ne rediffuse pas ce qui vient du réseau (chaque pair est connecté à tous les autres).
    if (origin !== REMOTE) this.transport.send('y-up', update);
  };

  private onAwarenessUpdate = ({ added, updated, removed }: AwarenessChange, origin: unknown) => {
    if (isPeerOrigin(origin)) {
      // Mise à jour reçue d'un pair : on mémorise quels clients il représente.
      const set = this.peerClients.get(origin.fromPeer) ?? new Set<number>();
      [...added, ...updated].forEach((c) => set.add(c));
      removed.forEach((c) => set.delete(c));
      this.peerClients.set(origin.fromPeer, set);
      return;
    }
    if (origin === REMOTE) return;
    const changed = [...added, ...updated, ...removed];
    this.transport.send('y-aw', encodeAwarenessUpdate(this.awareness, changed));
  };

  private onUnload = () => {
    removeAwarenessStates(this.awareness, [this.doc.clientID], LOCAL);
  };

  async destroy(): Promise<void> {
    if (this.destroyed) return;
    this.destroyed = true;
    // Prévenir les autres de notre départ avant de couper.
    removeAwarenessStates(this.awareness, [this.doc.clientID], LOCAL);
    this.doc.off('update', this.onDocUpdate);
    this.awareness.off('update', this.onAwarenessUpdate);
    window.removeEventListener('beforeunload', this.onUnload);
    this.awareness.destroy();
    await this.transport.leave();
  }
}
