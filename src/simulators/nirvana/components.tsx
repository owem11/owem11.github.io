import {
  ChevronRight,
  Pause,
  Play,
  Shuffle,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import {
  ACCENT,
  formatTime,
  type MediaSession,
  type NirvanaPalette,
  type NirvanaTheme,
} from './types';

function earbudColors(theme: NirvanaTheme) {
  if (theme === 'dark') {
    return {
      body: '#2C313B',
      bodyDark: '#171A21',
      highlight: '#525A6A',
      tip: '#101218',
      caseOuter: '#2A2F39',
      caseLid: '#373D4A',
      caseLine: '#15181F',
      stroke: '#0C0E13',
      led: ACCENT,
    };
  }
  return {
    body: '#F4F6FA',
    bodyDark: '#CFD5E0',
    highlight: '#FFFFFF',
    tip: '#BCC3D1',
    caseOuter: '#ECEFF5',
    caseLid: '#FFFFFF',
    caseLine: '#C6CDD9',
    stroke: '#9AA3B5',
    led: ACCENT,
  };
}

/**
 * Clean inline SVG artwork styled after boAt Nirvana Lucid earbuds & case.
 */
export function EarbudArtwork({
  variant,
  theme,
  className = 'w-10 h-10',
}: {
  variant: 'left' | 'right' | 'case' | 'trio';
  theme: NirvanaTheme;
  className?: string;
}) {
  const c = earbudColors(theme);

  if (variant === 'left') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <g transform="translate(8,6)">
          {/* Stem */}
          <rect x="18" y="24" width="9" height="27" rx="4.5" fill={c.body} stroke={c.stroke} strokeWidth="1.6" />
          <rect x="20" y="26" width="2.5" height="21" rx="1.2" fill={c.highlight} opacity="0.55" />
          {/* Head */}
          <ellipse cx="26" cy="20" rx="12" ry="10.5" fill={c.body} stroke={c.stroke} strokeWidth="1.6" />
          <ellipse cx="23" cy="16" rx="5.5" ry="3.5" fill={c.highlight} opacity="0.45" />
          {/* Silicone tip */}
          <ellipse cx="37" cy="22" rx="6" ry="5" transform="rotate(-14 37 22)" fill={c.tip} stroke={c.stroke} strokeWidth="1.4" />
          {/* Accent badge dot */}
          <circle cx="22.5" cy="30" r="1.4" fill={c.highlight} opacity="0.7" />
        </g>
      </svg>
    );
  }

  if (variant === 'right') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <g transform="translate(56,6) scale(-1,1)">
          {/* Stem */}
          <rect x="18" y="24" width="9" height="27" rx="4.5" fill={c.body} stroke={c.stroke} strokeWidth="1.6" />
          <rect x="20" y="26" width="2.5" height="21" rx="1.2" fill={c.highlight} opacity="0.55" />
          {/* Head */}
          <ellipse cx="26" cy="20" rx="12" ry="10.5" fill={c.body} stroke={c.stroke} strokeWidth="1.6" />
          <ellipse cx="23" cy="16" rx="5.5" ry="3.5" fill={c.highlight} opacity="0.45" />
          {/* Silicone tip */}
          <ellipse cx="37" cy="22" rx="6" ry="5" transform="rotate(-14 37 22)" fill={c.tip} stroke={c.stroke} strokeWidth="1.4" />
          <circle cx="22.5" cy="30" r="1.4" fill={c.highlight} opacity="0.7" />
        </g>
      </svg>
    );
  }

  if (variant === 'case') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {/* Charging Case */}
        <rect x="10" y="16" width="44" height="36" rx="12" fill={c.caseOuter} stroke={c.stroke} strokeWidth="1.7" />
        {/* Lid cap */}
        <path
          d="M11 26 C11 19 16 16 22 16 H42 C48 16 53 19 53 26 V28 H11 Z"
          fill={c.caseLid}
          stroke={c.stroke}
          strokeWidth="1.2"
        />
        {/* Lid seam */}
        <line x1="11" y1="28" x2="53" y2="28" stroke={c.caseLine} strokeWidth="1.8" />
        {/* Front highlight */}
        <rect x="16" y="19" width="18" height="3.5" rx="1.8" fill={c.highlight} opacity="0.55" />
        {/* Center hinge notch & LED */}
        <rect x="26" y="27" width="12" height="2.4" rx="1.2" fill={c.bodyDark} />
        <circle cx="32" cy="36" r="2.2" fill={c.led} />
      </svg>
    );
  }

  // Trio: charging case with left & right earbuds peeking beside it
  return (
    <svg viewBox="0 0 80 64" className={className} aria-hidden="true">
      {/* Left bud */}
      <g transform="translate(-4,11) scale(0.76)">
        <rect x="17" y="24" width="8.5" height="26" rx="4.2" fill={c.body} stroke={c.stroke} strokeWidth="1.8" />
        <ellipse cx="24" cy="19" rx="11" ry="9.5" fill={c.body} stroke={c.stroke} strokeWidth="1.8" />
        <ellipse cx="34" cy="21" rx="5" ry="4.5" fill={c.tip} stroke={c.stroke} strokeWidth="1.4" />
        <ellipse cx="21" cy="15.5" rx="4.5" ry="2.8" fill={c.highlight} opacity="0.5" />
      </g>
      {/* Right bud */}
      <g transform="translate(84,11) scale(-0.76,0.76)">
        <rect x="17" y="24" width="8.5" height="26" rx="4.2" fill={c.body} stroke={c.stroke} strokeWidth="1.8" />
        <ellipse cx="24" cy="19" rx="11" ry="9.5" fill={c.body} stroke={c.stroke} strokeWidth="1.8" />
        <ellipse cx="34" cy="21" rx="5" ry="4.5" fill={c.tip} stroke={c.stroke} strokeWidth="1.4" />
        <ellipse cx="21" cy="15.5" rx="4.5" ry="2.8" fill={c.highlight} opacity="0.5" />
      </g>
      {/* Center case slightly in front */}
      <g transform="translate(15,12) scale(0.78)">
        <rect x="10" y="16" width="44" height="36" rx="12" fill={c.caseOuter} stroke={c.stroke} strokeWidth="2" />
        <path
          d="M11 26 C11 19 16 16 22 16 H42 C48 16 53 19 53 26 V28 H11 Z"
          fill={c.caseLid}
          stroke={c.stroke}
          strokeWidth="1.3"
        />
        <line x1="11" y1="28" x2="53" y2="28" stroke={c.caseLine} strokeWidth="2" />
        <rect x="16" y="19" width="16" height="3" rx="1.5" fill={c.highlight} opacity="0.6" />
        <circle cx="32" cy="36" r="2.4" fill={c.led} />
      </g>
    </svg>
  );
}

/**
 * Circular #16C65B battery progress ring with 12 o'clock badge gap matching the real app.
 */
export function BatteryRing({
  variant,
  label,
  percent,
  charging = false,
  theme,
  palette,
  size = 92,
}: {
  variant: 'left' | 'right' | 'case';
  label: string;
  percent: number;
  charging?: boolean;
  theme: NirvanaTheme;
  palette: NirvanaPalette;
  size?: number;
}) {
  const strokeWidth = size >= 110 ? 8 : size <= 76 ? 5.5 : 6.5;
  const badgeR = size >= 110 ? 11.5 : size <= 76 ? 8 : 9.5;
  const radius = size / 2 - strokeWidth - 5;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * radius;

  // Leave a crisp visual gap at 12 o'clock centered behind the green icon badge
  const gapAngleDeg = size <= 76 ? 40 : 34;
  const maxArc = circumference * ((360 - gapAngleDeg) / 360);
  const clampedPct = Math.max(0, Math.min(100, percent));
  const fillLen = (clampedPct / 100) * maxArc;
  const startRotation = -90 + gapAngleDeg / 2;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full" aria-hidden="true">
          {/* Empty track */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={palette.ringTrack}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${maxArc} ${circumference}`}
            transform={`rotate(${startRotation} ${cx} ${cy})`}
          />
          {/* Emerald progress arc */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={ACCENT}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${fillLen} ${circumference}`}
            transform={`rotate(${startRotation} ${cx} ${cy})`}
            style={{ transition: 'stroke-dasharray 0.35s ease' }}
          />
          {/* 12 o'clock solid green badge */}
          <circle
            cx={cx}
            cy={cy - radius}
            r={badgeR}
            fill={ACCENT}
            stroke={palette.card}
            strokeWidth={2}
          />
          {charging ? (
            <path
              d={`M ${cx + 0.8} ${cy - radius - badgeR * 0.56} L ${cx - badgeR * 0.36} ${cy - radius + 0.7} H ${cx - 0.1} L ${cx - 0.9} ${cy - radius + badgeR * 0.56} L ${cx + badgeR * 0.38} ${cy - radius - 0.7} H ${cx + 0.1} Z`}
              fill="#0B0C0F"
            />
          ) : (
            <g>
              <rect
                x={cx - badgeR * 0.44}
                y={cy - radius - badgeR * 0.28}
                width={badgeR * 0.76}
                height={badgeR * 0.56}
                rx={1.2}
                fill="#0B0C0F"
              />
              <rect
                x={cx + badgeR * 0.34}
                y={cy - radius - badgeR * 0.13}
                width={badgeR * 0.15}
                height={badgeR * 0.26}
                rx={0.5}
                fill="#0B0C0F"
              />
              <rect
                x={cx - badgeR * 0.3}
                y={cy - radius - badgeR * 0.14}
                width={badgeR * 0.44}
                height={badgeR * 0.28}
                rx={0.4}
                fill={ACCENT}
              />
            </g>
          )}
        </svg>

        {/* Centered earbud / case SVG */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center pt-1">
          <EarbudArtwork
            variant={variant}
            theme={theme}
            className={
              size >= 110
                ? 'h-16 w-16'
                : size <= 76
                  ? 'h-9 w-9'
                  : 'h-11 w-11'
            }
          />
        </div>
      </div>

      <span
        className={`font-semibold tracking-tight ${size <= 76 ? 'text-[11px]' : 'text-xs'}`}
        style={{ color: palette.text }}
      >
        {label}: {clampedPct}%
      </span>
    </div>
  );
}

/**
 * Sleek pill toggle matching the real Nirvana Lucid Control app.
 */
export function ToggleSwitch({
  checked,
  onChange,
  label,
  palette,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  palette: NirvanaPalette;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors"
      style={{
        backgroundColor: checked ? ACCENT : palette.controlBg,
        borderColor: checked ? ACCENT : palette.controlBorder,
      }}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 ${
          checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  );
}

/**
 * Styled emerald range slider with white circular thumb.
 */
export function GreenSlider({
  value,
  min,
  max,
  step = 1,
  onChange,
  ariaLabel,
  isDark = true,
  className = '',
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (val: number) => void;
  ariaLabel: string;
  isDark?: boolean;
  className?: string;
}) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  const trackEmpty = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(17,19,24,0.14)';

  return (
    <div className={`relative flex h-5 items-center ${className}`}>
      <div
        className="pointer-events-none h-1.5 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: trackEmpty }}
      >
        <div
          className="h-full rounded-full"
          style={{ width: `${pct}%`, backgroundColor: ACCENT }}
        />
      </div>
      <div
        className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-white shadow"
        style={{
          left: `${pct}%`,
          border: isDark ? '1.5px solid #111318' : `1.5px solid ${ACCENT}`,
        }}
      />
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </div>
  );
}

export function MediaAppGlyph({ app, size = 14 }: { app: MediaSession['app']; size?: number }) {
  if (app === 'SPOTIFY') {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
        <circle cx="12" cy="12" r="11" fill={ACCENT} />
        <path d="M6.8 9.2C10.5 8.1 14.3 8.4 17.4 10" fill="none" stroke="#0B0C0F" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M7.6 12.6C10.6 11.7 13.8 11.9 16.4 13.3" fill="none" stroke="#0B0C0F" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M8.4 15.8C10.7 15.1 13.2 15.3 15.2 16.4" fill="none" stroke="#0B0C0F" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (app === 'YOUTUBE') {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
        <rect x="1.5" y="4.5" width="21" height="15" rx="4.5" fill="#EF4444" />
        <polygon points="10,8.5 16,12 10,15.5" fill="#FFFFFF" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#38BDF8" />
      <circle cx="12" cy="12" r="4.5" fill="#FFFFFF" />
      <circle cx="12" cy="12" r="3" fill="#0284C7" />
    </svg>
  );
}

/**
 * Full-bleed dark Spotify-style Now Playing card used inside Taskbar Flyout and Dynamic Notch.
 */
export function NowPlayingCard({
  session,
  isPlaying,
  trackTime,
  shuffle,
  showSessionSwitcher = false,
  onTogglePlay,
  onSeek,
  onPrev,
  onNext,
  onToggleShuffle,
  onCycleSession,
}: {
  session: MediaSession;
  isPlaying: boolean;
  trackTime: number;
  shuffle: boolean;
  showSessionSwitcher?: boolean;
  onTogglePlay: () => void;
  onSeek: (sec: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleShuffle: () => void;
  onCycleSession?: () => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#1A130F] px-3.5 py-3 text-white shadow-inner">
      {/* Pure CSS/SVG album-art placeholder: scanlines + soft burnt-orange circle + gold ring + play triangle */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(circle at 68% 50%, ${session.accentHue}B8 0%, ${session.accentHue}45 34%, transparent 66%), repeating-linear-gradient(to bottom, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, rgba(0,0,0,0.18) 2px, rgba(0,0,0,0.18) 4px)`,
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-50"
        aria-hidden="true"
      >
        <svg viewBox="0 0 120 120" className="h-24 w-24">
          <circle cx="60" cy="60" r="38" fill="none" stroke={session.ringColor} strokeWidth="2.5" opacity="0.65" />
          <polygon points="52,44 78,60 52,76" fill="#E5E7EB" opacity="0.55" />
        </svg>
      </div>
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/45"
        aria-hidden="true"
      />

      {/* Content */}
      <div className="relative z-10 flex flex-col gap-2.5">
        {/* Top row */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5">
            <MediaAppGlyph app={session.app} size={13} />
            <span className="font-mono text-[10px] font-bold tracking-[0.12em] text-white/90">
              {session.app}
            </span>
          </div>

          {showSessionSwitcher && onCycleSession && (
            <button
              type="button"
              onClick={onCycleSession}
              title="Switch media session"
              aria-label="Switch media session"
              className="inline-flex h-5 w-6 cursor-pointer items-center justify-center rounded-md border border-white/20 bg-black/35 text-white/85 transition-colors hover:bg-white/15"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Middle row: Track info + Play/Pause button */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold leading-snug text-white">
              {session.title}
            </p>
            <p className="truncate text-[11px] text-white/70">{session.artist}</p>
          </div>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause playback' : 'Start playback'}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#E9EDF5] text-[#111318] shadow transition-transform hover:scale-105 active:scale-95"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 translate-x-[1px] fill-current" />
            )}
          </button>
        </div>

        {/* Bottom row: Prev + time + green seek bar + duration + Next + Shuffle */}
        <div className="flex items-center gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous track"
            className="cursor-pointer rounded p-0.5 text-white/80 hover:text-white"
          >
            <SkipBack className="h-3.5 w-3.5 fill-current" />
          </button>

          <span className="w-7 text-right font-mono text-[9px] tabular-nums text-white/75">
            {formatTime(trackTime)}
          </span>

          <GreenSlider
            value={trackTime}
            min={0}
            max={session.duration}
            step={1}
            onChange={onSeek}
            ariaLabel="Track progress"
            isDark={true}
            className="flex-1"
          />

          <span className="w-7 font-mono text-[9px] tabular-nums text-white/75">
            {formatTime(session.duration)}
          </span>

          <button
            type="button"
            onClick={onNext}
            aria-label="Next track"
            className="cursor-pointer rounded p-0.5 text-white/80 hover:text-white"
          >
            <SkipForward className="h-3.5 w-3.5 fill-current" />
          </button>

          <button
            type="button"
            onClick={onToggleShuffle}
            aria-pressed={shuffle}
            aria-label="Toggle shuffle"
            className="cursor-pointer rounded p-0.5 transition-colors"
            style={{ color: shuffle ? ACCENT : 'rgba(255,255,255,0.45)' }}
          >
            <Shuffle className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
