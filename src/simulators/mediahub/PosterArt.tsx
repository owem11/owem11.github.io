import { Clapperboard } from 'lucide-react';
import type { MediaPoster, PosterMotif } from './data';
import type { MediaHubTheme } from './theme';

function MotifOverlay({ motif, accent }: { motif: PosterMotif; accent: string }) {
  return (
    <svg
      viewBox="0 0 100 140"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {motif === 'throne' && (
        <g opacity="0.55">
          <polygon points="50,18 68,54 32,54" fill={accent} opacity="0.22" />
          <polygon points="50,30 82,126 18,126" fill={accent} opacity="0.14" />
          <rect x="44" y="42" width="12" height="58" rx="3" fill="#06120F" opacity="0.7" />
          <line x1="16" y1="0" x2="50" y2="54" stroke={accent} strokeWidth="0.8" opacity="0.35" />
          <line x1="84" y1="0" x2="50" y2="54" stroke={accent} strokeWidth="0.8" opacity="0.35" />
          <circle cx="50" cy="48" r="18" stroke={accent} strokeWidth="1.4" fill="none" opacity="0.35" />
        </g>
      )}
      {motif === 'horizon' && (
        <g opacity="0.35">
          <circle cx="50" cy="54" r="22" fill={accent} opacity="0.45" />
          <path d="M0 92 Q28 76 50 88 T100 84 L100 140 L0 140 Z" fill="#0E0E13" opacity="0.65" />
          <line x1="0" y1="74" x2="100" y2="74" stroke={accent} strokeWidth="0.8" opacity="0.5" />
        </g>
      )}
      {motif === 'noir' && (
        <g opacity="0.3">
          <polygon points="0,0 44,0 24,140 0,140" fill="#000000" opacity="0.55" />
          <line x1="18" y1="0" x2="58" y2="140" stroke={accent} strokeWidth="1.6" />
          <circle cx="72" cy="40" r="20" stroke={accent} strokeWidth="1.2" fill="none" />
        </g>
      )}
      {motif === 'grid' && (
        <g opacity="0.24" stroke={accent} strokeWidth="1">
          <line x1="25" y1="0" x2="25" y2="140" />
          <line x1="50" y1="0" x2="50" y2="140" />
          <line x1="75" y1="0" x2="75" y2="140" />
          <line x1="0" y1="45" x2="100" y2="45" />
          <line x1="0" y1="90" x2="100" y2="90" />
        </g>
      )}
      {motif === 'circle' && (
        <g opacity="0.3">
          <circle cx="64" cy="42" r="28" fill={accent} opacity="0.35" />
          <circle cx="28" cy="96" r="18" stroke={accent} strokeWidth="1.6" fill="none" />
        </g>
      )}
      {motif === 'diagonal' && (
        <g opacity="0.28">
          <polygon points="10,0 48,0 18,140 -10,140" fill={accent} opacity="0.32" />
          <line x1="68" y1="0" x2="98" y2="140" stroke={accent} strokeWidth="2" />
        </g>
      )}
      {motif === 'bars' && (
        <g opacity="0.24" fill={accent}>
          <rect x="14" y="22" width="12" height="96" rx="2" opacity="0.35" />
          <rect x="34" y="38" width="10" height="80" rx="2" opacity="0.25" />
          <rect x="54" y="16" width="14" height="102" rx="2" opacity="0.3" />
          <rect x="76" y="48" width="10" height="70" rx="2" opacity="0.2" />
        </g>
      )}
      {motif === 'moon' && (
        <g opacity="0.38">
          <circle cx="52" cy="42" r="20" fill={accent} opacity="0.3" />
          <circle cx="60" cy="36" r="18" fill="#0E0E13" opacity="0.55" />
          <path d="M0 104 Q50 86 100 108 L100 140 L0 140 Z" fill="#09090D" opacity="0.6" />
        </g>
      )}
      {motif === 'diamond' && (
        <g opacity="0.32">
          <polygon points="50,18 82,62 50,106 18,62" stroke={accent} strokeWidth="2" fill="none" />
          <polygon points="50,34 68,62 50,90 32,62" fill={accent} opacity="0.22" />
        </g>
      )}
      {motif === 'rings' && (
        <g opacity="0.32" stroke={accent} fill="none">
          <circle cx="50" cy="60" r="14" strokeWidth="2" />
          <circle cx="50" cy="60" r="26" strokeWidth="1.2" opacity="0.6" />
          <circle cx="50" cy="60" r="38" strokeWidth="0.9" opacity="0.35" />
        </g>
      )}
      {motif === 'wave' && (
        <g opacity="0.34">
          <path d="M0 84 Q25 66 50 84 T100 84 L100 140 L0 140 Z" fill={accent} opacity="0.28" />
          <path d="M0 102 Q25 88 50 102 T100 102 L100 140 L0 140 Z" fill="#0D2234" opacity="0.6" />
        </g>
      )}
    </svg>
  );
}

interface PosterArtProps {
  poster: MediaPoster;
  theme?: MediaHubTheme;
  className?: string;
  compact?: boolean;
  hideTitle?: boolean;
}

export function PosterArt({
  poster,
  theme,
  className = '',
  compact = false,
  hideTitle = false,
}: PosterArtProps) {
  if (poster.placeholder) {
    const bgClass = theme ? theme.placeholderBg : 'bg-[#1B1A24]';
    const borderClass = theme ? theme.placeholderBorder : 'border-white/10';
    const iconColor = theme ? theme.placeholderIcon : 'text-[#9E9CAA]/70';
    const textColor = theme ? theme.placeholderText : 'text-[#C7C5D2]';
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden border px-1 text-center transition-colors duration-200 ${bgClass} ${borderClass} ${className}`}
      >
        <Clapperboard className={compact ? `h-3.5 w-3.5 ${iconColor}` : `h-5 w-5 ${iconColor}`} />
        {!hideTitle && (
          <span
            className={`mt-1 line-clamp-2 font-medium leading-tight ${textColor} ${
              compact ? 'text-[6.5px]' : 'text-[8px]'
            }`}
          >
            {poster.title}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ background: poster.gradient }}
    >
      <MotifOverlay motif={poster.motif} accent={poster.accent} />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
      {!hideTitle && (
        <div className="absolute inset-x-0 bottom-0 p-1.5">
          <p
            className={`line-clamp-2 font-display font-bold leading-[1.05] tracking-tight text-white drop-shadow ${
              compact ? 'text-[6.5px]' : 'text-[8.5px]'
            }`}
          >
            {poster.title}
          </p>
        </div>
      )}
    </div>
  );
}

export function MonogramAvatar({
  initials,
  color,
  size = 'md',
  className = '',
}: {
  initials: string;
  color: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeClass =
    size === 'xs'
      ? 'h-5 w-5 text-[8px]'
      : size === 'sm'
        ? 'h-7 w-7 text-[10px]'
        : size === 'lg'
          ? 'h-10 w-10 text-xs'
          : 'h-8 w-8 text-[11px]';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-white/15 font-display font-bold text-white shadow-inner ${sizeClass} ${className}`}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function BingusAvatar({
  size = 'md',
  className = '',
}: {
  size?: 'md' | 'lg';
  className?: string;
}) {
  const dim = size === 'lg' ? 'h-16 w-16' : 'h-11 w-11';
  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full border-2 border-[#0E0E13] bg-gradient-to-br from-[#3D3962] via-[#1C1B29] to-[#0B0A10] ring-1 ring-[#C4C1F5]/35 ${dim} ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="h-full w-full">
        <defs>
          <radialGradient id="bingusGlow" cx="50%" cy="40%" r="55%">
            <stop offset="0%" stopColor="#E6E4FF" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#B8B5E8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#121118" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="26" r="24" fill="url(#bingusGlow)" />
        <circle cx="32" cy="24" r="10" fill="#F2F1F6" opacity="0.9" />
        <path
          d="M14 58 C14 43 22 36 32 36 C42 36 50 43 50 58 Z"
          fill="#E2E0F5"
          opacity="0.88"
        />
        <circle cx="28" cy="23" r="1.4" fill="#181722" />
        <circle cx="36" cy="23" r="1.4" fill="#181722" />
      </svg>
    </div>
  );
}
