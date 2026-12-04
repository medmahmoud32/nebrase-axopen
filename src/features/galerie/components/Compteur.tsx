"use client";

import { LienBouton } from "@/components/ui";
import { ANNEE_FIN, ROUTES } from "@/lib/constantes";
import { FUTUR } from "@/lib/oeuvres";
import { useMusee } from "@/store";
import { useSouvenirsSauves } from "../lib/useSouvenirsSauves";

/**
 * US-3.4 : « Souvenirs sauvés » + points + « x/n » (le nombre, pas la couleur seule).
 * Quand tout est sauvé : invitation vers le mur des rêves, en bouton principal
 * seulement si aucun cartel ni visite n'en affiche déjà un.
 */
export function Compteur() {
  const sauves = useSouvenirsSauves();
  const occupe = useMusee((s) => s.oeuvreOuverte !== null || s.etapeGuide !== null);
  const total = FUTUR.length;
  const nombre = FUTUR.filter((o) => sauves.includes(o.id)).length;
  const complet = total > 0 && nombre === total;
  // W4 : au bout du chemin (porte de sortie en 2046), le lien apparaît aussi : équivalent clavier de l'arche 3D
  const auBout = useMusee((s) => s.annee >= ANNEE_FIN - 1);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <p className="flex flex-col gap-1">
        <span className="text-encre-douce bas:sr-only sr-only text-xs tracking-[0.1em] uppercase sm:not-sr-only">
          Souvenirs sauvés
        </span>
        <span className="flex items-center gap-1.5">
          {/* B4 (Sprint 5) : les points se remplissent de gauche à droite (●●●○), quel que soit l'ordre de sauvegarde */}
          {FUTUR.map((o, i) => (
            <span
              key={o.id}
              aria-hidden="true"
              className={`size-2.5 rounded-full max-sm:hidden ${i < nombre ? "bg-or" : "border-encre-douce border-[1.5px]"}`}
            />
          ))}
          {/* B2 (Sprint 6) : le nombre « pulse » quand il change (nouvelle key = animation rejouée) */}
          <span
            key={nombre}
            className="font-chiffre ml-1 inline-block text-sm font-bold motion-safe:animate-[pulse-compteur_0.6s_ease-out]"
          >
            {nombre}/{total}
          </span>
        </span>
      </p>
      {complet || auBout ? (
        <LienBouton href={ROUTES.reves} variante={occupe ? "secondaire" : "principal"}>
          Allumer votre étoile
        </LienBouton>
      ) : null}
    </div>
  );
}
