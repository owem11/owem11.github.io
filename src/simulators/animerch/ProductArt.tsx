import type { ProductArtVariant } from './types';

function isLightHex(hex: string): boolean {
  const c = hex.replace('#', '');
  if (c.length !== 6) return false;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return r * 0.299 + g * 0.587 + b * 0.114 > 170;
}

/**
 * Gallery-quality minimalist editorial SVG artwork reacting dynamically to colorway.hex.
 */
export function ProductArt({
  variant,
  colorHex,
  className = 'h-full w-full',
}: {
  variant: ProductArtVariant;
  colorHex: string;
  className?: string;
}) {
  const light = isLightHex(colorHex);
  const stroke = light ? '#141418' : '#09090C';
  const motif = light ? '#141418' : '#F4F1EA';
  const accent = colorHex.toUpperCase() === '#BE123C' || colorHex.toUpperCase() === '#B91C1C' || colorHex.toUpperCase() === '#E11D48'
    ? '#F4F1EA'
    : '#E11D48';

  const renderInner = () => {
    switch (variant) {
      case 'tee':
        return (
          <g>
            {/* Subtle studio floor shadow */}
            <ellipse cx="100" cy="176" rx="48" ry="6" fill="rgba(0,0,0,0.08)" />
            {/* Oversized Tee silhouette */}
            <path
              d="M66 36 L40 50 L28 84 L52 94 L56 80 L56 164 H144 V80 L148 94 L172 84 L160 50 L134 36 C126 50 74 50 66 36 Z"
              fill={colorHex}
              stroke={stroke}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {/* Collar */}
            <path d="M72 37 C80 54 120 54 128 37" fill="none" stroke={motif} strokeWidth="2.5" opacity="0.45" />
            {/* Geometric editorial print */}
            <rect x="76" y="76" width="48" height="48" fill="none" stroke={motif} strokeWidth="2.4" opacity="0.88" />
            <circle cx="100" cy="96" r="13" fill={accent} />
            <line x1="82" y1="114" x2="118" y2="114" stroke={motif} strokeWidth="2.5" />
          </g>
        );

      case 'hoodie':
        return (
          <g>
            <ellipse cx="100" cy="178" rx="52" ry="6" fill="rgba(0,0,0,0.09)" />
            {/* Hood */}
            <path d="M68 42 C68 22 132 22 132 42 L124 54 H76 Z" fill={colorHex} stroke={stroke} strokeWidth="3.2" />
            {/* Body + sleeves */}
            <path
              d="M64 46 L34 62 L24 128 L46 134 L54 88 V164 H146 V88 L154 134 L176 128 L166 62 L136 46 Z"
              fill={colorHex}
              stroke={stroke}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {/* Kangaroo pocket */}
            <path d="M72 124 H128 L134 148 H66 Z" fill="none" stroke={motif} strokeWidth="2.2" opacity="0.45" />
            {/* Drawstrings */}
            <line x1="92" y1="54" x2="92" y2="86" stroke={motif} strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
            <line x1="108" y1="54" x2="108" y2="82" stroke={motif} strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
            {/* Tonal chest mark */}
            <polygon points="100,82 114,104 86,104" fill="none" stroke={accent} strokeWidth="2.6" />
          </g>
        );

      case 'mecha':
        return (
          <g>
            {/* Brutalist plinth */}
            <ellipse cx="100" cy="172" rx="46" ry="7" fill="rgba(0,0,0,0.12)" />
            <rect x="64" y="148" width="72" height="20" rx="2" fill="#1E2026" stroke={stroke} strokeWidth="2.8" />
            {/* Legs */}
            <rect x="78" y="106" width="16" height="44" rx="2" fill={colorHex} stroke={stroke} strokeWidth="2.8" />
            <rect x="106" y="106" width="16" height="44" rx="2" fill={colorHex} stroke={stroke} strokeWidth="2.8" />
            {/* Torso */}
            <polygon points="70,58 130,58 120,108 80,108" fill={colorHex} stroke={stroke} strokeWidth="3" />
            {/* Shoulders */}
            <polygon points="50,56 72,50 70,86 52,82" fill={colorHex} stroke={stroke} strokeWidth="2.8" />
            <polygon points="150,56 128,50 130,86 148,82" fill={colorHex} stroke={stroke} strokeWidth="2.8" />
            {/* Head + visor */}
            <rect x="86" y="34" width="28" height="22" rx="3" fill={colorHex} stroke={stroke} strokeWidth="2.8" />
            <rect x="90" y="42" width="20" height="6" rx="1.5" fill="#38BDF8" />
            {/* Antenna */}
            <line x1="100" y1="34" x2="100" y2="20" stroke={stroke} strokeWidth="2.6" />
            <circle cx="100" cy="20" r="3" fill={accent} />
          </g>
        );

      case 'kitsune':
        return (
          <g>
            <ellipse cx="100" cy="172" rx="44" ry="7" fill="rgba(0,0,0,0.1)" />
            <rect x="68" y="150" width="64" height="16" rx="8" fill="#18181B" />
            {/* Tail sweep */}
            <path d="M124 136 C158 124 156 72 132 76 C122 98 118 112 118 136 Z" fill={colorHex} stroke={stroke} strokeWidth="2.8" />
            {/* Body */}
            <path d="M74 150 L82 96 H118 L126 150 Z" fill={colorHex} stroke={stroke} strokeWidth="3" strokeLinejoin="round" />
            {/* Head + ears */}
            <polygon points="74,78 72,38 92,62" fill={colorHex} stroke={stroke} strokeWidth="2.8" />
            <polygon points="126,78 128,38 108,62" fill={colorHex} stroke={stroke} strokeWidth="2.8" />
            <ellipse cx="100" cy="80" rx="26" ry="22" fill={colorHex} stroke={stroke} strokeWidth="3" />
            {/* Mask stripe */}
            <path d="M84 82 L94 86 M116 82 L106 86" stroke={accent} strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="100" cy="70" r="4.5" fill={accent} />
          </g>
        );

      case 'bag':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="48" ry="6" fill="rgba(0,0,0,0.09)" />
            {/* Strap */}
            <path d="M46 92 C48 28 152 28 154 92" fill="none" stroke="#1E2026" strokeWidth="9" strokeLinecap="round" />
            {/* Body */}
            <rect x="44" y="84" width="112" height="72" rx="10" fill={colorHex} stroke={stroke} strokeWidth="3.2" />
            <path d="M44 106 L100 124 L156 106" fill="none" stroke={motif} strokeWidth="2.5" opacity="0.45" />
            {/* Buckle */}
            <rect x="88" y="114" width="24" height="16" rx="3" fill={motif} stroke={stroke} strokeWidth="2" />
            <rect x="95" y="118" width="10" height="8" rx="1.5" fill={accent} />
          </g>
        );

      case 'cap':
        return (
          <g>
            <ellipse cx="100" cy="152" rx="58" ry="7" fill="rgba(0,0,0,0.09)" />
            {/* Crown */}
            <path d="M46 116 C46 66 154 66 154 116 Z" fill={colorHex} stroke={stroke} strokeWidth="3.2" />
            {/* Brim */}
            <path d="M40 116 C40 132 132 142 170 126 C158 112 118 112 40 116 Z" fill={colorHex} stroke={stroke} strokeWidth="3.2" />
            {/* Button top */}
            <circle cx="100" cy="68" r="5" fill={stroke} />
            {/* Minimal emblem */}
            <circle cx="96" cy="96" r="9" fill="none" stroke={motif} strokeWidth="2.8" />
            <circle cx="96" cy="96" r="3" fill={accent} />
          </g>
        );

      case 'ring':
        return (
          <g>
            <ellipse cx="100" cy="156" rx="40" ry="6" fill="rgba(0,0,0,0.12)" />
            {/* Band */}
            <ellipse cx="100" cy="108" rx="42" ry="34" fill="none" stroke={colorHex} strokeWidth="18" />
            <ellipse cx="100" cy="108" rx="50" ry="42" fill="none" stroke={stroke} strokeWidth="3" />
            <ellipse cx="100" cy="108" rx="34" ry="26" fill="none" stroke={stroke} strokeWidth="2.6" />
            {/* Flat signet face */}
            <rect x="76" y="54" width="48" height="28" rx="8" fill={colorHex} stroke={stroke} strokeWidth="3" />
            <polygon points="100,60 112,68 100,76 88,68" fill={motif} opacity="0.85" />
          </g>
        );

      case 'mug':
        return (
          <g>
            <ellipse cx="96" cy="164" rx="44" ry="7" fill="rgba(0,0,0,0.1)" />
            {/* Handle */}
            <path d="M132 82 H150 C166 82 166 130 150 130 H132" fill="none" stroke={colorHex} strokeWidth="14" strokeLinecap="round" />
            <path d="M132 82 H150 C166 82 166 130 150 130 H132" fill="none" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
            {/* Cup body */}
            <rect x="52" y="60" width="84" height="98" rx="8" fill={colorHex} stroke={stroke} strokeWidth="3.2" />
            <ellipse cx="94" cy="60" rx="42" ry="8" fill={light ? '#E5E7EB' : '#262830'} stroke={stroke} strokeWidth="2.8" />
            {/* Bold ink seal */}
            <circle cx="94" cy="110" r="21" fill={accent} />
            <line x1="78" y1="110" x2="110" y2="110" stroke={motif} strokeWidth="3" />
          </g>
        );

      case 'thermal':
        return (
          <g>
            <ellipse cx="100" cy="172" rx="34" ry="6" fill="rgba(0,0,0,0.1)" />
            {/* Lid */}
            <rect x="66" y="42" width="68" height="18" rx="5" fill="#18181B" stroke={stroke} strokeWidth="2.8" />
            {/* Tapered body */}
            <polygon points="68,60 132,60 124,164 76,164" fill={colorHex} stroke={stroke} strokeWidth="3.2" strokeLinejoin="round" />
            <rect x="74" y="88" width="52" height="36" fill="none" stroke={motif} strokeWidth="2.2" opacity="0.55" />
            <circle cx="100" cy="106" r="9" fill={accent} />
          </g>
        );

      case 'keychain':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="30" ry="5" fill="rgba(0,0,0,0.09)" />
            {/* Split ring */}
            <circle cx="100" cy="52" r="20" fill="none" stroke={colorHex} strokeWidth="6" />
            <circle cx="100" cy="52" r="23" fill="none" stroke={stroke} strokeWidth="2.2" />
            {/* Link */}
            <rect x="96" y="72" width="8" height="16" rx="3" fill={stroke} />
            {/* Hilt & tsuba */}
            <rect x="86" y="88" width="28" height="10" rx="3" fill={colorHex} stroke={stroke} strokeWidth="2.6" />
            <rect x="91" y="98" width="18" height="60" rx="4" fill="#18181B" stroke={stroke} strokeWidth="2.6" />
            {[106, 118, 130, 142].map((y) => (
              <polygon key={y} points={`92,${y} 100,${y - 5} 108,${y} 100,${y + 5}`} fill={accent} opacity="0.9" />
            ))}
          </g>
        );

      case 'shoe':
        return (
          <g>
            <ellipse cx="102" cy="154" rx="68" ry="7" fill="rgba(0,0,0,0.1)" />
            {/* Upper high-top */}
            <path
              d="M42 128 L56 64 L96 74 L112 104 L164 118 C172 120 174 134 166 136 H42 Z"
              fill={colorHex}
              stroke={stroke}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {/* Chunky sole */}
            <rect x="38" y="132" width="132" height="18" rx="6" fill="#FFFFFF" stroke={stroke} strokeWidth="3" />
            <line x1="42" y1="142" x2="166" y2="142" stroke={stroke} strokeWidth="2" opacity="0.35" />
            {/* Laces */}
            {[84, 94, 104].map((y, i) => (
              <line key={y} x1={96 + i * 8} y1={y} x2={108 + i * 8} y2={y - 6} stroke={accent} strokeWidth="3" strokeLinecap="round" />
            ))}
          </g>
        );

      case 'deskmat':
        return (
          <g>
            <ellipse cx="100" cy="144" rx="76" ry="8" fill="rgba(0,0,0,0.1)" />
            <rect x="20" y="66" width="160" height="72" rx="8" fill={colorHex} stroke={stroke} strokeWidth="3.2" />
            <rect x="28" y="74" width="144" height="56" rx="4" fill="none" stroke={motif} strokeWidth="1.5" opacity="0.35" />
            {/* Minimal micro-grid & sun */}
            <circle cx="136" cy="102" r="18" fill={accent} opacity="0.9" />
            <line x1="36" y1="90" x2="100" y2="90" stroke={motif} strokeWidth="2.5" opacity="0.7" />
            <line x1="36" y1="102" x2="82" y2="102" stroke={motif} strokeWidth="1.8" opacity="0.45" />
            <line x1="36" y1="112" x2="92" y2="112" stroke={motif} strokeWidth="1.8" opacity="0.45" />
          </g>
        );

      case 'controlpad':
      default:
        return (
          <g>
            <ellipse cx="100" cy="154" rx="64" ry="7" fill="rgba(0,0,0,0.1)" />
            <rect x="34" y="48" width="132" height="100" rx="10" fill={colorHex} stroke={stroke} strokeWidth="3.2" />
            {/* Minimal torii gate motif */}
            <path d="M64 78 H136 M72 90 H128 M82 78 V130 M118 78 V130" stroke={motif} strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="100" cy="108" r="10" fill="none" stroke={motif} strokeWidth="2" opacity="0.55" />
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <rect width="200" height="200" fill="var(--am-subtle, #F6F6F7)" />
      {renderInner()}
    </svg>
  );
}
