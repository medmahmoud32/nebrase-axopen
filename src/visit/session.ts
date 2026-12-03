import * as Y from 'yjs';
import { IndexeddbPersistence } from 'y-indexeddb';
import { connect } from '../p2p/transport';
import { P2PYjsProvider } from '../p2p/yjsProvider';
import type { Location } from '../router';

export interface Presence {
  name: string;
  color: string;
  loc: Location;
  guide: boolean;
}

export interface Visitor extends Presence {
  clientId: number;
  self: boolean;
}

export interface ChatMessage {
  id: string;
  clientId: number;
  author: string;
  color: string;
  text: string;
  at: number;
}

const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
export const MAX_CHAT_LENGTH = 500;

export function newVisitCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
}

export function normalizeCode(raw: string): string | null {
  const code = raw.trim().toLowerCase();
  return /^[a-z0-9]{4,16}$/.test(code) ? code : null;
}

/**
 * Une visite de groupe = un document Yjs partagé entre les navigateurs des participants.
 * - copie locale persistée dans IndexedDB (local-first : survit au rechargement, marche hors-ligne) ;
 * - synchronisée en P2P avec les autres participants via le Transport ;
 * - présence (qui est où) via l'awareness Yjs, éphémère, jamais stockée.
 */
export class VisitSession extends EventTarget {
  readonly doc = new Y.Doc();
  readonly chat: Y.Array<ChatMessage>;
  readonly provider: P2PYjsProvider;
  readonly persistence: IndexeddbPersistence;
  /** Derniers noms connus, pour annoncer correctement un départ. */
  private knownNames = new Map<number, string>();

  constructor(
    readonly code: string,
    presence: Presence,
  ) {
    super();
    this.chat = this.doc.getArray<ChatMessage>('chat');
    this.persistence = new IndexeddbPersistence(`musee-visite-${code}`, this.doc);
    this.persistence.on('synced', () => this.emit('chat'));

    const transport = connect(`visite-${code}`, code);
    this.provider = new P2PYjsProvider(this.doc, transport);
    this.provider.awareness.setLocalState(presence);

    this.provider.awareness.on('change', ({ added, removed }: { added: number[]; removed: number[] }) => {
      for (const id of added) {
        const st = this.provider.awareness.getStates().get(id) as Presence | undefined;
        if (st && id !== this.doc.clientID) {
          this.knownNames.set(id, st.name);
          this.emit('peer-join', { name: st.name });
        }
      }
      for (const id of removed) {
        if (id === this.doc.clientID) continue;
        this.emit('peer-leave', { name: this.knownNames.get(id) ?? 'Un visiteur' });
        this.knownNames.delete(id);
      }
      this.emit('presence');
    });

    this.chat.observe(() => this.emit('chat'));
    transport.onPeerJoin(() => this.emit('network'));
    transport.onPeerLeave(() => this.emit('network'));
  }

  private emit(type: string, detail?: unknown) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  get self(): Presence {
    return this.provider.awareness.getLocalState() as Presence;
  }

  update(patch: Partial<Presence>): void {
    this.provider.awareness.setLocalState({ ...this.self, ...patch });
  }

  visitors(): Visitor[] {
    const list: Visitor[] = [];
    this.provider.awareness.getStates().forEach((st, clientId) => {
      const p = st as Partial<Presence>;
      if (!p.name || !p.loc) return;
      list.push({ ...(p as Presence), clientId, self: clientId === this.doc.clientID });
    });
    // Moi d'abord, puis par nom.
    return list.sort((a, b) => Number(b.self) - Number(a.self) || a.name.localeCompare(b.name));
  }

  sendChat(text: string): void {
    const clean = text.trim().slice(0, MAX_CHAT_LENGTH);
    if (!clean) return;
    this.chat.push([
      {
        id: crypto.randomUUID(),
        clientId: this.doc.clientID,
        author: this.self.name,
        color: this.self.color,
        text: clean,
        at: Date.now(),
      },
    ]);
  }

  messages(): ChatMessage[] {
    return this.chat.toArray().sort((a, b) => a.at - b.at);
  }

  get transport() {
    return this.provider.transport;
  }

  async leave(): Promise<void> {
    await this.provider.destroy();
    await this.persistence.destroy();
    this.doc.destroy();
  }
}
