"use client";

import { FUTUR } from "@/lib/oeuvres";
import { useMusee } from "@/store";
import { SALLES } from "@/lib/salles";
import type { Salle } from "@/lib/types";
import { meilleureSalle, ORDRE_SALLES, standsDe, useObjectifs, vuesDans } from "../lib/objectifs";

/** Nombre d'œuvres de la salle la plus courte (la plus rapide à finir) */
const PLUS_RAPIDE = Math.min(...ORDRE_SALLES.map((s) => standsDe(s).length).filter((n) => n > 0));

/** « Meilleure salle : Éducation & Société · 1/2 » (pastille de couleur) ; clic = carte des salles */
/**
 * Ligne sous « Visiter toutes les œuvres d'une salle » :
 * - salle choisie dans la carte → « Salle choisie : {nom} · x/y » ;
 * - aucune œuvre vue → « Choisissez une salle (les plus rapides : 2 œuvres) » + « Choisir une salle » ;
 * - sinon → « Meilleure salle : {nom} · x/y » (jamais une salle par défaut à 0).
 * Valeurs simples lues dans le store : mise à jour immédiate, sans re-rendu inutile.
 */
function LigneSalle() {
  const choisie = useMusee((s) => (s.pavillon !== "libre" ? s.pavillon : null));
  const vuesChoisie = useMusee((s) => (s.pavillon !== "libre" ? vuesDans(s, s.pavillon) : 0));
  const aucuneVue = useMusee((s) => s.standsVisites.length === 0);
  const meilleure = useMusee((s) => (s.missionCommencee ? meilleureSalle(s) : ""));
  const ouvrirCarte = () => useMusee.getState().ouvrirCarte(true);
  const classeLien =
    "inline-flex min-h-11 items-center gap-1.5 text-left text-sm underline-offset-4 hover:underline";
  const pastille = (salle: Salle) => (
    <span aria-hidden="true" className={`${SALLES[salle].classeFond} size-3 flex-none rounded-full`} />
  );

  if (choisie) {
    return (
      <button type="button" onClick={ouvrirCarte} className={classeLien}>
        {pastille(choisie)}
        <span>
          Salle choisie : {SALLES[choisie].nom} · {vuesChoisie}/{standsDe(choisie).length}
          <span className="sr-only"> (changer de salle)</span>
        </span>
      </button>
    );
  }
  if (aucuneVue || !meilleure) {
    return (
      <div className="flex flex-col items-start gap-1 text-sm">
        <span>Choisissez une salle (les plus rapides : {PLUS_RAPIDE} œuvres)</span>
        <button type="button" onClick={ouvrirCarte} className={`${classeLien} font-medium underline`}>
          Choisir une salle
        </button>
      </div>
    );
  }
  const [salle, vues, total] = meilleure.split(":") as [Salle, string, string];
  return (
    <button type="button" onClick={ouvrirCarte} className={classeLien}>
      {pastille(salle)}
      <span>
        Meilleure salle : {SALLES[salle].nom} · {vues}/{total}
        <span className="sr-only"> (ouvrir la carte des salles)</span>
      </span>
    </button>
  );
}

/** Souvenirs sauvés, en une chaîne (valeur simple : pas de re-rendu inutile) */
const sauvesTexte = (s: { souvenirsSauves: string[]; missionCommencee: boolean }) =>
  s.missionCommencee ? s.souvenirsSauves.join(",") : "";

/**
 * Une pastille par souvenir du futur, avec son année : pleine = sauvé, grise = à sauver.
 * Une pastille grise est un bouton : la caméra va au stand (le clic sur le stand le sauve).
 */
function PastillesSouvenirs() {
  const sauves = useMusee(sauvesTexte).split(",");
  return (
    <ul aria-label="Souvenirs du futur" className="m-0 flex list-none flex-wrap gap-1 p-0">
      {FUTUR.map((o) => {
        const sauve = sauves.includes(o.id);
        const pastille = `font-chiffre rounded-full border-2 px-2 py-0.5 text-xs font-bold ${sauve ? "border-encre bg-encre text-sable-clair" : "border-brume bg-sable-clair text-encre-douce"}`;
        return (
          <li key={o.id}>
            {sauve ? (
              <span className="inline-flex min-h-11 items-center">
                <span className={pastille}>
                  {o.annee}
                  <span className="sr-only"> : {o.titre}, sauvé</span>
                </span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => useMusee.getState().viser(o.id)}
                aria-label={`Aller au souvenir de ${o.annee} à sauver : ${o.titre}`}
                className="inline-flex min-h-11 items-center"
              >
                <span aria-hidden="true" className={pastille}>
                  {o.annee}
                </span>
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** J1 : objectifs cochés (✓) ou non (cercle) ; l'état est aussi écrit en toutes lettres pour les lecteurs d'écran. */
type Props = {
  compacte?: boolean;
  /** Pastilles des souvenirs (années) sous l'objectif « souvenirs » (panneau Mission) */
  pastilles?: boolean;
};

export function ListeObjectifs({ compacte = false, pastilles = false }: Props) {
  const objectifs = useObjectifs();
  return (
    <ul className={`m-0 flex list-none flex-col p-0 ${compacte ? "gap-1 text-sm" : "gap-2 text-base"}`}>
      {objectifs.map((o, i) => (
        <li key={o.id} className="flex items-start gap-2">
          {/* Étape numérotée (pas un rond vide : ça ressemblait à un bouton radio à cocher) ; ✓ or quand c'est fait */}
          <span
            aria-hidden="true"
            className={`font-chiffre rounded-bouton mt-0.5 grid size-5 flex-none place-items-center text-xs font-bold ${o.fait ? "bg-or text-nuit" : "bg-encre-douce/20 text-encre-douce"}`}
          >
            {o.fait ? "✓" : i + 1}
          </span>
          <div>
            {o.libelle}
            {o.detail ? <span className="font-chiffre text-encre-douce"> · {o.detail}</span> : null}
            <span className="sr-only">{o.fait ? " : fait" : " : à faire"}</span>
            {pastilles && o.id === "souvenirs" ? <PastillesSouvenirs /> : null}
            {o.id === "pavillon" && !o.fait ? <LigneSalle /> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
