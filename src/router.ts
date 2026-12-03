import { findExhibit, findRoom } from './museum';

/** Où se trouve le visiteur : le hall (room = null), une salle, ou une œuvre ouverte. */
export interface Location {
  room: string | null;
  exhibit: string | null;
}

/** Routes : #/  ·  #/salle/<room>  ·  #/salle/<room>/<exhibit> */
export function parseHash(hash = window.location.hash): Location {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  if (parts[0] !== 'salle') return { room: null, exhibit: null };
  const room = findRoom(parts[1]);
  if (!room) return { room: null, exhibit: null };
  const exhibit = findExhibit(room, parts[2]);
  return { room: room.id, exhibit: exhibit?.id ?? null };
}

export function toHash(loc: Location): string {
  if (!loc.room) return '#/';
  return loc.exhibit ? `#/salle/${loc.room}/${loc.exhibit}` : `#/salle/${loc.room}`;
}

export function navigate(loc: Location): void {
  const hash = toHash(loc);
  if (window.location.hash !== hash) window.location.hash = hash;
}

export function sameLocation(a: Location, b: Location): boolean {
  return a.room === b.room && a.exhibit === b.exhibit;
}

export function onRouteChange(cb: (loc: Location) => void): void {
  window.addEventListener('hashchange', () => cb(parseHash()));
}
