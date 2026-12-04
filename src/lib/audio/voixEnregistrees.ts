import enregistrees from "@/data/voix.json";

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
