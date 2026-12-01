// Flat SVG version of the MMCC logo. Used as the fallback when 3D is off
// (reduced motion, Save-Data, low-end phones) and in the header and footer.

type Props = {
  size?: number | string;
  className?: string;
  /** Plays the petal-bloom entrance. */
  animated?: boolean;
  title?: string;
};

const PETALS = Array.from({ length: 8 }, (_, i) => i * 45);

export function LogoMark({ size = 40, className, animated = false, title = "Mindoro Medical Center-Calapan" }: Props) {
  const plus = "M-29,-61 H29 V-29 H61 V29 H29 V61 H-29 V29 H-61 V-29 H-29 Z";
  return (
    <svg viewBox="-110 -110 220 220" width={size} height={size} className={className} role="img" aria-label={title}>
      <defs>
        <linearGradient id="mm-petal" x1="0" y1="1" x2="0.4" y2="0">
          <stop offset="0" stopColor="#0d5aa3" />
          <stop offset="1" stopColor="#4aa6dc" />
        </linearGradient>
        <linearGradient id="mm-gem" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5fb6e6" />
          <stop offset="1" stopColor="#1a6fb5" />
        </linearGradient>
      </defs>
      {PETALS.map((deg, i) => (
        <g key={deg} transform={`rotate(${deg})`}>
          <g
            style={animated ? { animation: `bloom 0.9s var(--ease-spring) ${0.05 + (i % 2 ? 0.3 : 0) + Math.floor(i / 2) * 0.06}s both`, transformOrigin: "0 0" } : undefined}
          >
            <rect x="-29" y="-104" width="58" height="104" rx="29" fill="#1b2a6b" />
            <rect x="-25" y="-100" width="50" height="98" rx="25" fill="url(#mm-petal)" />
            <ellipse cx="-8" cy="-78" rx="7" ry="14" fill="white" opacity="0.18" />
          </g>
        </g>
      ))}
      <path d="M-34,-66 H34 V-34 H66 V34 H34 V66 H-34 V34 H-66 V-34 H-34 Z" fill="#1b2a6b" />
      <path d={plus} fill="url(#mm-gem)" />
      <path d="M-29,-61 L0,-29 L29,-61 M-29,61 L0,29 L29,61 M-61,-29 L-29,0 L-61,29 M61,-29 L29,0 L61,29" stroke="#bfe1f5" strokeOpacity="0.5" strokeWidth="1.5" fill="none" />
      <path d={plus} fill="none" stroke="#f2cf1d" strokeWidth="5" strokeLinejoin="miter" />
      <polygon points="-12.4,-30 12.4,-30 30,-12.4 30,12.4 12.4,30 -12.4,30 -30,12.4 -30,-12.4" fill="white" />
      <path d="M-1.5,-25 L2,-22 L1.2,20 L0,26 L-1.2,20 Z" fill="#1b2a6b" />
      <path
        d="M12.8,-12.8 C9,-17 2,-17 -6,-13 C-10,-9 -4,-4 2,-3 C8,-1 8,5 0,8 C-7,11 -5,15 0,17 C4,19 3,22 1,22"
        fill="none"
        stroke="#1b2a6b"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <ellipse cx="13" cy="-13" rx="4" ry="2.6" transform="rotate(-30 13 -13)" fill="#1b2a6b" />
    </svg>
  );
}
