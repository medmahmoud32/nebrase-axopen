/**
 * Voix enregistrées (ElevenLabs) : génère UNE FOIS les fichiers audio des textes fixes du musée.
 *   npm run voix
 * Clé : fichier .env.local (ignoré par git), soit « ELEVENLABS_API_KEY=... », soit la clé seule.
 * Sortie : public/audio/<empreinte>.mp3 + src/data/voix.json (liste des empreintes présentes).
 * Le site ne contient ni clé ni appel à ElevenLabs : il lit ces fichiers statiques (src/lib/audio/useLecture.ts).
 * Déjà généré = ignoré (relancer ne coûte rien). Quota atteint = arrêt propre (un texte sans voix n'a pas de bouton « Écouter »).
 * Une voix dont le texte a disparu est supprimée.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const racine = join(import.meta.dirname, "..");
const lireJson = (f) => JSON.parse(readFileSync(join(racine, "src/data", f), "utf8"));
const DOSSIER = join(racine, "public/audio");
const MANIFESTE = join(racine, "src/data/voix.json");
const MODELE = "eleven_multilingual_v2";

/** Voix par défaut d'ElevenLabs (utilisables avec le forfait gratuit), choisies et écoutées par l'équipe */
const VOIX = {
  mariem: "EXAVITQu4vr4xnSDxMaL", // Sarah : Mariem, et narratrice des œuvres
  cheikh: "JBFqnCBsd6RMkjVDRZzb", // George : Cheikh Ahmed, conteur
  nour: "cgSgspJ2msm6clMCkdW9", // Jessica : Nour, petite lumière
  libre: "EXAVITQu4vr4xnSDxMaL",
};

/** Même normalisation et même empreinte (FNV-1a 32 bits) que src/lib/audio/voixEnregistrees.ts */
function empreinte(texte) {
  const t = texte.replace(/\s+/g, " ").trim();
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

function cle() {
  const brut = readFileSync(join(racine, ".env.local"), "utf8");
  const ligne = brut.split(/\r?\n/).find((l) => l.startsWith("ELEVENLABS_API_KEY="));
  return (ligne ? ligne.slice("ELEVENLABS_API_KEY=".length) : brut).replace(/["'\s]/g, "");
}

// Textes à enregistrer, par ordre de priorité (le quota peut s'arrêter en route)
const oeuvres = lireJson("oeuvres.json");
const guides = lireJson("guides.json");
const etapesCommunes = lireJson("guide.json");
const texteAudio = (o) =>
  `${o.annee}. ${o.titre}. ${o.futur ? "Souvenir du futur, imaginé. " : ""}${o.histoire}`; // = lib/oeuvres.ts

const aFaire = [];
for (const g of guides) aFaire.push([g.presentation, VOIX[g.id]]);
for (const o of oeuvres) aFaire.push([texteAudio(o), VOIX.mariem]);
// Mode simple, « Tout lire » : les phrases de liaison entre les œuvres
for (const t of Object.values(lireJson("lecture-simple.json"))) aFaire.push([t, VOIX.mariem]);
for (const g of guides) {
  for (const e of etapesCommunes) {
    const texte = g.etapes?.[e.id] ?? e.texte;
    if (texte && !texte.includes("{")) aFaire.push([texte, VOIX[g.id]]);
  }
}

mkdirSync(DOSSIER, { recursive: true });
const cleApi = cle();
let caracteres = 0;
const vus = new Set();
for (const [texte, voix] of aFaire) {
  const e = empreinte(texte);
  if (vus.has(e)) continue;
  vus.add(e);
  const fichier = join(DOSSIER, `${e}.mp3`);
  if (existsSync(fichier)) continue;
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voix}?output_format=mp3_44100_64`, {
    method: "POST",
    headers: { "xi-api-key": cleApi, "Content-Type": "application/json" },
    body: JSON.stringify({ text: texte, model_id: MODELE }),
  });
  if (!r.ok) {
    console.log(`Arrêt (${r.status}) : ${(await r.text()).slice(0, 160)}`);
    break;
  }
  writeFileSync(fichier, Buffer.from(await r.arrayBuffer()));
  caracteres += texte.length;
  console.log(`${e}.mp3  ${texte.slice(0, 60)}…`);
}

// Audioguide : les histoires des œuvres sont (ré)enregistrées AVEC le minutage de chaque mot, pour des
// sous-titres synchronisés. Sortie : <empreinte>.mp3 (remplacé) + <empreinte>.json { debuts: [ms par mot] }.
// Sans minutage (quota atteint), le site estime le début des mots : rien ne casse.
let quota = true;
for (const o of oeuvres) {
  if (!quota) break;
  const texte = texteAudio(o).replace(/\s+/g, " ").trim();
  const e = empreinte(texte);
  const fichierJson = join(DOSSIER, `${e}.json`);
  if (existsSync(fichierJson)) continue;
  const r = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${VOIX.mariem}/with-timestamps?output_format=mp3_44100_64`,
    {
      method: "POST",
      headers: { "xi-api-key": cleApi, "Content-Type": "application/json" },
      body: JSON.stringify({ text: texte, model_id: MODELE }),
    },
  );
  if (!r.ok) {
    console.log(`Minutage arrêté (${r.status}) : ${(await r.text()).slice(0, 160)}`);
    quota = false;
    break;
  }
  const { audio_base64, alignment } = await r.json();
  // Début de chaque mot = début de son premier caractère (les mots sont séparés par une espace)
  const debuts = [];
  let nouveauMot = true;
  alignment.characters.forEach((c, i) => {
    if (c === " ") nouveauMot = true;
    else if (nouveauMot) {
      debuts.push(Math.round(alignment.character_start_times_seconds[i] * 1000));
      nouveauMot = false;
    }
  });
  if (debuts.length !== texte.split(" ").length) {
    console.log(`Minutage ignoré pour ${o.id} : ${debuts.length} mots au lieu de ${texte.split(" ").length}`);
    continue;
  }
  writeFileSync(join(DOSSIER, `${e}.mp3`), Buffer.from(audio_base64, "base64"));
  writeFileSync(fichierJson, JSON.stringify({ debuts }) + "\n");
  caracteres += texte.length;
  console.log(`${e}.mp3 + minutage  ${o.titre}`);
}

// Ménage : une voix dont le texte n'existe plus (texte modifié ou supprimé) est effacée
const attendues = new Set(aFaire.map(([t]) => empreinte(t)));
for (const f of readdirSync(DOSSIER)) {
  const e = f.replace(/\.(mp3|json)$/, "");
  if (!attendues.has(e)) {
    unlinkSync(join(DOSSIER, f));
    console.log(`supprimé (texte disparu) : ${f}`);
  }
}

const minutees = readdirSync(DOSSIER)
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.slice(0, -5))
  .sort();
writeFileSync(join(racine, "src/data/voix-minutage.json"), JSON.stringify(minutees, null, 2) + "\n");

const presents = readdirSync(DOSSIER)
  .filter((f) => f.endsWith(".mp3"))
  .map((f) => f.slice(0, -4))
  .sort();
writeFileSync(MANIFESTE, JSON.stringify(presents, null, 2) + "\n");
console.log(`${presents.length} fichiers audio · ${caracteres} caractères envoyés à ElevenLabs cette fois.`);
