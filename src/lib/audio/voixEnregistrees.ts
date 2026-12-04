import enregistrees from "@/data/voix.json";
import minutees from "@/data/voix-minutage.json";

/**
 * Voix enregistrées (ElevenLabs), générées UNE FOIS par `npm run voix` (scripts/generer-voix.mjs) et servies
 * comme fichiers statiques (public/audio/) : aucune clé ni aucun serveur dans le site.
 * Un texte est reconnu par l'empreinte de son contenu : si le texte change, il retombe sur la voix du navigateur
 * jusqu'à la prochaine génération. Les textes personnalisés (prénom du visiteur) restent en Web Speech.
 */
const EMPREINTES = new Set<string>(enregistrees);

/** Même normalisation et même empreinte (FNV-1a 32 bits) que scripts/generer-voix.mjs */
export function empreinte(texte: string): string {
  const t = texte.replace(/\s+/g, " ").trim();
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** Chemin du fichier audio de ce texte, ou null s'il n'a pas été enregistré */
export function fichierVoix(texte: string): string | null {
  const e = empreinte(texte);
  if (!EMPREINTES.has(e)) return null;
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/audio/${e}.mp3`;
}

/* ---------- Sous-titres synchronisés (audioguide) ---------- */

/** Empreintes des voix enregistrées AVEC le minutage de chaque mot (public/audio/<empreinte>.json) */
const MINUTEES = new Set<string>(minutees);

/** Les mots du texte, découpés comme pour le minutage (scripts/generer-voix.mjs) */
export const motsDe = (texte: string) => texte.replace(/\s+/g, " ").trim().split(" ");

/** Début de chaque mot (en secondes) donné par ElevenLabs, ou null s'il n'a pas été enregistré */
export async function chargerMinutage(texte: string): Promise<number[] | null> {
  const e = empreinte(texte);
  if (!MINUTEES.has(e)) return null;
  try {
    const r = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/audio/${e}.json`);
    if (!r.ok) return null;
    const { debuts } = (await r.json()) as { debuts: number[] };
    return debuts.length === motsDe(texte).length ? debuts.map((ms) => ms / 1000) : null;
  } catch {
    return null;
  }
}

/** Sans minutage : début estimé de chaque mot, au prorata des lettres (pauses après la ponctuation) */
export function estimerDebuts(mots: string[], duree: number): number[] {
  const poids = mots.map((m) => m.length + 1 + (/[.!?…]$/.test(m) ? 6 : /[,;:]$/.test(m) ? 3 : 0));
  const total = poids.reduce((a, b) => a + b, 0) || 1;
  let cumul = 0;
  return poids.map((p) => {
    const debut = (cumul / total) * duree;
    cumul += p;
    return debut;
  });
}

/** Indice du mot prononcé au temps `t` (-1 avant le premier mot) */
export function indexMot(debuts: number[], t: number): number {
  let bas = 0;
  let haut = debuts.length - 1;
  let trouve = -1;
  while (bas <= haut) {
    const milieu = (bas + haut) >> 1;
    if (debuts[milieu] <= t) {
      trouve = milieu;
      bas = milieu + 1;
    } else haut = milieu - 1;
  }
  return trouve;
}
