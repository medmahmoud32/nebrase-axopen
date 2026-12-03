/** Identité locale du visiteur : un pseudo et une couleur, gardés dans ce navigateur uniquement. */

const ANIMALS = ['Hibou', 'Fennec', 'Dromadaire', 'Gazelle', 'Flamant', 'Tortue', 'Lynx', 'Colibri', 'Panda', 'Loutre', 'Baleine', 'Pélican'];
const TRAITS = ['curieux', 'rêveur', 'malin', 'du futur', 'voyageur', 'savant', 'agile', 'patient', 'joyeux', 'sage'];

/** Couleurs vives, lisibles sur fond sombre (texte foncé dessus pour les pastilles). */
export const COLORS = ['#ffd166', '#7ee0a1', '#8fb8ff', '#ff8fa3', '#c9a7ff', '#5fe3e3', '#ffb37a', '#e6f07a'];

const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

export function loadName(): string {
  const saved = localStorage.getItem('musee:name');
  if (saved) return saved;
  const name = `${pick(ANIMALS)} ${pick(TRAITS)}`;
  localStorage.setItem('musee:name', name);
  return name;
}

export function saveName(name: string): string {
  const clean = name.trim().slice(0, 30) || loadName();
  localStorage.setItem('musee:name', clean);
  return clean;
}

export function loadColor(): string {
  const saved = localStorage.getItem('musee:color');
  if (saved && COLORS.includes(saved)) return saved;
  const color = pick(COLORS);
  localStorage.setItem('musee:color', color);
  return color;
}

export function initials(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?';
}
