/**
 * Décor statique du désert (SVG, ~2 Ko).
 * Sert de fond à l'accueil ET de secours quand WebGL n'est pas disponible.
 * Couleurs : uniquement les tokens (heure bleue), comme le décor vivant de l'accueil.
 */
export function DesertBackdrop({ aube = false }: { aube?: boolean }) {
  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0"
            style={{ stopColor: aube ? "var(--color-ciel-aube-haut)" : "var(--color-ciel-midi-haut)" }}
          />
          <stop
            offset="1"
            style={{ stopColor: aube ? "var(--color-ciel-aube-bas)" : "var(--color-ciel-midi-bas)" }}
          />
        </linearGradient>
      </defs>
      <rect width="1440" height="900" fill="url(#ciel)" />
      <circle cx="380" cy="230" r="80" className="fill-etoile" />
      <path
        d="M0 520 C200 470 360 500 560 480 C760 460 900 500 1100 470 C1260 448 1360 470 1440 460 L1440 900 L0 900 Z"
        className="fill-ligne"
      />
      <path
        d="M0 600 C240 560 420 610 700 580 C960 552 1180 600 1440 570 L1440 900 L0 900 Z"
        className="fill-dune"
      />
      <path
        d="M0 720 C300 680 520 740 820 700 C1080 668 1260 720 1440 690 L1440 900 L0 900 Z"
        className="fill-sable"
      />
      <polygon points="560,900 980,900 790,488 760,488" className="fill-lumiere" />
      <path d="M738 520 A40 52 0 0 1 818 520" fill="none" strokeWidth="7" className="stroke-porte" />
    </svg>
  );
}
