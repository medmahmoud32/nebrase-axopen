import { CanvasTexture, SRGBColorSpace, type Color } from "three";
import { SALLES } from "@/lib/salles";
import type { Salle } from "@/lib/types";

/**
 * Famille réelle d'une police du site (next/font lui donne un nom unique) : lue dans la variable CSS
 * posée sur <html>, avec un repli système propre si elle manque.
 */
export function famille(variable: string, repli: string): string {
  if (typeof document === "undefined") return repli;
  const valeur = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return valeur ? `${valeur}, ${repli}` : repli;
}
const MONO = () => famille("--police-space-mono", 'ui-monospace, "Courier New", monospace');
const SANS = () => famille("--police-texte", 'system-ui, "Segoe UI", sans-serif');
const POLICE_ANNEE = () => `700 128px ${MONO()}`;
const POLICE_SOL = () => `700 120px ${MONO()}`;

/**
 * Redessine quand la police du site est prête : document.fonts.load() la demande explicitement
 * (une police utilisée seulement dans un canvas n'est pas téléchargée toute seule), puis
 * document.fonts.ready ; et encore si une police arrive plus tard (événement loadingdone).
 * Le premier dessin, immédiat, utilise le repli système.
 */
export function quandPolicePrete(police: string, redessiner: () => void): () => void {
  const fonts = typeof document !== "undefined" ? document.fonts : undefined;
  if (!fonts) return () => {};
  let actif = true;
  const relancer = () => {
    if (actif) redessiner();
  };
  fonts
    .load(police)
    .then(() => fonts.ready)
    .then(relancer)
    .catch(() => {});
  fonts.addEventListener?.("loadingdone", relancer);
  return () => {
    actif = false;
    fonts.removeEventListener?.("loadingdone", relancer);
  };
}

function texture(canvas: HTMLCanvasElement) {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ─── Enseigne d'un stand : grande année + icône + NOM de la salle ───────

const L_ENSEIGNE = 512;
const H_ENSEIGNE = 300;
export const RATIO_ENSEIGNE = L_ENSEIGNE / H_ENSEIGNE;
const POLICE_SALLE = () => `700 46px ${SANS()}`;

function dessinerEnseigne(canvas: HTMLCanvasElement, annee: number, salle: Salle, fond: Color, encre: Color) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, L_ENSEIGNE, H_ENSEIGNE);
  ctx.fillStyle = fond.getStyle();
  ctx.beginPath();
  ctx.roundRect(8, 8, L_ENSEIGNE - 16, H_ENSEIGNE - 16, 18);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = encre.getStyle();
  ctx.stroke();

  // Icône de la salle (même tracé que IconeSalle, viewBox 24 → 120 px)
  ctx.save();
  ctx.translate(30, 34);
  ctx.scale(5, 5);
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(new Path2D(SALLES[salle].icone));
  ctx.restore();

  ctx.fillStyle = encre.getStyle();
  ctx.textBaseline = "middle";
  ctx.font = POLICE_ANNEE();
  ctx.fillText(String(annee), 166, 98, L_ENSEIGNE - 186);

  // Nom de la salle sous l'année (la couleur n'est jamais seule)
  ctx.fillRect(30, 182, L_ENSEIGNE - 60, 4);
  ctx.textAlign = "center";
  ctx.font = POLICE_SALLE();
  ctx.fillText(SALLES[salle].nom, L_ENSEIGNE / 2, 236, L_ENSEIGNE - 60);
  ctx.textAlign = "start";
}

/**
 * Sprint 10 : enseigne au-dessus d'un stand, lisible de loin : année + icône + nom de la salle,
 * sur la couleur de la salle. Texture canvas : aucune police téléchargée sur Internet.
 * Renvoie la texture et une fonction de nettoyage.
 */
export function creerEnseigne(annee: number, salle: Salle, fond: Color, encre: Color) {
  const canvas = document.createElement("canvas");
  canvas.width = L_ENSEIGNE;
  canvas.height = H_ENSEIGNE;
  dessinerEnseigne(canvas, annee, salle, fond, encre);
  const t = texture(canvas);
  const redessiner = () => {
    dessinerEnseigne(canvas, annee, salle, fond, encre);
    t.needsUpdate = true;
  };
  const arreterAnnee = quandPolicePrete(POLICE_ANNEE(), redessiner);
  const arreterSalle = quandPolicePrete(POLICE_SALLE(), redessiner);
  return {
    texture: t,
    liberer: () => {
      arreterAnnee();
      arreterSalle();
      t.dispose();
    },
  };
}

// ─── Bandeau d'arche : « Pavillon Santé » ─────────────────────────────

const L_BANDEAU = 512;
const H_BANDEAU = 96;
export const RATIO_BANDEAU = L_BANDEAU / H_BANDEAU;
const POLICE_BANDEAU = () => `700 52px ${SANS()}`;

function dessinerBandeau(canvas: HTMLCanvasElement, texte: string, fond: Color, encre: Color) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, L_BANDEAU, H_BANDEAU);
  ctx.fillStyle = fond.getStyle();
  ctx.beginPath();
  ctx.roundRect(4, 4, L_BANDEAU - 8, H_BANDEAU - 8, 14);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = encre.getStyle();
  ctx.stroke();
  ctx.fillStyle = encre.getStyle();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = POLICE_BANDEAU();
  ctx.fillText(texte, L_BANDEAU / 2, H_BANDEAU / 2 + 4, L_BANDEAU - 40);
}

/** J2 : bandeau en haut de l'arche du pavillon choisi (texte + couleur de la salle). */
export function creerBandeau(texte: string, fond: Color, encre: Color) {
  const canvas = document.createElement("canvas");
  canvas.width = L_BANDEAU;
  canvas.height = H_BANDEAU;
  dessinerBandeau(canvas, texte, fond, encre);
  const t = texture(canvas);
  const arreter = quandPolicePrete(POLICE_BANDEAU(), () => {
    dessinerBandeau(canvas, texte, fond, encre);
    t.needsUpdate = true;
  });
  return {
    texture: t,
    liberer: () => {
      arreter();
      t.dispose();
    },
  };
}

// ─── Années géantes au sol ───────────────────────────────────────────────

const L_SOL = 1024;
const H_SOL = 256;
export const RATIO_SOL = L_SOL / H_SOL;

function dessinerSol(canvas: HTMLCanvasElement, texte: string) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, L_SOL, H_SOL);
  // Blanc : la couleur réelle vient du matériau (or éteint → lumière allumée)
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = POLICE_SOL();
  ctx.fillText(texte, L_SOL / 2, H_SOL / 2 + 8, L_SOL - 40);
}

/** Sprint 10 (lot 1) : texte posé au sol (« 2010 », « Porte 2026 »…), teinté par le matériau. */
export function creerTexteSol(texte: string) {
  const canvas = document.createElement("canvas");
  canvas.width = L_SOL;
  canvas.height = H_SOL;
  dessinerSol(canvas, texte);
  const t = texture(canvas);
  const arreter = quandPolicePrete(POLICE_SOL(), () => {
    dessinerSol(canvas, texte);
    t.needsUpdate = true;
  });
  return {
    texture: t,
    liberer: () => {
      arreter();
      t.dispose();
    },
  };
}
