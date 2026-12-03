/**
 * Transport pair-à-pair : le SEUL module qui connaît la bibliothèque réseau.
 *
 * Implémentation : Trystero (stratégie Nostr). Des relais Nostr publics et gratuits
 * servent uniquement à la *découverte* (échange chiffré des offres WebRTC/SDP).
 * Ensuite, toutes les données (Yjs, présence, chat) passent par des canaux WebRTC
 * directs entre navigateurs. Aucun serveur à nous, aucun relais de nos données.
 *
 * Pour changer de stratégie (MQTT, BitTorrent…), il suffit de remplacer l'import.
 */
import { joinRoom, type MessageAction, type Room } from 'trystero';

export const APP_ID = 'nebrase-axopen-musee-a-plusieurs-2026';

/** STUN publics : servent à découvrir son adresse publique, ne voient pas les données. */
const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};

export type MessageHandler = (data: Uint8Array, peerId: string) => void;
export type PeerHandler = (peerId: string) => void;

export interface Transport {
  readonly ready: Promise<void>;
  send(channel: string, data: Uint8Array, target?: string): void;
  onMessage(channel: string, handler: MessageHandler): void;
  onPeerJoin(handler: PeerHandler): void;
  onPeerLeave(handler: PeerHandler): void;
  peers(): string[];
  leave(): Promise<void>;
  /** Statistiques pour le panneau « Réseau ». */
  stats: { bytesSent: number; bytesReceived: number; messagesSent: number; messagesReceived: number };
}

/**
 * Rejoint un « salon » P2P. `secret` sert de mot de passe : les offres de connexion
 * publiées sur les relais sont chiffrées avec, les relais ne peuvent pas les lire.
 */
export function connect(roomId: string, secret: string): Transport {
  const room: Room = joinRoom({ appId: APP_ID, password: secret, rtcConfig: RTC_CONFIG }, roomId);
  const stats = { bytesSent: 0, bytesReceived: 0, messagesSent: 0, messagesReceived: 0 };
  const actions = new Map<string, MessageAction<Uint8Array>>();

  function action(channel: string) {
    let a = actions.get(channel);
    if (!a) {
      a = room.makeAction<Uint8Array>(channel);
      actions.set(channel, a);
    }
    return a;
  }

  return {
    ready: room.ready,
    stats,
    send(channel, data, target) {
      if (Object.keys(room.getPeers()).length === 0) return;
      stats.bytesSent += data.byteLength;
      stats.messagesSent++;
      action(channel)
        .send(data, target ? { target } : undefined)
        .catch((err: unknown) => console.warn('[p2p] envoi échoué', err));
    },
    onMessage(channel, handler) {
      action(channel).onMessage((data, ctx) => {
        const bytes = data instanceof Uint8Array ? data : new Uint8Array(data as ArrayBuffer);
        stats.bytesReceived += bytes.byteLength;
        stats.messagesReceived++;
        handler(bytes, ctx.peerId);
      });
    },
    onPeerJoin(handler) {
      room.onPeerJoin(({ peerId }) => handler(peerId));
    },
    onPeerLeave(handler) {
      room.onPeerLeave(({ peerId }) => handler(peerId));
    },
    peers() {
      return Object.keys(room.getPeers());
    },
    leave() {
      return room.leave();
    },
  };
}
