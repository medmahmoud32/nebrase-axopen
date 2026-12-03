import { CanvasTexture, SRGBColorSpace, type Color } from "three";
import { famille } from "./enseigne";

const LARGEUR = 512;
const HAUTEUR = 200;
const MARGE = 28;

/** Coupe le titre en 2 lignes au plus (points de suspension si trop long). */
function lignes(ctx: CanvasRenderingContext2D, texte: string, largeurMax: number): string[] {
  const mots = texte.split(" ");
  const resultat: string[] = [];
  let ligne = "";
  for (const mot of mots) {
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (ctx.measureText(essai).width <= largeurMax || !ligne) ligne = essai;
    else {
      resultat.push(ligne);
      ligne = mot;
    }
  }
  if (ligne) resultat.push(ligne);
  if (resultat.length <= 2) return resultat;
  let derniere = resultat.slice(1).join(" ");
  while (derniere.length > 1 && ctx.measureText(`${derniere}…`).width > largeurMax)
    derniere = derniere.slice(0, -1);
  return [resultat[0], `${derniere.trimEnd()}…`];
}

function dessiner(
  canvas: HTMLCanvasElement,
  annee: number,
  titre: string,
  fond: Color,
  texte: Color,
  accent: Color,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = fond.getStyle();
  ctx.fillRect(0, 0, LARGEUR, HAUTEUR);
  ctx.fillStyle = accent.getStyle();
  ctx.fillRect(0, 0, LARGEUR, 8);

  ctx.fillStyle = texte.getStyle();
  ctx.textBaseline = "top";
  // Polices du site (Fontsource) ; repli système tant qu'elles ne sont pas chargées
  ctx.font = `700 46px ${famille("--police-space-mono", "ui-monospace, monospace")}`;
  ctx.fillText(String(annee), MARGE, 24);
  ctx.font = `700 38px ${famille("--police-texte", "system-ui, sans-serif")}`;
  lignes(ctx, titre, LARGEUR - MARGE * 2).forEach((l, i) => ctx.fillText(l, MARGE, 88 + i * 46));
}

/**
 * U3 (Sprint 5) : plaque d'un socle (année + titre), dessinée sur une texture.
 * Pas de drei <Text> : il télécharge une police sur Internet. Ici on réutilise les polices du site,
 * et on redessine la plaque une fois ces polices chargées.
 */
export function creerPlaque(annee: number, titre: string, fond: Color, texte: Color, accent: Color) {
  const canvas = document.createElement("canvas");
  canvas.width = LARGEUR;
  canvas.height = HAUTEUR;
  dessiner(canvas, annee, titre, fond, texte, accent);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;

  document.fonts?.ready.then(() => {
    dessiner(canvas, annee, titre, fond, texte, accent);
    texture.needsUpdate = true;
  });
  return texture;
}

/** Proportions de la plaque (largeur / hauteur), pour le plan 3D. */
export const RATIO_PLAQUE = LARGEUR / HAUTEUR;
