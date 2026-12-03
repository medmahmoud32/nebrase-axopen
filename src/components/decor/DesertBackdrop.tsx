/**
 * Décor statique du désert (SVG, ~2 Ko).
 * Sert de fond à l'accueil ET de secours quand WebGL n'est pas disponible.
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
          <stop offset="0" stopColor={aube ? "#CDB9F2" : "#B9D3EC"} />
          <stop offset="1" stopColor={aube ? "#F6E6C8" : "#F3E5C4"} />
        </linearGradient>
      </defs>
      <rect width="1440" height="900" fill="url(#ciel)" />
      <circle cx="380" cy="230" r="80" fill="#FFF1D6" />
      <path
        d="M0 520 C200 470 360 500 560 480 C760 460 900 500 1100 470 C1260 448 1360 470 1440 460 L1440 900 L0 900 Z"
        fill="#E8CC95"
      />
      <path
        d="M0 600 C240 560 420 610 700 580 C960 552 1180 600 1440 570 L1440 900 L0 900 Z"
        fill="#DDB46F"
      />
      <path
        d="M0 720 C300 680 520 740 820 700 C1080 668 1260 720 1440 690 L1440 900 L0 900 Z"
        fill="#D9A441"
      />
      <polygon points="560,900 980,900 790,488 760,488" fill="#FFD36B" />
      <path d="M738 520 A40 52 0 0 1 818 520" fill="none" stroke="#8B5CF6" strokeWidth="7" />
    </svg>
  );
}
