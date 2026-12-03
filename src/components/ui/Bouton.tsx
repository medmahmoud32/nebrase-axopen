import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variante = "principal" | "secondaire" | "nuit" | "secondaire-nuit";
type Taille = "md" | "lg";

/**
 * B1 (Sprint 6) : vie des boutons en CSS PUR (aucune bibliothèque) : léger soulèvement et ombre
 * au survol, scale(0,97) à l'appui. Désactivé si mouvement réduit ou bouton désactivé.
 * `group` : permet aux icônes de s'animer au survol du bouton (B2). Focus visible inchangé (globals.css).
 */
const base =
  "group inline-flex items-center justify-center gap-2 rounded-bouton font-medium no-underline transition-[color,background-color,transform,box-shadow] duration-150 ease-out hover:-translate-y-px hover:shadow-vitre-md active:translate-y-0 active:scale-[0.97] active:shadow-vitre-sm disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:shadow-none disabled:active:scale-100 motion-reduce:transition-colors motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100";

const variantes: Record<Variante, string> = {
  // Un seul bouton « principal » par écran (règle du design)
  principal: "bg-encre text-sable-clair hover:bg-encre-moyenne",
  secondaire: "border border-encre/35 text-encre hover:bg-encre/5",
  nuit: "bg-lumiere text-encre font-bold hover:bg-[#ffe09c]",
  // Sprint 6 : bouton secondaire sur fond de nuit (mur des rêves)
  "secondaire-nuit": "border border-sable-clair/50 text-sable-clair hover:bg-sable-clair/10",
};

const tailles: Record<Taille, string> = {
  md: "h-12 px-5 text-[15px]", // 48px : cible tactile ≥ 44px
  lg: "h-14 px-6 text-[17px]",
};

export const classesBouton = (variante: Variante = "principal", taille: Taille = "md", extra = "") =>
  `${base} ${variantes[variante]} ${tailles[taille]} ${extra}`;

type Commun = { variante?: Variante; taille?: Taille; className?: string; children: ReactNode };

/** Bouton d'action (ouvre, valide, lit…). */
export function Bouton({
  variante,
  taille,
  className,
  children,
  type = "button",
  ...props
}: Commun & Omit<ComponentProps<"button">, "className" | "children">) {
  return (
    <button type={type} className={classesBouton(variante, taille, className)} {...props}>
      {children}
    </button>
  );
}

/** Lien qui ressemble à un bouton (navigation entre pages). */
export function LienBouton({
  variante,
  taille,
  className,
  children,
  ...props
}: Commun & Omit<ComponentProps<typeof Link>, "className" | "children">) {
  return (
    <Link className={classesBouton(variante, taille, className)} {...props}>
      {children}
    </Link>
  );
}
