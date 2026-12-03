"use client";

import { useMusee } from "@/store";
import { Avatar } from "./Avatar";
import { CommandesMarche } from "./CommandesMarche";
import { GuideCoin } from "./GuideCoin";

/**
 * J2 + J3 : la « piste », juste AU-DESSUS de la barre du bas (dans la mise en page, jamais derrière) :
 * guide en coin à gauche, avatar au centre, commandes à droite. Aucune vitre (4 vitres maximum).
 * Masquée pendant la visite guidée (la vitre du guide prend la place) et, sur mobile, quand un
 * cartel est ouvert (pour ne jamais cacher le stand).
 */
export function Piste() {
  const visite = useMusee((s) => s.etapeGuide !== null);
  const cartel = useMusee((s) => s.oeuvreOuverte !== null);
  const commencee = useMusee((s) => s.missionCommencee);
  if (visite || !commencee) return null;

  return (
    <div
      className={`pointer-events-none grid grid-cols-[1fr_auto_1fr] items-end gap-2 ${cartel ? "max-sm:hidden" : ""}`}
    >
      {/* Cartel ouvert : le guide en coin se cache (sur un écran peu haut, le cartel descend jusqu'à lui) */}
      <div className={`justify-self-start ${cartel ? "invisible" : ""}`}>
        <GuideCoin />
      </div>
      <Avatar />
      <div className="justify-self-end">
        <CommandesMarche />
      </div>
    </div>
  );
}
