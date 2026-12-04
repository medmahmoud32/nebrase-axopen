/**
 * W2 (finalisation) : sons générés en Web Audio, aucun fichier.
 * - vent du désert : bruit « brun » filtré, dont la fréquence ondule lentement ;
 * - carillon doux : deux notes sinusoïdales, quand un souvenir est sauvé.
 * Les navigateurs n'autorisent le son qu'après un geste du visiteur : demarrerVent() doit être
 * appelé depuis un clic (ou une touche) au moins une fois.
 */

type Vent = { source: AudioBufferSourceNode; lfo: OscillatorNode; volume: GainNode };

/** Sprint 6 : volume bas, atteint en ~2 s de fondu d'entrée (voir demarrerVent) */
const VOLUME_VENT = 0.05;
const VOLUME_CARILLON = 0.07;

let ctx: AudioContext | null = null;
let vent: Vent | null = null;

function contexte(): AudioContext | null {
  if (ctx) return ctx;
  if (typeof window === "undefined") return null;
  const Classe =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Classe) return null;
  ctx = new Classe();
  return ctx;
}

/** Le son peut-il jouer maintenant ? (faux tant que le navigateur attend un geste) */
export function sonPret(): boolean {
  return ctx?.state === "running";
}

export function demarrerVent() {
  const c = contexte();
  if (!c) return;
  if (c.state === "suspended") void c.resume();
  if (vent) return;

  // 4 s de bruit brun (plus doux que le bruit blanc), joué en boucle
  const buffer = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
  const donnees = buffer.getChannelData(0);
  let dernier = 0;
  for (let i = 0; i < donnees.length; i++) {
    dernier = (dernier + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    donnees[i] = dernier * 3.5;
  }
  const source = c.createBufferSource();
  source.buffer = buffer;
  source.loop = true;

  const filtre = c.createBiquadFilter();
  filtre.type = "bandpass";
  filtre.frequency.value = 420;
  filtre.Q.value = 0.7;

  // Rafales : la fréquence du filtre ondule toutes les ~12 s
  const lfo = c.createOscillator();
  lfo.frequency.value = 0.08;
  const amplitude = c.createGain();
  amplitude.gain.value = 260;
  lfo.connect(amplitude).connect(filtre.frequency);

  const volume = c.createGain();
  volume.gain.setValueAtTime(0, c.currentTime);
  volume.gain.linearRampToValueAtTime(VOLUME_VENT, c.currentTime + 2);

  source.connect(filtre).connect(volume).connect(c.destination);
  source.start();
  lfo.start();
  vent = { source, lfo, volume };
}

/** Audioguide : le vent baisse pendant qu'une voix parle, puis revient (fondu de 0,4 s) */
export function attenuerVent(oui: boolean) {
  if (!ctx || !vent) return;
  const g = vent.volume.gain;
  g.cancelScheduledValues(ctx.currentTime);
  g.setValueAtTime(g.value, ctx.currentTime);
  g.linearRampToValueAtTime(oui ? VOLUME_VENT * 0.25 : VOLUME_VENT, ctx.currentTime + 0.4);
}

export function arreterVent() {
  if (!ctx || !vent) return;
  const { source, lfo, volume } = vent;
  const fin = ctx.currentTime + 0.6;
  volume.gain.cancelScheduledValues(ctx.currentTime);
  volume.gain.setValueAtTime(volume.gain.value, ctx.currentTime);
  volume.gain.linearRampToValueAtTime(0, fin);
  source.stop(fin);
  lfo.stop(fin);
  vent = null;
}

/** Deux notes douces (mi puis si), environ 1 s. */
export function jouerCarillon() {
  const c = contexte();
  if (!c || c.state !== "running") return;
  [659.25, 987.77].forEach((frequence, i) => {
    const debut = c.currentTime + i * 0.18;
    const note = c.createOscillator();
    note.type = "sine";
    note.frequency.value = frequence;
    const volume = c.createGain();
    volume.gain.setValueAtTime(0, debut);
    volume.gain.linearRampToValueAtTime(VOLUME_CARILLON, debut + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, debut + 1);
    note.connect(volume).connect(c.destination);
    note.start(debut);
    note.stop(debut + 1.05);
  });
}
