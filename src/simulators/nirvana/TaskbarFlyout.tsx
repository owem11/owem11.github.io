import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Pin,
  Search,
  Volume2,
  Wifi,
} from 'lucide-react';
import {
  ACCENT,
  DEVICE_NAME,
  OUTPUT_DEVICES,
  type BaseListeningMode,
  type BatteryState,
  type MediaSession,
  type NirvanaPalette,
  type NirvanaTheme,
  type SoundPersonalisation,
} from './types';
import {
  BatteryRing,
  EarbudArtwork,
  GreenSlider,
  NowPlayingCard,
  ToggleSwitch,
} from './components';

export interface TaskbarFlyoutProps {
  theme: NirvanaTheme;
  palette: NirvanaPalette;
  now: Date;
  battery: BatteryState;
  baseMode: BaseListeningMode;
  speakThru: boolean;
  onToggleSpeakThru: (next?: boolean) => void;
  onSelectBaseMode: (mode: BaseListeningMode, source?: string) => void;
  soundPersonalisation: SoundPersonalisation;
  onPersonalisationChange: (val: SoundPersonalisation) => void;
  volume: number;
  onVolumeChange: (val: number) => void;
  outputDevice: string;
  onOutputDeviceChange: (device: string) => void;
  session: MediaSession;
  isPlaying: boolean;
  trackTime: number;
  shuffle: boolean;
  onTogglePlay: () => void;
  onSeek: (sec: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleShuffle: () => void;
  onCycleSession: () => void;
  onOpenSoundSettings: () => void;
  onOpenFullApp: () => void;
  onToast: (msg: string) => void;
}

export function TaskbarFlyout(props: TaskbarFlyoutProps) {
  const { palette, theme } = props;
  const [pinned, setPinned] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dropdownOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [dropdownOpen]);

  const wallpaperBg = palette.isDark
    ? 'radial-gradient(ellipse 68% 58% at 62% 28%, rgba(56,189,248,0.22), transparent 68%), radial-gradient(ellipse 56% 52% at 24% 72%, rgba(91,61,245,0.26), transparent 68%), linear-gradient(135deg, #070A12 0%, #0D1426 52%, #090C14 100%)'
    : 'radial-gradient(ellipse 68% 58% at 64% 26%, rgba(56,189,248,0.30), transparent 68%), radial-gradient(ellipse 52% 48% at 26% 74%, rgba(22,198,91,0.16), transparent 68%), linear-gradient(135deg, #DCE6F5 0%, #EEF2F8 52%, #E3EAF4 100%)';

  return (
    <div
      className="relative flex h-full min-h-0 flex-1 flex-col overflow-hidden"
      style={{ background: wallpaperBg }}
    >
      {/* Scrollable centered flyout stage so shorter viewports never clip */}
      <div
        className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-3 py-3 sm:py-4"
        data-lenis-prevent
      >
        <div
          className="flex w-full max-w-[330px] flex-col gap-2.5 rounded-2xl border p-3.5 shadow-2xl"
          style={{
            backgroundColor: palette.chrome,
            borderColor: palette.borderStrong,
            color: palette.text,
          }}
        >
          {/* 1. Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                style={{ backgroundColor: palette.card, borderColor: palette.border }}
              >
                <EarbudArtwork variant="trio" theme={theme} className="h-7 w-8" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[12px] font-bold leading-tight">{DEVICE_NAME}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[10px]" style={{ color: palette.muted }}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: palette.demoDot }} />
                  Demo Mode
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setPinned((p) => !p);
                props.onToast(!pinned ? 'Flyout pinned' : 'Flyout unpinned');
              }}
              aria-pressed={pinned}
              title="Pin flyout"
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors"
              style={
                pinned
                  ? { backgroundColor: palette.accentTint, borderColor: ACCENT, color: ACCENT }
                  : { backgroundColor: palette.card, borderColor: palette.border, color: palette.muted }
              }
            >
              <Pin className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* 2. Battery card */}
          <div
            className="grid grid-cols-3 justify-items-center gap-1 rounded-xl border px-2 py-2.5"
            style={{ backgroundColor: palette.card, borderColor: palette.border }}
          >
            <BatteryRing
              variant="left"
              label="Left"
              percent={props.battery.left}
              theme={theme}
              palette={palette}
              size={68}
            />
            <BatteryRing
              variant="case"
              label="Case"
              percent={props.battery.case}
              charging={props.battery.caseCharging}
              theme={theme}
              palette={palette}
              size={68}
            />
            <BatteryRing
              variant="right"
              label="Right"
              percent={props.battery.right}
              theme={theme}
              palette={palette}
              size={68}
            />
          </div>

          {/* 3. Now Playing card with [>] session switcher */}
          <NowPlayingCard
            session={props.session}
            isPlaying={props.isPlaying}
            trackTime={props.trackTime}
            shuffle={props.shuffle}
            showSessionSwitcher={true}
            onTogglePlay={props.onTogglePlay}
            onSeek={props.onSeek}
            onPrev={props.onPrev}
            onNext={props.onNext}
            onToggleShuffle={props.onToggleShuffle}
            onCycleSession={props.onCycleSession}
          />

          {/* 4. SpeakThru card */}
          <div
            className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2"
            style={{
              backgroundColor: props.speakThru ? palette.accentTint : palette.card,
              borderColor: props.speakThru ? ACCENT : palette.border,
            }}
          >
            <div>
              <p className="text-[12px] font-bold leading-tight">SpeakThru</p>
              <p className="text-[10px]" style={{ color: palette.muted }}>
                Off returns to previous mode
              </p>
            </div>
            <ToggleSwitch
              checked={props.speakThru}
              onChange={(next) => props.onToggleSpeakThru(next)}
              label="Toggle SpeakThru"
              palette={palette}
            />
          </div>

          {/* 5. Row 1: Normal | ANC | Ambient */}
          <div className="grid grid-cols-3 gap-1.5">
            {([
              ['normal', 'Normal'],
              ['anc', 'ANC'],
              ['ambient', 'Ambient'],
            ] as const).map(([id, label]) => {
              const active = !props.speakThru && props.baseMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => props.onSelectBaseMode(id, 'Flyout mode button')}
                  className="cursor-pointer rounded-lg border py-1.5 text-[11px] font-semibold transition-colors"
                  style={
                    active
                      ? { backgroundColor: palette.accentTint, borderColor: ACCENT, color: ACCENT }
                      : { backgroundColor: palette.card, borderColor: palette.border, color: palette.text }
                  }
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* 6. Row 2: Softer | Recommended | Richer */}
          <div className="grid grid-cols-3 gap-1.5">
            {([
              ['softer', 'Softer'],
              ['recommended', 'Recommended'],
              ['richer', 'Richer'],
            ] as const).map(([id, label]) => {
              const active = props.soundPersonalisation === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => props.onPersonalisationChange(id)}
                  className="cursor-pointer rounded-lg border py-1.5 text-[10px] font-bold transition-colors"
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

          {/* 7. Volume & Output card (STRICTLY click-only dropdown, NO onWheel) */}
          <div
            className="flex flex-col gap-2 rounded-xl border px-3 py-2.5"
            style={{ backgroundColor: palette.card, borderColor: palette.border }}
          >
            <div className="flex items-center gap-2">
              <Volume2 className="h-3.5 w-3.5 shrink-0" style={{ color: palette.muted }} />
              <GreenSlider
                value={props.volume}
                min={0}
                max={100}
                step={1}
                onChange={props.onVolumeChange}
                ariaLabel="Output volume"
                isDark={palette.isDark}
                className="flex-1"
              />
              <span className="w-8 text-right font-mono text-[10px] font-semibold tabular-nums">
                {props.volume}%
              </span>
            </div>

            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((open) => !open)}
                aria-expanded={dropdownOpen}
                aria-haspopup="listbox"
                className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-medium"
                style={{
                  backgroundColor: palette.controlBg,
                  borderColor: palette.controlBorder,
                  color: palette.text,
                }}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <Check className="h-3 w-3 shrink-0" style={{ color: ACCENT }} />
                  <span className="truncate">{props.outputDevice}</span>
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
                  style={{ color: palette.muted }}
                />
              </button>

              {dropdownOpen && (
                <div
                  role="listbox"
                  aria-label="Audio output devices"
                  className="absolute bottom-full left-0 right-0 z-30 mb-1.5 overflow-hidden rounded-lg border p-1 shadow-xl"
                  style={{
                    backgroundColor: palette.card,
                    borderColor: palette.borderStrong,
                  }}
                >
                  {OUTPUT_DEVICES.map((device) => {
                    const selected = device === props.outputDevice;
                    return (
                      <button
                        key={device}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          props.onOutputDeviceChange(device);
                          setDropdownOpen(false);
                        }}
                        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[11px] transition-colors"
                        style={
                          selected
                            ? { backgroundColor: palette.accentTint, color: ACCENT, fontWeight: 600 }
                            : { color: palette.text }
                        }
                      >
                        <span className="truncate">{device}</span>
                        {selected && <Check className="h-3 w-3 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 8. Bottom action buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={props.onOpenSoundSettings}
              className="cursor-pointer rounded-lg border py-2 text-[11px] font-semibold transition-opacity hover:opacity-85"
              style={{
                backgroundColor: palette.controlBg,
                borderColor: palette.controlBorder,
                color: palette.text,
              }}
            >
              Sound Settings
            </button>
            <button
              type="button"
              onClick={props.onOpenFullApp}
              className="cursor-pointer rounded-lg py-2 text-[11px] font-bold text-[#0B0C0F] transition-opacity hover:opacity-90"
              style={{ backgroundColor: ACCENT }}
            >
              Open Full App
            </button>
          </div>
        </div>
      </div>

      {/* Tiny decorative Windows 11 taskbar strip peeking at the bottom */}
      <div
        className="flex h-10 shrink-0 items-center justify-between border-t px-4 backdrop-blur-md"
        style={{
          backgroundColor: palette.isDark ? 'rgba(11,12,15,0.82)' : 'rgba(241,243,246,0.88)',
          borderColor: palette.border,
          color: palette.isDark ? '#E5E7EB' : '#111318',
        }}
      >
        <span className="font-mono text-[9px] opacity-75">24°C Clear</span>
        <div className="flex items-center gap-3" aria-hidden="true">
          <span className="grid h-4 w-4 grid-cols-2 gap-[1.5px]">
            <span className="rounded-[1px] bg-[#38BDF8]" />
            <span className="rounded-[1px] bg-[#38BDF8]" />
            <span className="rounded-[1px] bg-[#0284C7]" />
            <span className="rounded-[1px] bg-[#0284C7]" />
          </span>
          <Search className="h-3.5 w-3.5 opacity-75" />
          <span className="h-3.5 w-3.5 rounded-[3px]" style={{ backgroundColor: ACCENT }} />
        </div>
        <div className="flex items-center gap-2.5">
          <Wifi className="h-3 w-3 opacity-80" aria-hidden="true" />
          <Volume2 className="h-3 w-3 opacity-80" aria-hidden="true" />
          <div className="flex flex-col items-end font-mono text-[9px] leading-[1.15] tabular-nums">
            <span className="font-semibold">
              {props.now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
            </span>
            <span className="opacity-75">
              {props.now.toLocaleDateString()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
