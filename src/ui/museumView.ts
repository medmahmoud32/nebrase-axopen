import { findExhibit, findRoom, museum } from '../museum';
import { navigate, toHash, type Location } from '../router';
import type { Exhibit, Room } from '../types';
import { $, announce, esc } from './dom';

/** Squelette de la page : en-tête, navigation des salles, contenu, panneau latéral, dialogue d'œuvre. */
export function renderShell(app: HTMLElement): void {
  app.innerHTML = `
    <header class="site-header">
      <div class="brand">
        <span class="brand-logo" aria-hidden="true">🏛️</span>
        <div>
          <p class="brand-title">${esc(museum.title)}</p>
          <p class="brand-tagline">${esc(museum.tagline)}</p>
        </div>
      </div>
      <div id="header-actions" class="header-actions"></div>
    </header>
    <div class="layout">
      <nav class="rooms-nav" aria-label="Salles du musée">
        <ul id="rooms-list" class="rooms-list"></ul>
      </nav>
      <main id="main" class="main" tabindex="-1"></main>
      <aside id="side" class="side" aria-label="Visite à plusieurs"></aside>
    </div>
    <footer class="site-footer">
      <p>Équipe <strong>Nebrase</strong> · FST – Université de Nouakchott · Nuit de l'Info 2026 · Défi AXOPEN « Débranchez le serveur ! »</p>
      <p>Les œuvres marquées <span class="badge-future">Souvenir du futur</span> sont imaginées (2026–2046). Les autres sont réelles.</p>
    </footer>
    <dialog id="exhibit-dialog" class="exhibit-dialog" aria-labelledby="exhibit-title"></dialog>
    <div id="announcer" class="sr-only" aria-live="polite" aria-atomic="true"></div>
  `;
}

export function renderNav(loc: Location): void {
  const list = $('#rooms-list');
  const items = [
    { id: null as string | null, label: 'Hall d\'accueil', icon: '🏛️' },
    ...museum.rooms.map((r) => ({ id: r.id as string | null, label: r.name, icon: r.icon })),
  ];
  list.innerHTML = items
    .map((it) => {
      const current = it.id === loc.room;
      return `<li>
        <a href="${toHash({ room: it.id, exhibit: null })}" class="room-link" data-room="${esc(it.id ?? '')}"
           ${current ? 'aria-current="page"' : ''}>
          <span aria-hidden="true">${it.icon}</span> ${esc(it.label)}
          <span class="room-presence" data-presence-room="${esc(it.id ?? '')}"></span>
        </a>
      </li>`;
    })
    .join('');
}

export function renderMain(loc: Location): void {
  const main = $('#main');
  const room = findRoom(loc.room);
  main.innerHTML = room ? roomView(room) : hallView();
  document.title = `${room ? room.name + ' · ' : ''}Le musée à plusieurs`;
}

function hallView(): string {
  const total = museum.rooms.reduce((n, r) => n + r.exhibits.length, 0);
  return `
    <section class="hall">
      <h1 id="view-title" tabindex="-1">Bienvenue au musée des réussites de l'Humanité</h1>
      <p class="lead">Nous revenons de 2046. Voici ${total} inventions, découvertes et aventures humaines, de 2006 à 2046,
        réparties en ${museum.rooms.length} salles. Visitez seul ou à plusieurs : les visiteurs se connectent
        directement entre navigateurs, sans passer par notre serveur.</p>
      <ul class="room-cards">
        ${museum.rooms
          .map(
            (r) => `<li>
              <a class="room-card" href="${toHash({ room: r.id, exhibit: null })}" style="--room:${esc(r.color)}">
                <span class="room-card-icon" aria-hidden="true">${r.icon}</span>
                <span class="room-card-name">${esc(r.name)}</span>
                <span class="room-card-intro">${esc(r.intro)}</span>
                <span class="room-card-count">${r.exhibits.length} œuvres</span>
              </a>
            </li>`,
          )
          .join('')}
      </ul>
    </section>`;
}

function roomView(room: Room): string {
  const exhibits = [...room.exhibits].sort((a, b) => a.year - b.year);
  return `
    <section class="room" style="--room:${esc(room.color)}">
      <header class="room-header">
        <span class="room-icon" aria-hidden="true">${room.icon}</span>
        <div>
          <h1 id="view-title" tabindex="-1">Salle ${esc(room.name)}</h1>
          <p class="lead">${esc(room.intro)}</p>
        </div>
      </header>
      <ol class="exhibit-list" aria-label="Œuvres de la salle, par ordre chronologique">
        ${exhibits.map((e) => exhibitCard(room, e)).join('')}
      </ol>
    </section>`;
}

function exhibitCard(room: Room, e: Exhibit): string {
  return `<li>
    <a class="exhibit-card ${e.future ? 'is-future' : ''}" href="${toHash({ room: room.id, exhibit: e.id })}" data-exhibit="${esc(e.id)}">
      <span class="exhibit-visual" role="img" aria-label="${esc(e.alt)}">${e.visual}</span>
      <span class="exhibit-year">${e.year}</span>
      <span class="exhibit-title">${esc(e.title)}</span>
      <span class="exhibit-summary">${esc(e.summary)}</span>
      ${e.future ? '<span class="badge-future">Souvenir du futur</span>' : ''}
      <span class="exhibit-viewers" data-viewers-exhibit="${esc(e.id)}"></span>
    </a>
  </li>`;
}

/** Hooks pour enrichir le dialogue (ex. livre d'or) sans coupler les modules. */
type DialogHook = (room: Room, exhibit: Exhibit, slot: HTMLElement) => void;
const dialogHooks: DialogHook[] = [];
export function onExhibitDialog(hook: DialogHook): void {
  dialogHooks.push(hook);
}

let lastExhibitId: string | null = null;

/** Ouvre, met à jour ou ferme le dialogue selon l'emplacement courant. */
export function syncDialog(loc: Location): void {
  const dialog = $<HTMLDialogElement>('#exhibit-dialog');
  const room = findRoom(loc.room);
  const exhibit = findExhibit(room, loc.exhibit);

  if (!room || !exhibit) {
    if (dialog.open) dialog.close();
    return;
  }

  const sorted = [...room.exhibits].sort((a, b) => a.year - b.year);
  const i = sorted.findIndex((e) => e.id === exhibit.id);
  const prev = sorted[i - 1];
  const next = sorted[i + 1];

  dialog.style.setProperty('--room', room.color);
  dialog.innerHTML = `
    <article class="exhibit-detail">
      <div class="exhibit-detail-top">
        <p class="exhibit-detail-room"><span aria-hidden="true">${room.icon}</span> Salle ${esc(room.name)} · œuvre ${i + 1} sur ${sorted.length}</p>
        <button type="button" class="btn btn-ghost" data-close aria-label="Fermer l'œuvre et revenir à la salle">✕</button>
      </div>
      <span class="exhibit-detail-visual" role="img" aria-label="${esc(exhibit.alt)}">${exhibit.visual}</span>
      <p class="exhibit-year">${exhibit.year}${exhibit.future ? ' · <span class="badge-future">Souvenir du futur</span>' : ''}</p>
      <h2 id="exhibit-title">${esc(exhibit.title)}</h2>
      <p class="exhibit-detail-summary">${esc(exhibit.summary)}</p>
      <p>${esc(exhibit.description)}</p>
      <nav class="exhibit-detail-nav" aria-label="Œuvres voisines">
        ${prev ? `<a class="btn" href="${toHash({ room: room.id, exhibit: prev.id })}">← ${prev.year} · ${esc(prev.title)}</a>` : '<span></span>'}
        ${next ? `<a class="btn" href="${toHash({ room: room.id, exhibit: next.id })}">${next.year} · ${esc(next.title)} →</a>` : '<span></span>'}
      </nav>
      <div id="exhibit-extra" class="exhibit-extra"></div>
    </article>`;

  const slot = $('#exhibit-extra', dialog);
  dialogHooks.forEach((hook) => hook(room, exhibit, slot));

  lastExhibitId = exhibit.id;
  if (!dialog.open) dialog.showModal();
  $<HTMLButtonElement>('[data-close]', dialog).focus();
}

let currentRoom: string | null | undefined;

/** Branche les comportements du dialogue et gère le focus lors des changements de vue. */
export function initMuseumView(getLocation: () => Location): void {
  const dialog = $<HTMLDialogElement>('#exhibit-dialog');

  dialog.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    // Clic sur le bouton fermer, ou sur le fond (en dehors du contenu).
    if (target.closest('[data-close]') || target === dialog) dialog.close();
  });

  dialog.addEventListener('close', () => {
    const loc = getLocation();
    if (loc.exhibit) navigate({ room: loc.room, exhibit: null });
    // Rendre le focus à la carte de l'œuvre qu'on vient de quitter.
    const card = lastExhibitId
      ? document.querySelector<HTMLElement>(`[data-exhibit="${CSS.escape(lastExhibitId)}"]`)
      : null;
    card?.focus();
  });
}

/** Rendu complet pour un emplacement. `announceIt` : annoncer le changement aux lecteurs d'écran. */
export function renderLocation(loc: Location, announceIt = true): void {
  renderNav(loc);
  const firstRender = currentRoom === undefined;
  const roomChanged = loc.room !== currentRoom;
  if (roomChanged) {
    renderMain(loc);
    currentRoom = loc.room;
    if (!loc.exhibit && !firstRender) {
      document.getElementById('view-title')?.focus();
      window.scrollTo({ top: 0 });
    }
    if (announceIt) {
      const room = findRoom(loc.room);
      announce(room ? `Salle ${room.name}` : 'Hall d\'accueil');
    }
  }
  syncDialog(loc);
}
