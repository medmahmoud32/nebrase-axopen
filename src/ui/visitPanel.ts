import { findExhibit, findRoom } from '../museum';
import { toHash, type Location } from '../router';
import { initials, loadColor, loadName, saveName } from '../visit/identity';
import { MAX_CHAT_LENGTH, VisitSession, newVisitCode, normalizeCode, type Visitor } from '../visit/session';
import { $, announce, esc } from './dom';

export function describeLocation(loc: Location): string {
  const room = findRoom(loc.room);
  if (!room) return 'Hall d\'accueil';
  const exhibit = findExhibit(room, loc.exhibit);
  return exhibit ? `Salle ${room.name} · ${exhibit.title}` : `Salle ${room.name}`;
}

function avatar(v: { name: string; color: string }, extraClass = ''): string {
  return `<span class="avatar ${extraClass}" style="--c:${esc(v.color)}" title="${esc(v.name)}" aria-hidden="true">${esc(initials(v.name))}</span>`;
}

function visitParam(): string | null {
  return normalizeCode(new URLSearchParams(window.location.search).get('visite') ?? '');
}

function setVisitParam(code: string | null): void {
  const url = new URL(window.location.href);
  if (code) url.searchParams.set('visite', code);
  else url.searchParams.delete('visite');
  history.replaceState(null, '', url);
}

export function shareLink(code: string): string {
  const url = new URL(window.location.href);
  url.hash = '';
  url.search = `?visite=${code}`;
  return url.toString();
}

/** Contrôleur de l'interface « visite à plusieurs » (panneau latéral + pastilles de présence). */
export class VisitUI extends EventTarget {
  session: VisitSession | null = null;
  private side = $('#side');

  constructor(private getLocation: () => Location) {
    super();
    const code = visitParam();
    if (code) this.join(code);
    else this.render();
    window.addEventListener('online', () => this.renderStatus());
    window.addEventListener('offline', () => this.renderStatus());
  }

  join(code: string): void {
    if (this.session?.code === code) return;
    void this.session?.leave();
    const session = new VisitSession(code, {
      name: loadName(),
      color: loadColor(),
      loc: this.getLocation(),
      guide: false,
    });
    this.session = session;
    setVisitParam(code);

    session.addEventListener('presence', () => {
      this.renderVisitors();
      this.renderStatus();
      this.renderBadges();
      this.dispatchEvent(new Event('presence'));
    });
    session.addEventListener('chat', () => this.renderChat());
    session.addEventListener('network', () => this.renderStatus());
    session.addEventListener('peer-join', (e) => announce(`${(e as CustomEvent).detail.name} a rejoint la visite.`));
    session.addEventListener('peer-leave', (e) => announce(`${(e as CustomEvent).detail.name} a quitté la visite.`));
    void session.transport.ready.then(() => this.renderStatus());

    this.render();
    this.dispatchEvent(new Event('session'));
  }

  async leave(): Promise<void> {
    const s = this.session;
    this.session = null;
    setVisitParam(null);
    this.render();
    this.renderBadges();
    this.dispatchEvent(new Event('session'));
    await s?.leave();
    announce('Vous avez quitté la visite.');
    $<HTMLButtonElement>('#create-visit').focus();
  }

  /** À appeler à chaque déplacement du visiteur. */
  setLocation(loc: Location): void {
    this.session?.update({ loc });
    this.renderBadges();
  }

  // ---------------------------------------------------------------- rendu

  render(): void {
    this.side.innerHTML = this.session ? this.inVisitTemplate(this.session) : this.lobbyTemplate();
    if (this.session) {
      this.renderStatus();
      this.renderVisitors();
      this.renderChat();
    }
    this.bind();
  }

  private lobbyTemplate(): string {
    return `
      <section class="panel" aria-labelledby="visit-heading">
        <h2 id="visit-heading">Visiter à plusieurs</h2>
        <p>Créez une visite et partagez le lien : vos proches vous rejoignent <strong>directement de navigateur à navigateur</strong>.
          Vous voyez qui est dans quelle salle et vous pouvez discuter.</p>
        <label class="field-label" for="visitor-name">Votre pseudo</label>
        <input id="visitor-name" type="text" maxlength="30" autocomplete="nickname" value="${esc(loadName())}" />
        <button id="create-visit" type="button" class="btn btn-primary btn-block">Créer une visite</button>
        <form id="join-form" class="join-form">
          <label class="field-label" for="join-code">Ou rejoindre avec un code</label>
          <div class="input-row">
            <input id="join-code" type="text" maxlength="16" autocomplete="off" spellcheck="false" placeholder="ex. k7m2qx" aria-describedby="join-error" />
            <button type="submit" class="btn">Rejoindre</button>
          </div>
          <p id="join-error" class="field-error" role="alert"></p>
        </form>
      </section>`;
  }

  private inVisitTemplate(s: VisitSession): string {
    return `
      <section class="panel" aria-labelledby="visit-heading">
        <h2 id="visit-heading">Visite <span class="visit-code">${esc(s.code)}</span></h2>
        <div class="input-row">
          <button id="copy-link" type="button" class="btn btn-primary">Copier le lien d'invitation</button>
          <button id="leave-visit" type="button" class="btn">Quitter</button>
        </div>
        <p id="copy-feedback" class="field-hint" role="status"></p>
        <p id="visit-status" class="visit-status"></p>
        <label class="field-label" for="visitor-name">Votre pseudo</label>
        <input id="visitor-name" type="text" maxlength="30" autocomplete="nickname" value="${esc(s.self.name)}" />
        <h3 id="visitors-heading">Visiteurs</h3>
        <ul id="visitor-list" class="visitor-list" aria-labelledby="visitors-heading"></ul>
      </section>
      <section class="panel" aria-labelledby="chat-heading">
        <h2 id="chat-heading">Discussion</h2>
        <ol id="chat-log" class="chat-log" role="log" aria-label="Messages de la visite" tabindex="0"></ol>
        <form id="chat-form" class="input-row">
          <label class="sr-only" for="chat-input">Votre message</label>
          <input id="chat-input" type="text" maxlength="${MAX_CHAT_LENGTH}" autocomplete="off" placeholder="Écrire un message…" />
          <button type="submit" class="btn">Envoyer</button>
        </form>
        <p class="field-hint">Les messages vont directement aux autres visiteurs et restent dans vos navigateurs.</p>
      </section>`;
  }

  private bind(): void {
    const nameInput = document.querySelector<HTMLInputElement>('#visitor-name');
    nameInput?.addEventListener('change', () => {
      const name = saveName(nameInput.value);
      nameInput.value = name;
      this.session?.update({ name });
    });

    document.querySelector('#create-visit')?.addEventListener('click', () => {
      if (nameInput) saveName(nameInput.value);
      this.join(newVisitCode());
      announce('Visite créée. Copiez le lien pour inviter d\'autres visiteurs.');
      $<HTMLButtonElement>('#copy-link').focus();
    });

    document.querySelector<HTMLFormElement>('#join-form')?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const input = $<HTMLInputElement>('#join-code');
      // Accepte un code ou un lien d'invitation complet.
      const raw = input.value.includes('visite=') ? new URL(input.value, location.href).searchParams.get('visite') ?? '' : input.value;
      const code = normalizeCode(raw);
      if (!code) {
        $('#join-error').textContent = 'Code invalide : 4 à 16 lettres ou chiffres.';
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      if (nameInput) saveName(nameInput.value);
      this.join(code);
      announce(`Vous avez rejoint la visite ${code}.`);
      $<HTMLInputElement>('#chat-input').focus();
    });

    document.querySelector('#copy-link')?.addEventListener('click', async () => {
      if (!this.session) return;
      const link = shareLink(this.session.code);
      const feedback = $('#copy-feedback');
      try {
        await navigator.clipboard.writeText(link);
        feedback.textContent = 'Lien copié ! Envoyez-le à vos proches.';
      } catch {
        feedback.textContent = `Copiez ce lien : ${link}`;
      }
    });

    document.querySelector('#leave-visit')?.addEventListener('click', () => void this.leave());

    document.querySelector<HTMLFormElement>('#chat-form')?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const input = $<HTMLInputElement>('#chat-input');
      this.session?.sendChat(input.value);
      input.value = '';
      input.focus();
    });
  }

  renderStatus(): void {
    const el = document.getElementById('visit-status');
    if (!el || !this.session) return;
    const others = this.session.visitors().filter((v) => !v.self).length;
    let text: string;
    let state: string;
    if (!navigator.onLine) {
      state = 'offline';
      text = 'Hors-ligne. Vos messages sont gardés dans ce navigateur et seront synchronisés au retour du réseau.';
    } else if (others === 0) {
      state = 'alone';
      text = 'Vous êtes seul·e dans cette visite pour l\'instant. Partagez le lien pour inviter quelqu\'un : la connexion se fera directement entre vos navigateurs.';
    } else {
      state = 'connected';
      text = `Connecté·e en direct à ${others} visiteur${others > 1 ? 's' : ''}, sans serveur intermédiaire.`;
    }
    el.dataset.state = state;
    el.textContent = text;
  }

  renderVisitors(): void {
    const list = document.getElementById('visitor-list');
    if (!list || !this.session) return;
    list.innerHTML = this.session
      .visitors()
      .map(
        (v) => `<li class="visitor">
          ${avatar(v)}
          <span class="visitor-info">
            <span><strong>${esc(v.name)}</strong>${v.self ? ' <span class="muted">(vous)</span>' : ''}${v.guide ? ' <span class="badge-guide">Guide</span>' : ''}</span>
            <span class="visitor-loc">${
              v.self
                ? esc(describeLocation(v.loc))
                : `<a href="${toHash(v.loc)}">${esc(describeLocation(v.loc))}</a>`
            }</span>
          </span>
        </li>`,
      )
      .join('');
  }

  renderChat(): void {
    const log = document.getElementById('chat-log');
    if (!log || !this.session) return;
    const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
    const msgs = this.session.messages().slice(-150);
    log.innerHTML = msgs.length
      ? msgs
          .map((m) => {
            const time = new Date(m.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
            return `<li class="chat-msg">
              ${avatar({ name: m.author, color: m.color }, 'avatar-sm')}
              <div><span class="chat-meta"><strong style="color:${esc(m.color)}">${esc(m.author)}</strong> <time datetime="${new Date(m.at).toISOString()}">${time}</time></span>
              <p>${esc(m.text)}</p></div>
            </li>`;
          })
          .join('')
      : '<li class="chat-empty muted">Aucun message pour l\'instant. Dites bonjour !</li>';
    if (atBottom) log.scrollTop = log.scrollHeight;
  }

  /** Pastilles des autres visiteurs dans la navigation des salles et sur les œuvres. */
  renderBadges(): void {
    document.querySelectorAll<HTMLElement>('[data-presence-room], [data-viewers-exhibit]').forEach((el) => (el.innerHTML = ''));
    if (!this.session) return;
    for (const v of this.session.visitors()) {
      if (v.self) continue;
      const roomSlot = document.querySelector(`[data-presence-room="${CSS.escape(v.loc.room ?? '')}"]`);
      roomSlot?.insertAdjacentHTML('beforeend', avatar(v, 'avatar-xs'));
      if (v.loc.exhibit && v.loc.room === this.getLocation().room) {
        const exSlot = document.querySelector(`[data-viewers-exhibit="${CSS.escape(v.loc.exhibit)}"]`);
        exSlot?.insertAdjacentHTML('beforeend', avatar(v, 'avatar-xs'));
      }
    }
    // Résumé accessible sur chaque lien de salle (les pastilles sont décoratives).
    document.querySelectorAll<HTMLElement>('[data-presence-room]').forEach((slot) => {
      const n = slot.children.length;
      slot.setAttribute('role', n ? 'img' : 'presentation');
      if (n) slot.setAttribute('aria-label', `${n} visiteur${n > 1 ? 's' : ''} ici`);
      else slot.removeAttribute('aria-label');
    });
  }

  othersIn(roomId: string | null): Visitor[] {
    return this.session?.visitors().filter((v) => !v.self && v.loc.room === roomId) ?? [];
  }
}
