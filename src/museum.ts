import data from './data/museum.json';
import type { Exhibit, Museum, Room } from './types';

export const museum: Museum = data;

export function findRoom(id: string | null | undefined): Room | undefined {
  return museum.rooms.find((r) => r.id === id);
}

export function findExhibit(room: Room | undefined, id: string | null | undefined): Exhibit | undefined {
  return room?.exhibits.find((e) => e.id === id);
}
