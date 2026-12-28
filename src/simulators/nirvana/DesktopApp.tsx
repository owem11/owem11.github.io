import { useMemo, useRef, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FolderOpen,
  Headphones,
  LayoutGrid,
  Minus,
  Moon,
  Pin,
  RefreshCw,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Square,
  Sun,
  Terminal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ACCENT,
  DEVICE_NAME,
  EQ_LABELS,
  MAC_DISPLAY,
  NOTCH_BACKDROPS,
  buildEqualizerApoText,
  formatDb,
  type AppEqRule,
  type BaseListeningMode,
  type BatteryState,
  type EqPreset,
  type EqSlot,
  type HistoryRange,
  type NirvanaPalette,
  type NirvanaTab,
  type NirvanaTheme,
  type NotchBackdrop,
  type PacketLogEntry,
  type RingView,
  type SoundPersonalisation,
} from './types';
import { BatteryRing, EarbudArtwork, GreenSlider, ToggleSwitch } from './components';

export interface DesktopAppProps {
  theme: NirvanaTheme;
  palette: NirvanaPalette;
  now: Date;
  activeTab: NirvanaTab;
  onTabChange: (tab: NirvanaTab) => void;
  onThemeChange: (theme: NirvanaTheme) => void;
  onOpenFlyout: () => void;
  ringView: RingView;
  onRingViewChange: (view: RingView) => void;
  battery: BatteryState;
  baseMode: BaseListeningMode;
  speakThru: boolean;
  onToggleSpeakThru: (next?: boolean) => void;
  onSelectBaseMode: (mode: BaseListeningMode, source?: string) => void;
  onCycleNextHexMode: () => void;
  onPollMode: () => void;
  onPollBattery: () => void;
  onReconnect: () => void;
  onClearLog: () => void;
  soundPersonalisation: SoundPersonalisation;
  onPersonalisationChange: (val: SoundPersonalisation) => void;
  personalisationIntensity: number;
  onIntensityChange: (val: number) => void;
  eqEnabled: boolean;
  onToggleEqEnabled: (next: boolean) => void;
  eqPreset: string;
  allPresets: EqPreset[];
  onSelectPreset: (name: string) => void;
  onSavePreset: (name: string) => void;
  onDeletePreset: (name: string) => void;
  eqBands: number[];
  onBandChange: (index: number, value: number) => void;
  eqSlot: EqSlot;
  onToggleEqSlot: () => void;
  onResetFlat: () => void;
  preamp: number;
  onPreampChange: (val: number) => void;
  bassWarmth: number;
  onBassWarmthChange: (val: number) => void;
  appRules: AppEqRule[];
  appRulesEnabled: boolean;
  onToggleAppRulesEnabled: (next: boolean) => void;
  onToggleAppRule: (id: string) => void;
  notchBackdrop: NotchBackdrop;
  onNotchBackdropChange: (style: NotchBackdrop) => void;
  packetLog: PacketLogEntry[];
  onToast: (msg: string) => void;
}

const HISTORY_DATA: Record<HistoryRange, number[]> = {
  '2h': [94, 92, 91, 89, 88, 86, 85, 84],
  today: [100, 96, 94, 91, 89, 86, 85, 84],
  '7d': [100, 92, 78, 98, 84, 90, 86, 84],
};

function buildSplinePath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export function DesktopApp(props: DesktopAppProps) {
  const { palette, theme, activeTab } = props;
  const [pinned, setPinned] = useState(false);
  const [historyRange, setHistoryRange] = useState<HistoryRange>('today');
  const [historyCleared, setHistoryCleared] = useState(false);
  const [heroTarget, setHeroTarget] = useState<'left' | 'case' | 'right'>('left');
  const [showAppRules, setShowAppRules] = useState(false);
  const [showPersonaliseCard, setShowPersonaliseCard] = useState(true);
  const [personaliseEnabled, setPersonaliseEnabled] = useState(true);
  const [apoLinked, setApoLinked] = useState(false);
  const eqStageRef = useRef<HTMLDivElement>(null);

  const navItems: Array<{ id: NirvanaTab; label: string; icon: typeof LayoutGrid }> = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'modes', label: 'Modes', icon: Headphones },
    { id: 'eq', label: 'Sound EQ', icon: Sliders },
    { id: 'personalise', label: 'Personalise', icon: Sparkles },
    { id: 'protocol', label: 'Protocol Lab', icon: Terminal },
  ];

  const activeModeLabel = props.speakThru
    ? 'SpeakThru'
    : props.baseMode === 'anc'
      ? 'ANC'
      : props.baseMode === 'ambient'
        ? 'Ambient'
        : 'Normal';

  const currentPresetObj = props.allPresets.find((p) => p.name === props.eqPreset);
  const isCustomPreset = Boolean(currentPresetObj && !currentPresetObj.builtIn);

  const splineSvg = useMemo(() => {
    const w = 1000;
    const h = 156;
    const pts = props.eqBands.map((db, idx) => ({
      x: ((idx + 0.5) / 10) * w,
      y: h / 2 - (db / 12) * (h / 2 - 12),
    }));
    const linePath = buildSplinePath(pts);
    const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(2)} ${h / 2} L ${pts[0].x.toFixed(2)} ${h / 2} Z`;
    return { w, h, pts, linePath, areaPath };
  }, [props.eqBands]);

  const historyPath = useMemo(() => {
    const series = historyCleared ? [props.battery.left, props.battery.left] : HISTORY_DATA[historyRange];
    const w = 520;
    const h = 68;
    const pts = series.map((val, i) => ({
      x: 10 + (i / Math.max(1, series.length - 1)) * (w - 20),
      y: h - 10 - ((val - 60) / 45) * (h - 20),
    }));
    return {
      w,
      h,
      pts,
      line: buildSplinePath(pts),
      area: `${buildSplinePath(pts)} L ${pts[pts.length - 1].x} ${h - 6} L ${pts[0].x} ${h - 6} Z`,
    };
  }, [historyCleared, historyRange, props.battery.left]);

  const handleSavePresetClick = () => {
    const customCount = props.allPresets.filter((p) => !p.builtIn).length + 1;
    props.onSavePreset(`Custom ${customCount}`);
  };

  const handleExportApo = () => {
    const text = buildEqualizerApoText(props.eqBands, props.preamp, props.bassWarmth);
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => {});
    }
    props.onToast('Copied 10-band Equalizer APO config');
  };

  const handleBandPointer = (idx: number, clientY: number) => {
    const el = eqStageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pad = 10;
    const ratio = 1 - (clientY - rect.top - pad) / Math.max(1, rect.height - pad * 2);
    const raw = (ratio * 2 - 1) * 12;
    const snapped = Math.max(-12, Math.min(12, Math.round(raw * 2) / 2));
    props.onBandChange(idx, snapped);
  };

  const modeCards: Array<{
    id: BaseListeningMode | 'speakthru';
    title: string;
    hex: string;
    badge: string;
    desc: string;
  }> = [
    {
      id: 'normal',
      title: 'Normal (ANC Off)',
      hex: '0x00',
      badge: !props.speakThru && props.baseMode === 'normal' ? 'ACTIVE' : 'SYNC',
      desc: 'Balanced passive seal without digital cancellation.',
    },
    {
      id: 'anc',
      title: 'ANC On',
      hex: '0x03',
      badge: !props.speakThru && props.baseMode === 'anc' ? 'ACTIVE' : 'SYNC',
      desc: 'Active noise cancellation synced via 0x0901 notifications.',
    },
    {
      id: 'ambient',
      title: 'Ambient Mode',
      hex: '0x0a',
      badge: !props.speakThru && props.baseMode === 'ambient' ? 'ACTIVE' : 'SYNC',
      desc: 'Transparency microphones open for surroundings.',
    },
    {
      id: 'speakthru',
      title: 'SpeakThru Mode',
      hex: '0x0b',
      badge: props.speakThru ? 'ACTIVE' : 'PC',
      desc: 'Direct RFCOMM Ch. 3 toggle. Restores prior mode when OFF.',
    },
  ];

  const cardStyle = {
    backgroundColor: palette.card,
    borderColor: palette.border,
  };
  const btnStyle = {
    backgroundColor: palette.controlBg,
    borderColor: palette.controlBorder,
    color: palette.text,
  };

  return (
    <div
      className="flex h-full min-h-0 flex-1 flex-col overflow-hidden"
      style={{ backgroundColor: palette.backdrop, color: palette.text }}
    >
      {/* Windows 11-style App Title Bar */}
      <div
        className="flex h-9 shrink-0 items-center justify-between gap-2 border-b px-3"
        style={{ backgroundColor: palette.chrome, borderColor: palette.border }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-black text-[#0B0C0F]"
            style={{ backgroundColor: ACCENT }}
            aria-hidden="true"
          >
            NL
          </span>
          <span className="truncate text-[12px] font-semibold">Nirvana Lucid Control</span>
          <span
            className="shrink-0 rounded border px-1.5 py-[1px] font-mono text-[9px] font-bold tracking-wider"
            style={{
              backgroundColor: palette.demoBg,
              borderColor: palette.demoBorder,
              color: palette.demoText,
            }}
          >
            DEMO
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setPinned((p) => !p);
              props.onToast(!pinned ? 'Window pinned on top (demo)' : 'Window unpinned');
            }}
            aria-pressed={pinned}
            title="Pin window on top"
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border transition-colors"
            style={
              pinned
                ? { backgroundColor: palette.accentTint, borderColor: ACCENT, color: ACCENT }
                : { borderColor: 'transparent', color: palette.muted }
            }
          >
            <Pin className="h-3 w-3" />
          </button>

          <button
            type="button"
            onClick={props.onOpenFlyout}
            className="inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium transition-colors hover:opacity-85"
            style={btnStyle}
          >
            <ExternalLink className="h-3 w-3" />
            Flyout
          </button>

          <div className="ml-1 hidden items-center gap-2 pl-2 sm:flex" style={{ color: palette.subtle }} aria-hidden="true">
            <Minus className="h-3 w-3" />
            <Square className="h-2.5 w-2.5" />
            <X className="h-3.5 w-3.5" />
          </div>
        </div>
      </div>

      {/* Main Window Body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Navigation Sidebar */}
        <aside
          className="hidden h-full w-[158px] shrink-0 flex-col justify-between overflow-y-auto border-r p-2.5 sm:flex lg:w-[172px]"
          data-lenis-prevent
          style={{ backgroundColor: palette.chrome, borderColor: palette.border }}
        >
          <div>
            <p
              className="px-2.5 pb-1.5 pt-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em]"
              style={{ color: palette.subtle }}
            >
              CONTROL
            </p>
            <nav className="flex flex-col gap-1" aria-label="Nirvana Lucid Control sections">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => props.onTabChange(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-[12px] transition-colors"
                    style={
                      active
                        ? {
                            backgroundColor: palette.accentTint,
                            borderColor: ACCENT,
                            color: palette.text,
                            fontWeight: 600,
                          }
                        : {
                            backgroundColor: 'transparent',
                            borderColor: 'transparent',
                            color: palette.muted,
                          }
                    }
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: active ? ACCENT : palette.muted }} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom Demo Status Card */}
          <div
            className="flex flex-col gap-2 rounded-xl border p-2.5"
            style={{ backgroundColor: palette.card, borderColor: palette.border }}
          >
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: palette.demoDot }} />
              <span className="text-[11px] font-semibold">Demo Mode</span>
            </div>
            <p className="text-[10px] leading-snug" style={{ color: palette.muted }}>
              Demo Mode — simulated earbuds
            </p>
            <button
              type="button"
              onClick={props.onReconnect}
              className="w-full cursor-pointer rounded-md border py-1 text-[11px] font-medium transition-opacity hover:opacity-85"
              style={btnStyle}
            >
              Reconnect
            </button>
          </div>
        </aside>

        {/* Scrollable Main Content Pane */}
        <div
          className="h-full min-h-0 min-w-0 flex-1 overflow-y-auto p-3.5 sm:p-4 lg:p-5"
          data-lenis-prevent
        >
          {/* Compact mobile nav tabs when sidebar is hidden */}
          <div className="mb-3 flex gap-1 overflow-x-auto pb-1 sm:hidden">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => props.onTabChange(item.id)}
                  className="shrink-0 cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold"
                  style={
                    active
                      ? { backgroundColor: palette.accentTint, borderColor: ACCENT, color: palette.text }
                      : btnStyle
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* ==================== OVERVIEW TAB ==================== */}
          {activeTab === 'overview' && (
            <div className="flex flex-col gap-3">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <h3 className="font-display text-xl font-bold leading-tight">Overview</h3>
                  <p className="mt-0.5 text-[11px]" style={{ color: palette.muted }}>
                    Dual-bud RFCOMM telemetry, Fast Pair BLE case battery, and Windows Bluetooth devices.
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={props.onPollBattery}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold hover:opacity-85"
                    style={btnStyle}
                  >
                    <RefreshCw className="h-3 w-3" />
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onToggleSpeakThru()}
                    aria-pressed={props.speakThru}
                    className="cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-bold text-[#0B0C0F] transition-colors"
                    style={{
                      backgroundColor: ACCENT,
                      opacity: props.speakThru ? 1 : 0.92,
                    }}
                  >
                    SpeakThru: {props.speakThru ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>

              {/* Device Hero Card */}
              <div
                className="flex flex-wrap items-center gap-3.5 rounded-xl border p-3.5"
                style={cardStyle}
              >
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border"
                  style={{ backgroundColor: palette.controlBg, borderColor: palette.borderStrong }}
                >
                  <EarbudArtwork variant="trio" theme={theme} className="h-11 w-12" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-base font-bold">{DEVICE_NAME}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px]" style={{ color: palette.muted }}>
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: palette.demoDot }} />
                    Demo Mode — simulated earbuds
                  </p>
                  <p className="mt-0.5 font-mono text-[10px]" style={{ color: palette.subtle }}>
                    {MAC_DISPLAY}&nbsp;&nbsp;|&nbsp;&nbsp;RFCOMM Ch. 3
                  </p>
                </div>
              </div>

              {/* Battery Status Card */}
              <div className="rounded-xl border p-3.5" style={cardStyle}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-bold">Battery Status</p>
                    <p className="mt-0.5 font-mono text-[10px]" style={{ color: palette.muted }}>
                      Dual-bud RFCOMM 0x0CD6 + 0x0D01 relay&nbsp;&nbsp;|&nbsp;&nbsp;Case via Fast Pair 0xFE2C
                    </p>
                  </div>

                  <div
                    className="inline-flex rounded-lg border p-0.5"
                    style={{ backgroundColor: palette.chrome, borderColor: palette.border }}
                  >
                    {([
                      ['three', 'Three Rings'],
                      ['hero', 'Hero Ring'],
                    ] as const).map(([val, label]) => {
                      const active = props.ringView === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => props.onRingViewChange(val)}
                          className="cursor-pointer rounded-md px-2.5 py-1 text-[10px] font-semibold transition-colors"
                          style={
                            active
                              ? { backgroundColor: palette.accentTint, color: ACCENT }
                              : { color: palette.muted }
                          }
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {props.ringView === 'three' ? (
                  <div className="mt-3 grid grid-cols-3 justify-items-center gap-2 py-1">
                    <BatteryRing
                      variant="left"
                      label="Left"
                      percent={props.battery.left}
                      theme={theme}
                      palette={palette}
                      size={92}
                    />
                    <BatteryRing
                      variant="case"
                      label="Case"
                      percent={props.battery.case}
                      charging={props.battery.caseCharging}
                      theme={theme}
                      palette={palette}
                      size={92}
                    />
                    <BatteryRing
                      variant="right"
                      label="Right"
                      percent={props.battery.right}
                      theme={theme}
                      palette={palette}
                      size={92}
                    />
                  </div>
                ) : (
                  <div className="mt-3 flex flex-col items-center gap-3 py-1 sm:flex-row sm:justify-center sm:gap-8">
                    <BatteryRing
                      variant={heroTarget}
                      label={heroTarget === 'left' ? 'Left' : heroTarget === 'case' ? 'Case' : 'Right'}
                      percent={
                        heroTarget === 'left'
                          ? props.battery.left
                          : heroTarget === 'case'
                            ? props.battery.case
                            : props.battery.right
                      }
                      charging={heroTarget === 'case' && props.battery.caseCharging}
                      theme={theme}
                      palette={palette}
                      size={122}
                    />
                    <div className="flex flex-col items-center gap-2 sm:items-start">
                      <p className="font-mono text-[10px] uppercase tracking-wider" style={{ color: palette.subtle }}>
                        Estimated runtime
                      </p>
                      <p className="font-display text-2xl font-bold" style={{ color: ACCENT }}>
                        {props.battery.eta}
                      </p>
                      <div className="flex gap-1.5">
                        {(['left', 'case', 'right'] as const).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setHeroTarget(t)}
                            className="cursor-pointer rounded-md border px-2.5 py-1 text-[10px] font-semibold capitalize"
                            style={
                              heroTarget === t
                                ? { backgroundColor: palette.accentTint, borderColor: ACCENT, color: ACCENT }
                                : btnStyle
                            }
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 4-column Stat Grid */}
              <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                {[
                  { label: 'ACTIVE MODE', value: activeModeLabel, sub: 'Synced via 0x0901 notif' },
                  { label: 'SPEAKTHRU', value: props.speakThru ? 'ON' : 'OFF', sub: '0x2003 sub 0x03' },
                  { label: 'PARTNER ROUTE', value: '--', sub: 'Dynamic 0x0D00' },
                  { label: 'EQUALIZER', value: 'Local / APO', sub: '10-band EQ' },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-xl border p-3" style={cardStyle}>
                    <p
                      className="font-mono text-[9px] font-bold uppercase tracking-wider"
                      style={{ color: palette.subtle }}
                    >
                      {stat.label}
                    </p>
                    <p
                      className="mt-1 truncate font-display text-base font-bold"
                      style={{
                        color:
                          stat.label === 'SPEAKTHRU' && props.speakThru
                            ? ACCENT
                            : palette.text,
                      }}
                    >
                      {stat.value}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[9px]" style={{ color: palette.muted }}>
                      {stat.sub}
                    </p>
                  </div>
                ))}
              </div>

              {/* Battery History & Estimated Runtime Card */}
              <div className="rounded-xl border p-3.5" style={cardStyle}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[12px] font-bold">Battery History &amp; Estimated Runtime</p>
                    <p className="font-mono text-[10px]" style={{ color: palette.muted }}>
                      Estimated runtime: <span style={{ color: ACCENT }}>{props.battery.eta}</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {([
                      ['2h', 'Last 2h'],
                      ['today', 'Today'],
                      ['7d', '7 Days'],
                    ] as const).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setHistoryRange(key);
                          setHistoryCleared(false);
                        }}
                        className="cursor-pointer rounded-md border px-2 py-0.5 text-[10px] font-semibold"
                        style={
                          historyRange === key && !historyCleared
                            ? { backgroundColor: palette.accentTint, borderColor: ACCENT, color: ACCENT }
                            : btnStyle
                        }
                      >
                        {label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => props.onToast('Exported battery_history_demo.csv')}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold"
                      style={btnStyle}
                    >
                      <Download className="h-2.5 w-2.5" />
                      Export CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setHistoryCleared(true);
                        props.onToast('Battery history cleared (demo)');
                      }}
                      className="cursor-pointer rounded-md border px-2 py-0.5 text-[10px] font-semibold"
                      style={btnStyle}
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <svg viewBox={`0 0 ${historyPath.w} ${historyPath.h}`} className="mt-2.5 h-16 w-full" aria-hidden="true">
                  <line x1="10" y1="58" x2="510" y2="58" stroke={palette.border} strokeWidth="1" />
                  <path d={historyPath.area} fill={ACCENT} opacity="0.14" />
                  <path d={historyPath.line} fill="none" stroke={ACCENT} strokeWidth="2.5" strokeLinecap="round" />
                  {historyPath.pts.map((pt, i) => (
                    <circle key={i} cx={pt.x} cy={pt.y} r="3" fill={ACCENT} stroke={palette.card} strokeWidth="1.5" />
                  ))}
                </svg>
                <div
                  className="mt-1 flex items-center justify-between font-mono text-[9px]"
                  style={{ color: palette.subtle }}
                >
                  <span>
                    {historyRange === '7d'
                      ? new Date(props.now.getTime() - 6 * 24 * 60 * 60 * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' })
                      : new Date(
                          props.now.getTime() -
                            (historyRange === '2h' ? 2 : 6) * 60 * 60 * 1000,
                        ).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                  </span>
                  <span>
                    Now · {props.now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ==================== MODES TAB ==================== */}
          {activeTab === 'modes' && (
            <div className="flex flex-col gap-3">
              <div>
                <h3 className="font-display text-xl font-bold">Listening Modes</h3>
                <p className="mt-0.5 text-[11px] leading-relaxed" style={{ color: palette.muted }}>
                  SpeakThru is directly controllable over RFCOMM Ch. 3. Normal, ANC, and Ambient track right-earbud taps live unless setter hex opcodes are configured in protocol_config.json.
                </p>
              </div>

              {/* SpeakThru Verified PC Control Card */}
              <div
                className="flex items-start justify-between gap-3 rounded-xl border p-3.5"
                style={{
                  backgroundColor: props.speakThru ? palette.accentTint : palette.card,
                  borderColor: props.speakThru ? ACCENT : palette.border,
                }}
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-bold">
                    SpeakThru Mode&nbsp;
                    <span style={{ color: ACCENT }}>(Verified PC Control)</span>
                  </p>
                  <p className="mt-1 font-mono text-[10px] leading-relaxed" style={{ color: palette.muted }}>
                    ON sends 055A040020030301. OFF sends 055A040020030300 and returns to whichever mode was active before SpeakThru (ANC, Ambient, or Normal). Notification lags ~1.0-1.8s.
                  </p>
                </div>
                <ToggleSwitch
                  checked={props.speakThru}
                  onChange={(next) => props.onToggleSpeakThru(next)}
                  label="Toggle SpeakThru Mode"
                  palette={palette}
                />
              </div>

              {/* Banner */}
              <div
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5"
                style={cardStyle}
              >
                <p className="text-[11px]" style={{ color: palette.muted }}>
                  Read-only sync (tap right bud) for Normal, ANC, and Ambient. Add setter hex in protocol_config.json to unlock clicking.
                </p>
                <button
                  type="button"
                  onClick={props.onCycleNextHexMode}
                  className="shrink-0 cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold hover:opacity-85"
                  style={btnStyle}
                >
                  Test Next Hex
                </button>
              </div>

              {/* 2x2 Mode Cards */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {modeCards.map((mc) => {
                  const active =
                    mc.id === 'speakthru'
                      ? props.speakThru
                      : !props.speakThru && props.baseMode === mc.id;
                  return (
                    <button
                      key={mc.id}
                      type="button"
                      onClick={() => {
                        if (mc.id === 'speakthru') {
                          props.onToggleSpeakThru();
                        } else {
                          props.onSelectBaseMode(mc.id, 'Simulated right-bud tap');
                        }
                      }}
                      className="flex cursor-pointer flex-col gap-1.5 rounded-xl border p-3.5 text-left transition-colors"
                      style={{
                        backgroundColor: active ? palette.accentTint : palette.card,
                        borderColor: active ? ACCENT : palette.border,
                      }}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-[13px] font-bold">{mc.title}</span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="rounded px-1.5 py-0.5 font-mono text-[9px] font-bold"
                            style={{
                              backgroundColor: active ? ACCENT : palette.controlBg,
                              color: active ? '#0B0C0F' : palette.muted,
                            }}
                          >
                            {mc.badge}
                          </span>
                          <span className="font-mono text-[9px]" style={{ color: palette.subtle }}>
                            {mc.hex}
                          </span>
                        </div>
                      </div>
                      <p className="text-[11px] leading-snug" style={{ color: palette.muted }}>
                        {mc.desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Touch Gestures Card */}
              <div className="rounded-xl border p-3.5" style={cardStyle}>
                <p className="text-[12px] font-bold">Earbud Touch Gestures &amp; Configuration Slots</p>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    ['Right earbud tap cycle', 'Normal (0x00) -> ANC (0x03) -> Ambient (0x0a)'],
                    ['Left earbud long-press', 'Voice Assistant / custom boAt Hearables mapping'],
                    ['Setter opcode slots', 'protocol_config.json (SpeakThru pre-verified)'],
                    ['Official boAt Hearables app', 'Configure firmware EQ & dual-device pairing'],
                  ].map(([title, val]) => (
                    <div
                      key={title}
                      className="rounded-lg border px-2.5 py-2"
                      style={{ backgroundColor: palette.cardAlt, borderColor: palette.border }}
                    >
                      <p className="text-[10px] font-semibold" style={{ color: palette.text }}>
                        {title}
                      </p>
                      <p className="mt-0.5 font-mono text-[9px]" style={{ color: palette.muted }}>
                        {val}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Poll Row */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={props.onPollMode}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[11px] font-semibold hover:opacity-85"
                  style={btnStyle}
                >
                  <Activity className="h-3.5 w-3.5" style={{ color: ACCENT }} />
                  Poll Current Mode (0x0901 GET)
                </button>
                <span className="font-mono text-[10px]" style={{ color: palette.subtle }}>
                  BEAST Mode: low-latency gaming slot pending verification
                </span>
              </div>
            </div>
          )}

          {/* ==================== SOUND EQ TAB ==================== */}
          {activeTab === 'eq' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-display text-xl font-bold">Sound Equalizer</h3>
                  <p className="mt-0.5 text-[11px]" style={{ color: palette.muted }}>
                    10-band graphic EQ with smooth response curve, Equalizer APO export, and boAt Sound Personalisation.
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className="rounded-md border px-2 py-1 font-mono text-[10px] font-semibold"
                    style={{
                      backgroundColor: props.eqEnabled ? palette.accentTint : palette.controlBg,
                      borderColor: props.eqEnabled ? ACCENT : palette.border,
                      color: props.eqEnabled ? ACCENT : palette.muted,
                    }}
                  >
                    Local / APO
                  </span>
                  <ToggleSwitch
                    checked={props.eqEnabled}
                    onChange={props.onToggleEqEnabled}
                    label="Toggle Equalizer"
                    palette={palette}
                  />
                </div>
              </div>

              {/* Main 10-Band EQ Card */}
              <div className="rounded-xl border p-3.5" style={cardStyle}>
                {/* Toolbar */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: palette.muted }}>
                    Preset
                    <select
                      value={props.eqPreset}
                      onChange={(e) => props.onSelectPreset(e.target.value)}
                      className="cursor-pointer rounded-md border px-2 py-1 text-[11px] font-semibold outline-none"
                      style={btnStyle}
                    >
                      {props.allPresets.map((p) => (
                        <option key={p.name} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={handleSavePresetClick}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold hover:opacity-85"
                    style={btnStyle}
                  >
                    <Save className="h-3 w-3" />
                    Save Preset
                  </button>
                  <button
                    type="button"
                    disabled={!isCustomPreset}
                    onClick={() => props.onDeletePreset(props.eqPreset)}
                    className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                    style={btnStyle}
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={props.onToggleEqSlot}
                    className="cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[10px] font-bold"
                    style={{
                      backgroundColor: palette.accentTint,
                      borderColor: ACCENT,
                      color: ACCENT,
                    }}
                  >
                    A/B: {props.eqSlot}
                  </button>
                  <button
                    type="button"
                    onClick={props.onResetFlat}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold hover:opacity-85"
                    style={btnStyle}
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset Flat
                  </button>
                </div>

                {/* 10-Band Spline Graphic EQ */}
                <div className="mt-3 flex gap-2">
                  {/* Y-axis labels */}
                  <div
                    className="flex flex-col justify-between pb-5 pt-5 text-right font-mono text-[9px] tabular-nums"
                    style={{ color: palette.subtle }}
                  >
                    <span>+12</span>
                    <span>+6</span>
                    <span>0</span>
                    <span>-6</span>
                    <span>-12</span>
                  </div>

                  <div className="min-w-0 flex-1">
                    {/* dB readouts */}
                    <div className="mb-1 grid grid-cols-10 text-center font-mono text-[9px] font-semibold tabular-nums">
                      {props.eqBands.map((db, i) => (
                        <span
                          key={EQ_LABELS[i]}
                          style={{ color: db !== 0 && props.eqEnabled ? ACCENT : palette.muted }}
                        >
                          {formatDb(db)}
                        </span>
                      ))}
                    </div>

                    {/* Interactive Slider Stage + Smooth Inline SVG Spline Curve */}
                    <div
                      ref={eqStageRef}
                      className="relative h-[156px] select-none rounded-lg border"
                      style={{
                        backgroundColor: palette.cardAlt,
                        borderColor: palette.border,
                        opacity: props.eqEnabled ? 1 : 0.45,
                      }}
                    >
                      {/* Horizontal guide lines */}
                      {[0, 0.25, 0.5, 0.75, 1].map((r) => (
                        <div
                          key={r}
                          className="pointer-events-none absolute left-0 right-0 border-t"
                          style={{
                            top: `${10 + r * 136}px`,
                            borderColor: r === 0.5 ? palette.borderStrong : palette.border,
                            opacity: r === 0.5 ? 0.9 : 0.45,
                          }}
                        />
                      ))}

                      {/* Smooth SVG spline curve */}
                      <svg
                        viewBox={`0 0 ${splineSvg.w} ${splineSvg.h}`}
                        preserveAspectRatio="none"
                        className="pointer-events-none absolute inset-0 h-full w-full"
                        aria-hidden="true"
                      >
                        <path d={splineSvg.areaPath} fill={ACCENT} opacity="0.16" />
                        <path
                          d={splineSvg.linePath}
                          fill="none"
                          stroke={ACCENT}
                          strokeWidth="3"
                          vectorEffect="non-scaling-stroke"
                        />
                      </svg>

                      {/* 10 draggable vertical track columns */}
                      <div className="relative z-10 grid h-full grid-cols-10">
                        {props.eqBands.map((db, idx) => {
                          const pct = 10 + ((12 - db) / 24) * 136;
                          return (
                            <div
                              key={EQ_LABELS[idx]}
                              role="slider"
                              tabIndex={0}
                              aria-label={`${EQ_LABELS[idx]} Hz band`}
                              aria-valuemin={-12}
                              aria-valuemax={12}
                              aria-valuenow={db}
                              onPointerDown={(e) => {
                                e.currentTarget.setPointerCapture(e.pointerId);
                                handleBandPointer(idx, e.clientY);
                              }}
                              onPointerMove={(e) => {
                                if (e.buttons !== 1) return;
                                handleBandPointer(idx, e.clientY);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'ArrowUp') {
                                  e.preventDefault();
                                  props.onBandChange(idx, Math.min(12, db + 0.5));
                                } else if (e.key === 'ArrowDown') {
                                  e.preventDefault();
                                  props.onBandChange(idx, Math.max(-12, db - 0.5));
                                }
                              }}
                              className="relative flex h-full cursor-ns-resize justify-center outline-none focus-visible:ring-1 focus-visible:ring-[#16C65B]"
                            >
                              <div
                                className="pointer-events-none absolute bottom-[10px] top-[10px] w-[2px] rounded-full"
                                style={{ backgroundColor: palette.borderStrong }}
                              />
                              <span
                                className="pointer-events-none absolute left-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-white shadow"
                                style={{ top: `${pct}px`, borderColor: ACCENT }}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Frequency labels */}
                    <div
                      className="mt-1 grid grid-cols-10 text-center font-mono text-[9px]"
                      style={{ color: palette.subtle }}
                    >
                      {EQ_LABELS.map((lbl) => (
                        <span key={lbl}>{lbl}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Preamp + Bass Warmth + Export/Import row */}
                <div className="mt-3 grid grid-cols-1 items-center gap-3 lg:grid-cols-[1fr_1fr_auto]">
                  <div className="flex items-center gap-2">
                    <span className="w-16 shrink-0 text-[10px] font-semibold" style={{ color: palette.muted }}>
                      Preamp
                    </span>
                    <GreenSlider
                      value={props.preamp}
                      min={-12}
                      max={12}
                      step={0.5}
                      onChange={props.onPreampChange}
                      ariaLabel="Preamp gain"
                      isDark={palette.isDark}
                      className="flex-1"
                    />
                    <span className="w-12 text-right font-mono text-[10px] tabular-nums">
                      {formatDb(props.preamp)} dB
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="w-20 shrink-0 text-[10px] font-semibold" style={{ color: palette.muted }}>
                      Bass Warmth
                    </span>
                    <GreenSlider
                      value={props.bassWarmth}
                      min={0}
                      max={12}
                      step={0.5}
                      onChange={props.onBassWarmthChange}
                      ariaLabel="Bass warmth"
                      isDark={palette.isDark}
                      className="flex-1"
                    />
                    <span className="w-10 text-right font-mono text-[10px] tabular-nums">
                      {props.bassWarmth} dB
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleExportApo}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold hover:opacity-85"
                      style={btnStyle}
                    >
                      <Download className="h-3 w-3" />
                      Export APO
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onToast('Import JSON ready (demo)')}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold hover:opacity-85"
                      style={btnStyle}
                    >
                      <Upload className="h-3 w-3" />
                      Import JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onToast('Exported nirvana_eq_preset.json')}
                      className="cursor-pointer rounded-md border px-2 py-1 text-[10px] font-semibold hover:opacity-85"
                      style={btnStyle}
                    >
                      Export JSON
                    </button>
                  </div>
                </div>

                {/* APO Status Row */}
                <div
                  className="mt-3 flex flex-col gap-1.5 rounded-lg border p-2.5 text-[10px]"
                  style={{ backgroundColor: palette.cardAlt, borderColor: palette.border }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="rounded px-1.5 py-0.5 font-mono text-[9px] font-bold"
                        style={{
                          backgroundColor: apoLinked ? palette.accentTint : palette.controlBg,
                          color: apoLinked ? ACCENT : palette.muted,
                        }}
                      >
                        Live APO Sync: {apoLinked ? 'ON' : 'OFF'}
                      </span>
                      <span style={{ color: palette.muted }}>
                        Equalizer APO: Not installed (opt-in off; install Equalizer APO to apply system-wide EQ).
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setApoLinked(true);
                          props.onToast('Simulated link into config.txt');
                        }}
                        className="cursor-pointer rounded border px-1.5 py-0.5 font-semibold"
                        style={btnStyle}
                      >
                        Link into config.txt
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setApoLinked(false);
                          props.onToast('Unlinked config.txt');
                        }}
                        className="cursor-pointer rounded border px-1.5 py-0.5 font-semibold"
                        style={btnStyle}
                      >
                        Unlink
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onToast('Select Equalizer APO config path (demo)')}
                        className="inline-flex cursor-pointer items-center gap-1 rounded border px-1.5 py-0.5 font-semibold"
                        style={btnStyle}
                      >
                        <FolderOpen className="h-2.5 w-2.5" />
                        Browse...
                      </button>
                    </div>
                  </div>
                  <p className="truncate font-mono text-[9px]" style={{ color: palette.subtle }}>
                    C:\Program Files\EqualizerAPO\config\config.txt
                  </p>
                </div>
              </div>

              {/* Per-App EQ Auto-Switching (collapsible) */}
              <div className="rounded-xl border p-3" style={cardStyle}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold">Per-App EQ Auto-Switching</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAppRules((v) => !v)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold"
                      style={btnStyle}
                    >
                      {showAppRules ? 'Hide' : 'Show'}
                      {showAppRules ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    </button>
                    <ToggleSwitch
                      checked={props.appRulesEnabled}
                      onChange={props.onToggleAppRulesEnabled}
                      label="Toggle Per-App EQ Auto-Switching"
                      palette={palette}
                    />
                  </div>
                </div>
                {showAppRules && (
                  <div className="mt-2.5 flex flex-col gap-1.5">
                    {props.appRules.map((rule) => (
                      <div
                        key={rule.id}
                        className="flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px]"
                        style={{ backgroundColor: palette.cardAlt, borderColor: palette.border }}
                      >
                        <span className="font-mono font-semibold">{rule.app}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px]" style={{ color: ACCENT }}>
                            -&gt; {rule.preset}
                          </span>
                          <ToggleSwitch
                            checked={rule.enabled}
                            onChange={() => props.onToggleAppRule(rule.id)}
                            label={`Toggle ${rule.app} rule`}
                            palette={palette}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* boAt Sound Personalisation Card */}
              <div className="rounded-xl border p-3" style={cardStyle}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-bold">boAt Sound Personalisation (Adaptive EQ)</span>
                    <span className="font-mono text-[9px]" style={{ color: palette.subtle }}>
                      RFCOMM slots pending
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPersonaliseCard((v) => !v)}
                      className="cursor-pointer rounded border px-2 py-0.5 text-[10px] font-semibold"
                      style={btnStyle}
                    >
                      {showPersonaliseCard ? 'Hide' : 'Show'}
                    </button>
                    <ToggleSwitch
                      checked={personaliseEnabled}
                      onChange={setPersonaliseEnabled}
                      label="Toggle Sound Personalisation"
                      palette={palette}
                    />
                  </div>
                </div>

                {showPersonaliseCard && (
                  <div className="mt-2.5 flex flex-col gap-2.5">
                    <div className="grid grid-cols-3 gap-2">
                      {(['softer', 'recommended', 'richer'] as const).map((mode) => {
                        const active = props.soundPersonalisation === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => props.onPersonalisationChange(mode)}
                            className="cursor-pointer rounded-lg border py-1.5 text-[11px] font-bold capitalize transition-colors"
                            style={
                              active
                                ? { backgroundColor: ACCENT, borderColor: ACCENT, color: '#0B0C0F' }
                                : btnStyle
                            }
                          >
                            {mode}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[10px] font-semibold" style={{ color: palette.muted }}>
                        Intensity
                      </span>
                      <GreenSlider
                        value={props.personalisationIntensity}
                        min={0}
                        max={100}
                        step={1}
                        onChange={props.onIntensityChange}
                        ariaLabel="Sound personalisation intensity"
                        isDark={palette.isDark}
                        className="flex-1 min-w-[140px]"
                      />
                      <span className="w-9 text-right font-mono text-[10px] tabular-nums">
                        {props.personalisationIntensity}%
                      </span>
                      <button
                        type="button"
                        onClick={() => props.onToast('Opened protocol_config.json (demo)')}
                        className="cursor-pointer rounded border px-2 py-0.5 font-mono text-[10px]"
                        style={btnStyle}
                      >
                        protocol_config.json
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onToast('Reloaded protocol slots')}
                        className="cursor-pointer rounded border px-2 py-0.5 text-[10px] font-semibold"
                        style={btnStyle}
                      >
                        Reload
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== PERSONALISE TAB ==================== */}
          {activeTab === 'personalise' && (
            <div className="flex flex-col gap-3">
              <div>
                <h3 className="font-display text-xl font-bold">Personalise</h3>
                <p className="mt-0.5 text-[11px]" style={{ color: palette.muted }}>
                  Synced Dark/Light appearance, device identity, and Dynamic Island notch backdrop style.
                </p>
              </div>

              {/* Theme Cards */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {([
                  { id: 'dark', title: 'Dark — Black & Gunmetal', sub: '#0B0C0F chrome · #15181E cards', icon: Moon },
                  { id: 'light', title: 'Light — Pure White & Zinc White', sub: '#ECEEF2 chrome · #FFFFFF cards', icon: Sun },
                ] as const).map((opt) => {
                  const Icon = opt.icon;
                  const active = theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => props.onThemeChange(opt.id)}
                      className="flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-left transition-colors"
                      style={{
                        backgroundColor: active ? palette.accentTint : palette.card,
                        borderColor: active ? ACCENT : palette.border,
                      }}
                    >
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
                        style={btnStyle}
                      >
                        <Icon className="h-4 w-4" style={{ color: active ? ACCENT : palette.text }} />
                      </span>
                      <div>
                        <p className="text-[12px] font-bold">{opt.title}</p>
                        <p className="mt-0.5 font-mono text-[10px]" style={{ color: palette.muted }}>
                          {opt.sub}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Device Info Card */}
              <div className="rounded-xl border p-4" style={cardStyle}>
                <p className="text-[12px] font-bold">Paired Hardware Identity</p>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="rounded-lg border p-2.5" style={{ backgroundColor: palette.cardAlt, borderColor: palette.border }}>
                    <p className="font-mono text-[9px] uppercase tracking-wider" style={{ color: palette.subtle }}>
                      Device Name
                    </p>
                    <p className="mt-0.5 text-[13px] font-bold">{DEVICE_NAME}</p>
                  </div>
                  <div className="rounded-lg border p-2.5" style={{ backgroundColor: palette.cardAlt, borderColor: palette.border }}>
                    <p className="font-mono text-[9px] uppercase tracking-wider" style={{ color: palette.subtle }}>
                      Bluetooth MAC Address
                    </p>
                    <p className="mt-0.5 font-mono text-[13px] font-bold">{MAC_DISPLAY}</p>
                  </div>
                </div>
              </div>

              {/* Notch Backdrop Pills */}
              <div className="rounded-xl border p-4" style={cardStyle}>
                <p className="text-[12px] font-bold">Dynamic Notch Backdrop Style</p>
                <p className="mt-0.5 text-[11px]" style={{ color: palette.muted }}>
                  Live-synced with the Dynamic Notch preview surface.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {NOTCH_BACKDROPS.map((style) => {
                    const active = props.notchBackdrop === style;
                    return (
                      <button
                        key={style}
                        type="button"
                        onClick={() => props.onNotchBackdropChange(style)}
                        className="cursor-pointer rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition-colors"
                        style={
                          active
                            ? { backgroundColor: ACCENT, borderColor: ACCENT, color: '#0B0C0F' }
                            : btnStyle
                        }
                      >
                        {style}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ==================== PROTOCOL LAB TAB ==================== */}
          {activeTab === 'protocol' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-xl font-bold">Protocol Lab</h3>
                  <p className="mt-0.5 text-[11px]" style={{ color: palette.muted }}>
                    Airoha AB1562EU RACE frames over RFCOMM Ch. 3 and passive BLE Fast Pair 0xFE2C telemetry.
                  </p>
                </div>
                <span
                  className="rounded-md border px-2 py-1 font-mono text-[10px] font-bold"
                  style={{
                    backgroundColor: palette.demoBg,
                    borderColor: palette.demoBorder,
                    color: palette.demoText,
                  }}
                >
                  Unsafe 0x0900 commands blocked
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={props.onPollMode}
                  className="cursor-pointer rounded-lg border px-3 py-1.5 font-mono text-[11px] font-semibold hover:opacity-85"
                  style={btnStyle}
                >
                  Poll Mode 0x0901
                </button>
                <button
                  type="button"
                  onClick={props.onPollBattery}
                  className="cursor-pointer rounded-lg border px-3 py-1.5 font-mono text-[11px] font-semibold hover:opacity-85"
                  style={btnStyle}
                >
                  Poll Battery 0x0CD6
                </button>
                <button
                  type="button"
                  onClick={props.onClearLog}
                  className="cursor-pointer rounded-lg border px-3 py-1.5 font-mono text-[11px] font-semibold hover:opacity-85"
                  style={btnStyle}
                >
                  Clear Log
                </button>
              </div>

              <div
                className="flex min-h-[260px] flex-col gap-1.5 rounded-xl border p-3 font-mono text-[10px]"
                style={{
                  backgroundColor: palette.isDark ? '#090A0D' : '#111318',
                  borderColor: palette.border,
                  color: '#E5E7EB',
                }}
              >
                {props.packetLog.length === 0 ? (
                  <p className="py-8 text-center text-white/40">
                    Log cleared. Trigger SpeakThru, mode switches, or poll buttons to inspect packets.
                  </p>
                ) : (
                  props.packetLog.map((entry) => {
                    const dirColor =
                      entry.direction === 'TX'
                        ? ACCENT
                        : entry.direction === 'BLE'
                          ? '#38BDF8'
                          : entry.direction === 'NOTIF'
                            ? '#F59E0B'
                            : '#A78BFA';
                    return (
                      <div
                        key={entry.id}
                        className="flex flex-wrap items-baseline gap-2 border-b border-white/5 pb-1.5"
                      >
                        <span className="text-white/40">{entry.time}</span>
                        <span
                          className="w-11 shrink-0 font-bold"
                          style={{ color: dirColor }}
                        >
                          [{entry.direction}]
                        </span>
                        <span className="min-w-0 flex-1 text-white/90">{entry.label}</span>
                        <span className="rounded bg-white/8 px-1.5 py-0.5 text-[9px] text-[#5CC2FF]">
                          {entry.hex}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
