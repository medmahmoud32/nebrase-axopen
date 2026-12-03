import { classeCouleur } from "../lib/useVisite";

/** Initiale d'un visiteur sur sa couleur (décorative : le nom est toujours écrit à côté) */
export function Pastille({
  nom,
  couleur,
  petite = false,
}: {
  nom: string;
  couleur: number;
  petite?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={`${classeCouleur(couleur)} text-encre font-chiffre inline-grid shrink-0 place-items-center rounded-full font-bold ${
        petite ? "size-6 text-xs" : "size-8 text-sm"
      }`}
    >
      {nom.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
