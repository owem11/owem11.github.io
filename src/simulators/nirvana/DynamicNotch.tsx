import type { CSSProperties } from 'react';
import {
  BatteryCharging,
  ChevronRight,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
} from 'lucide-react';
import {
  ACCENT,
  NOTCH_BACKDROPS,
  type BatteryState,
  type MediaSession,
  type NirvanaPalette,
  type NirvanaTheme,
  type NotchBackdrop,
  type NotchView,
} from './types';
import {
  BatteryRing,
  GreenSlider,
  MediaAppGlyph,
  NowPlayingCard,
} from './components';

export interface DynamicNotchProps {
  theme: NirvanaTheme;
  palette: NirvanaPalette;
  now: Date;
  notchView: NotchView;
  onNotchViewChange: (view: NotchView) => void;
  notchBackdrop: NotchBackdrop;
  onNotchBackdropChange: (style: NotchBackdrop) => void;
  battery: BatteryState;
  session: MediaSession;
  isPlaying: boolean;
  trackTime: number;
  shuffle: boolean;
  volume: number;
  onVolumeChange: (val: number) => void;
  onTogglePlay: () => void;
  onSeek: (sec: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleShuffle: () => void;
  onCycleSession: () => void;
}

function getNotchSurfaceStyle(style: NotchBackdrop, palette: NirvanaPalette): CSSProperties {
  const isDark = palette.isDark;
  switch (style) {
    case 'Solid':
      return {
        backgroundColor: isDark ? '#0B0C0F' : '#FFFFFF',
        borderColor: isDark ? '#2F3544' : '#CBD5E1',
        color: isDark ? '#FFFFFF' : '#111318',
        boxShadow: '0 22px 48px rgba(0,0,0,0.45)',
      };
    case 'Transparent':
      return {
        backgroundColor: isDark ? 'rgba(11,12,15,0.22)' : 'rgba(255,255,255,0.28)',
        borderColor: isDark ? 'rgba(255,255,255,0.24)' : 'rgba(17,19,24,0.2)',
        color: isDark ? '#FFFFFF' : '#111318',
        boxShadow: '0 12px 32px rgba(0,0,0,0.18)',
      };
    case 'Translucent':
      return {
        backgroundColor: isDark ? 'rgba(17,20,28,0.68)' : 'rgba(248,250,252,0.72)',
        borderColor: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(17,19,24,0.14)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        color: isDark ? '#FFFFFF' : '#111318',
        boxShadow: '0 20px 44px rgba(0,0,0,0.34)',
      };
    case 'Tint':
      return {
        backgroundColor: isDark ? 'rgba(12,48,30,0.74)' : 'rgba(220,247,230,0.78)',
        borderColor: 'rgba(22,198,91,0.52)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        color: isDark ? '#FFFFFF' : '#0B2415',
        boxShadow: '0 20px 46px rgba(22,198,91,0.18)',
      };
    case 'Glass':
    default:
      return {
        backgroundImage: isDark
          ? 'linear-gradient(135deg, rgba(255,255,255,0.16) 0%, rgba(17,24,39,0.52) 55%, rgba(22,198,91,0.12) 100%)'
          : 'linear-gradient(135deg, rgba(255,255,255,0.82) 0%, rgba(241,245,249,0.55) 58%, rgba(22,198,91,0.16) 100%)',
        borderColor: isDark ? 'rgba(255,255,255,0.30)' : 'rgba(255,255,255,0.85)',
        backdropFilter: 'blur(22px) saturate(160%)',
        WebkitBackdropFilter: 'blur(22px) saturate(160%)',
        color: isDark ? '#FFFFFF' : '#111318',
        boxShadow: isDark
          ? '0 24px 54px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.28)'
          : '0 24px 48px rgba(15,23,42,0.16), inset 0 1px 0 rgba(255,255,255,0.9)',
      };
  }
}

export function DynamicNotch(props: DynamicNotchProps) {
  const { palette, theme, notchView, notchBackdrop } = props;
  const surfaceStyle = getNotchSurfaceStyle(notchBackdrop, palette);

  // Rich abstract colorful wallpaper so all 5 backdrop styles read distinctly
  const wallpaper = palette.isDark
    ? 'radial-gradient(ellipse 46% 52% at 22% 28%, rgba(22,198,91,0.46), transparent 70%), radial-gradient(ellipse 48% 54% at 78% 24%, rgba(91,61,245,0.58), transparent 70%), radial-gradient(ellipse 52% 48% at 54% 78%, rgba(56,189,248,0.42), transparent 70%), linear-gradient(145deg, #090D16 0%, #111827 48%, #0A1618 100%)'
    : 'radial-gradient(ellipse 48% 54% at 20% 24%, rgba(22,198,91,0.36), transparent 70%), radial-gradient(ellipse 50% 56% at 80% 28%, rgba(91,61,245,0.34), transparent 70%), radial-gradient(ellipse 54% 48% at 50% 82%, rgba(56,189,248,0.40), transparent 70%), linear-gradient(145deg, #E2E8F0 0%, #F1F5F9 52%, #DCFCE7 100%)';

  const pillSubtleText = palette.isDark ? 'rgba(255,255,255,0.72)' : 'rgba(17,19,24,0.68)';

  return (
    <div
      onClick={() => {
        if (notchView !== 'collapsed') {
          props.onNotchViewChange('collapsed');
        }
      }}
      className="relative flex h-full min-h-0 flex-1 flex-col justify-between overflow-hidden px-4 pb-4 pt-5"
      style={{ background: wallpaper }}
    >
      {/* Top-center Dynamic Island / Notch anchor */}
      <div className="flex flex-1 flex-col items-center justify-start pt-1">
        <div
          onClick={(e) => e.stopPropagation()}
          style={surfaceStyle}
          className={`border transition-all duration-300 ease-out ${
            notchView === 'collapsed'
              ? 'w-full max-w-[330px] rounded-full px-3.5 py-2'
              : 'w-full max-w-[396px] rounded-2xl p-3'
          }`}
        >
          {notchView === 'collapsed' ? (
            <div className="flex items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => props.onNotchViewChange('media')}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                title="Expand Dynamic Notch"
              >
                <MediaAppGlyph app={props.session.app} size={15} />
                <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: ACCENT }} />
                <span className="truncate text-[12px] font-semibold">
                  {props.session.title}
                </span>
              </button>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={props.onPrev}
                  aria-label="Previous track"
                  className="cursor-pointer rounded p-1 hover:opacity-75"
                >
                  <SkipBack className="h-3.5 w-3.5 fill-current" />
                </button>
                <button
                  type="button"
                  onClick={props.onTogglePlay}
                  aria-label={props.isPlaying ? 'Pause' : 'Play'}
                  className="cursor-pointer rounded p-1 hover:opacity-75"
                >
                  {props.isPlaying ? (
                    <Pause className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={props.onNext}
                  aria-label="Next track"
                  className="cursor-pointer rounded p-1 hover:opacity-75"
                >
                  <SkipForward className="h-3.5 w-3.5 fill-current" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {/* Shared Header Bar */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => props.onNotchViewChange('media')}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left"
                >
                  <MediaAppGlyph app={props.session.app} size={14} />
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: ACCENT }} />
                  <span className="truncate text-[11px] font-semibold">
                    {props.session.title} — {props.session.artist}
                  </span>
                </button>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      props.onNotchViewChange(notchView === 'battery' ? 'media' : 'battery')
                    }
                    aria-pressed={notchView === 'battery'}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold transition-colors"
                    style={
                      notchView === 'battery'
                        ? { backgroundColor: ACCENT, borderColor: ACCENT, color: '#0B0C0F' }
                        : {
                            backgroundColor: palette.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(17,19,24,0.08)',
                            borderColor: palette.isDark ? 'rgba(255,255,255,0.2)' : 'rgba(17,19,24,0.15)',
                            color: palette.isDark ? '#FFFFFF' : '#111318',
                          }
                    }
                  >
                    <BatteryCharging className="h-3 w-3" />
                    {props.battery.left}%
                  </button>

                  <button
                    type="button"
                    onClick={props.onCycleSession}
                    title="Switch media session"
                    aria-label="Switch media session"
                    className="inline-flex h-5 w-6 cursor-pointer items-center justify-center rounded-md border transition-opacity hover:opacity-80"
                    style={{
                      backgroundColor: palette.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(17,19,24,0.08)',
                      borderColor: palette.isDark ? 'rgba(255,255,255,0.2)' : 'rgba(17,19,24,0.15)',
                    }}
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {notchView === 'media' ? (
                <>
                  <NowPlayingCard
                    session={props.session}
                    isPlaying={props.isPlaying}
                    trackTime={props.trackTime}
                    shuffle={props.shuffle}
                    showSessionSwitcher={false}
                    onTogglePlay={props.onTogglePlay}
                    onSeek={props.onSeek}
                    onPrev={props.onPrev}
                    onNext={props.onNext}
                    onToggleShuffle={props.onToggleShuffle}
                  />

                  <div className="flex items-center gap-2 px-1">
                    <Volume2 className="h-3.5 w-3.5 shrink-0" style={{ color: pillSubtleText }} />
                    <GreenSlider
                      value={props.volume}
                      min={0}
                      max={100}
                      step={1}
                      onChange={props.onVolumeChange}
                      ariaLabel="Notch volume"
                      isDark={palette.isDark}
                      className="flex-1"
                    />
                    <span className="w-8 text-right font-mono text-[10px] font-semibold tabular-nums">
                      {props.volume}%
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center gap-2.5 py-2">
                  <div className="grid w-full grid-cols-3 justify-items-center gap-2">
                    <BatteryRing
                      variant="left"
                      label="Left"
                      percent={props.battery.left}
                      theme={theme}
                      palette={palette}
                      size={80}
                    />
                    <BatteryRing
                      variant="case"
                      label="Case"
                      percent={props.battery.case}
                      charging={props.battery.caseCharging}
                      theme={theme}
                      palette={palette}
                      size={80}
                    />
                    <BatteryRing
                      variant="right"
                      label="Right"
                      percent={props.battery.right}
                      theme={theme}
                      palette={palette}
                      size={80}
                    />
                  </div>
                  <p className="font-mono text-[10px] font-medium" style={{ color: pillSubtleText }}>
                    Estimated runtime: <span style={{ color: ACCENT }}>{props.battery.eta}</span>
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <p
          className="mt-3 text-center font-mono text-[10px]"
          style={{ color: palette.isDark ? 'rgba(255,255,255,0.48)' : 'rgba(17,19,24,0.52)' }}
        >
          Click pill to expand · Click wallpaper outside notch to collapse
        </p>
      </div>

      {/* Bottom Compact Control Dock */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="mx-auto flex w-full max-w-[560px] flex-col items-center gap-2 rounded-2xl border p-2.5 backdrop-blur-md"
        style={{
          backgroundColor: palette.isDark ? 'rgba(11,12,15,0.72)' : 'rgba(255,255,255,0.78)',
          borderColor: palette.borderStrong,
        }}
      >
        {/* View State Toggle */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {([
            ['collapsed', 'Collapsed'],
            ['media', 'Opened Media'],
            ['battery', 'Battery Popover'],
          ] as const).map(([id, label]) => {
            const active = notchView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => props.onNotchViewChange(id)}
                className="cursor-pointer rounded-lg border px-2.5 py-1 text-[10px] font-bold transition-colors"
                style={
                  active
                    ? { backgroundColor: ACCENT, borderColor: ACCENT, color: '#0B0C0F' }
                    : { backgroundColor: palette.card, borderColor: palette.border, color: palette.text }
                }
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* 5 Backdrop Style Pills */}
        <div className="flex flex-wrap items-center justify-center gap-1">
          {NOTCH_BACKDROPS.map((style) => {
            const active = notchBackdrop === style;
            return (
              <button
                key={style}
                type="button"
                onClick={() => props.onNotchBackdropChange(style)}
                className="cursor-pointer rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors"
                style={
                  active
                    ? { backgroundColor: palette.accentTint, borderColor: ACCENT, color: ACCENT }
                    : { backgroundColor: 'transparent', borderColor: palette.border, color: palette.muted }
                }
              >
                {style}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
