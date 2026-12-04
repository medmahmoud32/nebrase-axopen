import Link from "next/link";
import type { MouseEvent } from "react";
import { ROUTES } from "@/lib/constantes";

/**
 * Repère fixe en haut à gauche : retour à l'accueil. U1 (Sprint 5) : Khaïma 2046 + logo.
 * Sprint 10 : `onClick` permet à la galerie de demander confirmation pendant une mission.
 */
export function Logo({ onClick }: { onClick?: (e: MouseEvent<HTMLAnchorElement>) => void }) {
  return (
    <Link
      href={ROUTES.accueil}
      onClick={onClick}
      aria-label="Khaïma 2046, le musée du futur : retour à l'accueil"
      className="vitre bas:gap-2 bas:px-3 bas:py-1 pointer-events-auto flex min-h-11 min-w-0 items-center gap-2 px-3 py-1 no-underline sm:gap-3 sm:px-5 sm:py-3"
    >
      {/* Décoratif : le nom est écrit juste à côté */}
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG statique, export sans optimisation d'images */}
      <img
        src="/logo-khaima.svg"
        alt=""
        width={40}
        height={40}
        className="bas:size-8 block size-8 flex-none sm:size-10"
      />
      <span className="flex min-w-0 flex-col">
        <span className="font-titre bas:text-[15px] text-[15px] font-semibold tracking-[0.04em] uppercase max-[400px]:text-sm sm:text-lg">
          Khaïma 2046
        </span>
        <span className="text-encre-douce bas:hidden hidden text-xs sm:block">le musée du futur</span>
      </span>
    </Link>
  );
}
