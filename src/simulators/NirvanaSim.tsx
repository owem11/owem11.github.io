import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { useSimActive } from '../hooks/useSimActive';
import type { SimulatorProps } from './index';
import { NirvanaAudioEngine } from './nirvana/audioEngine';
import { DesktopApp } from './nirvana/DesktopApp';
import { DynamicNotch } from './nirvana/DynamicNotch';
import { TaskbarFlyout } from './nirvana/TaskbarFlyout';
import {
  ACCENT,
  BUILT_IN_EQ_PRESETS,
  INITIAL_APP_RULES,
  INITIAL_BATTERY,
  MEDIA_SESSIONS,
  MODE_HEX,
  OUTPUT_DEVICES,
  createInitialPacketLog,
  getNirvanaPalette,
  nowTimestamp,
  type AppEqRule,
  type BaseListeningMode,
  type BatteryState,
  type EqPreset,
  type EqSlot,
  type NirvanaSurface,
  type NirvanaTab,
  type NirvanaTheme,
  type NotchBackdrop,
  type NotchView,
  type PacketLogEntry,
  type RingView,
  type SoundPersonalisation,
} from './nirvana/types';

export default function NirvanaSim({ isActive }: SimulatorProps) {
  const simActive = useSimActive(isActive);

  // Surface, tab, theme, view state (default light: Pure White & Zinc White)
  const [surface, setSurface] = useState<NirvanaSurface>('app');
  const [activeTab, setActiveTab] = useState<NirvanaTab>('overview');
  const [theme, setTheme] = useState<NirvanaTheme>('light');
  const [ringView, setRingView] = useState<RingView>('three');
  const [now, setNow] = useState<Date>(() => new Date());

  // Shared device telemetry & mode state
  const [battery, setBattery] = useState<BatteryState>(INITIAL_BATTERY);
  const [baseMode, setBaseMode] = useState<BaseListeningMode>('anc');
  const [speakThru, setSpeakThru] = useState(false);
  const [soundPersonalisation, setSoundPersonalisation] =
    useState<SoundPersonalisation>('recommended');
  const [personalisationIntensity, setPersonalisationIntensity] = useState(60);

  // 10-band EQ & A/B slot state
  const [eqEnabled, setEqEnabled] = useState(true);
  const [eqPreset, setEqPreset] = useState('Flat');
  const [customPresets, setCustomPresets] = useState<EqPreset[]>([]);
  const [eqSlot, setEqSlot] = useState<EqSlot>('A');
  const [eqBandsA, setEqBandsA] = useState<number[]>(() => [...BUILT_IN_EQ_PRESETS[0].bands]);
  const [eqBandsB, setEqBandsB] = useState<number[]>(() => [...BUILT_IN_EQ_PRESETS[1].bands]);
  const [preamp, setPreamp] = useState(0);
  const [bassWarmth, setBassWarmth] = useState(0);
  const [appRulesEnabled, setAppRulesEnabled] = useState(true);
  const [appRules, setAppRules] = useState<AppEqRule[]>(INITIAL_APP_RULES);

  // Volume, output device, media session
  const [volume, setVolume] = useState(72);
  const [outputDevice, setOutputDevice] = useState<string>(OUTPUT_DEVICES[0]);
  const [sessionIndex, setSessionIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [shuffle, setShuffle] = useState(true);
  const [trackTime, setTrackTime] = useState(76); // 1:16 / 3:38

  // Notch state
  const [notchView, setNotchView] = useState<NotchView>('media');
  const [notchBackdrop, setNotchBackdrop] = useState<NotchBackdrop>('Glass');

  // Protocol Lab log + toast (seeded with live local timestamps)
  const [packetLog, setPacketLog] = useState<PacketLogEntry[]>(() =>
    createInitialPacketLog(new Date()),
  );
  const nextLogIdRef = useRef(5);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const audioEngineRef = useRef<NirvanaAudioEngine | null>(null);

  const palette = useMemo(() => getNirvanaPalette(theme), [theme]);
  const eqBands = eqSlot === 'A' ? eqBandsA : eqBandsB;
  const activeSession = MEDIA_SESSIONS[sessionIndex] ?? MEDIA_SESSIONS[0];
  const allPresets = useMemo(
    () => [...BUILT_IN_EQ_PRESETS, ...customPresets],
    [customPresets],
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2000);
  }, []);

  const appendPacket = useCallback(
    (direction: PacketLogEntry['direction'], label: string, hex: string) => {
      const id = nextLogIdRef.current;
      nextLogIdRef.current += 1;
      setPacketLog((prev) => [
        { id, time: nowTimestamp(), direction, label, hex },
        ...prev.slice(0, 39),
      ]);
    },
    [],
  );

  // Lazy-create audio engine helper
  const getAudioEngine = useCallback(() => {
    if (!audioEngineRef.current) {
      audioEngineRef.current = new NirvanaAudioEngine();
    }
    return audioEngineRef.current;
  }, []);

  // Sync live audio parameters whenever EQ, preamp, bass warmth, or volume change
  useEffect(() => {
    const engine = audioEngineRef.current;
    if (!engine) return;
    engine.updateParams(
      { bands: eqBands, preamp, bassWarmth, eqEnabled, volume },
      isPlaying && simActive,
    );
  }, [eqBands, preamp, bassWarmth, eqEnabled, volume, isPlaying, simActive]);

  // Live local clock (refreshes on wake & every 10s while active)
  useEffect(() => {
    if (!simActive) return;
    setNow(new Date());
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 10000);
    return () => window.clearInterval(id);
  }, [simActive]);

  // Pause audio & seek timer cleanly when scrolled off-screen or tab hidden
  useEffect(() => {
    if (!simActive) {
      if (audioEngineRef.current) {
        audioEngineRef.current.pause();
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      setToast(null);
      setIsPlaying((prev) => (prev ? false : prev));
    }
  }, [simActive]);

  // Clean up audio engine & timers on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (audioEngineRef.current) {
        audioEngineRef.current.dispose();
        audioEngineRef.current = null;
      }
    };
  }, []);

  // Track seek-bar timer (paused when !isPlaying or !simActive)
  useEffect(() => {
    if (!isPlaying || !simActive) return;
    const id = window.setInterval(() => {
      setTrackTime((t) => (t + 1 >= activeSession.duration ? 0 : t + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, simActive, activeSession.duration]);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        getAudioEngine().start({
          bands: eqBands,
          preamp,
          bassWarmth,
          eqEnabled,
          volume,
        });
      } else {
        audioEngineRef.current?.pause();
      }
      return next;
    });
  }, [bassWarmth, eqBands, eqEnabled, getAudioEngine, preamp, volume]);

  const handleCycleSession = useCallback(() => {
    setSessionIndex((prev) => {
      const next = (prev + 1) % MEDIA_SESSIONS.length;
      const s = MEDIA_SESSIONS[next];
      setTrackTime(next === 0 ? 76 : 42);
      showToast(`Media session: ${s.app}`);
      return next;
    });
  }, [showToast]);

  const handlePrevTrack = useCallback(() => {
    setTrackTime((t) => {
      if (t > 5) return 0;
      const prevIdx = (sessionIndex - 1 + MEDIA_SESSIONS.length) % MEDIA_SESSIONS.length;
      setSessionIndex(prevIdx);
      return 0;
    });
  }, [sessionIndex]);

  const handleNextTrack = useCallback(() => {
    const nextIdx = shuffle
      ? (sessionIndex + 1 + (Math.random() > 0.5 ? 1 : 0)) % MEDIA_SESSIONS.length
      : (sessionIndex + 1) % MEDIA_SESSIONS.length;
    setSessionIndex(nextIdx);
    setTrackTime(0);
  }, [sessionIndex, shuffle]);

  const handleToggleSpeakThru = useCallback(
    (explicit?: boolean) => {
      setSpeakThru((prev) => {
        const next = explicit !== undefined ? explicit : !prev;
        if (next === prev) return prev;
        if (next) {
          appendPacket('TX', 'SpeakThru ON (verified PC control)', '055A040020030301');
          appendPacket('NOTIF', '0x0901 SpeakThru active (~1.2s lag)', '055B05000901000B00');
          showToast('SpeakThru ON (0x2003 sub 0x03)');
        } else {
          const restoreLabel =
            baseMode === 'anc' ? 'ANC On' : baseMode === 'ambient' ? 'Ambient' : 'Normal';
          appendPacket(
            'TX',
            `SpeakThru OFF -> restoring ${restoreLabel}`,
            '055A040020030300',
          );
          appendPacket(
            'NOTIF',
            `0x0901 restored ${restoreLabel}`,
            MODE_HEX[baseMode],
          );
          showToast(`SpeakThru OFF · Returned to ${restoreLabel}`);
        }
        return next;
      });
    },
    [appendPacket, baseMode, showToast],
  );

  const handleSelectBaseMode = useCallback(
    (mode: BaseListeningMode, source = 'Mode switch') => {
      setSpeakThru(false);
      setBaseMode(mode);
      const label = mode === 'anc' ? 'ANC On' : mode === 'ambient' ? 'Ambient Mode' : 'Normal (ANC Off)';
      appendPacket('NOTIF', `${source} -> ${label}`, MODE_HEX[mode]);
      showToast(`Mode: ${label}`);
    },
    [appendPacket, showToast],
  );

  const handleCycleNextHexMode = useCallback(() => {
    const order: BaseListeningMode[] = ['normal', 'anc', 'ambient'];
    const nextMode = order[(order.indexOf(baseMode) + 1) % order.length];
    handleSelectBaseMode(nextMode, 'Test Next Hex (0x0901)');
  }, [baseMode, handleSelectBaseMode]);

  const handlePollMode = useCallback(() => {
    const label = speakThru
      ? 'SpeakThru (0x0b)'
      : baseMode === 'anc'
        ? 'ANC On (0x03)'
        : baseMode === 'ambient'
          ? 'Ambient (0x0a)'
          : 'Normal (0x00)';
    appendPacket('TX', 'Poll current mode (0x0901 GET)', '055A0300090100');
    appendPacket('RX', `Active mode -> ${label}`, speakThru ? '055B05000901000B00' : MODE_HEX[baseMode]);
    showToast(`Polled mode: ${label}`);
  }, [appendPacket, baseMode, showToast, speakThru]);

  const handlePollBattery = useCallback(() => {
    appendPacket('TX', 'Poll dual-bud battery (0x0CD6 + 0x0D01)', '055A03000CD600');
    setBattery((prev) => ({
      ...prev,
      left: prev.left,
      case: prev.case,
      right: prev.right,
    }));
    appendPacket(
      'BLE',
      `Fast Pair 0xFE2C (L=${battery.left}%, Case=${battery.case}%, R=${battery.right}%)`,
      '02FE2C80DC5C',
    );
    showToast('Telemetry refreshed (demo)');
  }, [appendPacket, battery.case, battery.left, battery.right, showToast]);

  const handleReconnect = useCallback(() => {
    appendPacket('TX', 'Reconnect RFCOMM Ch. 3', '055A04000D000100');
    appendPacket('RX', 'Session ready (demo earbuds)', '055B04000D000100');
    showToast('Reconnected to Nirvana Lucid (demo)');
  }, [appendPacket, showToast]);

  const handleBandChange = useCallback(
    (index: number, value: number) => {
      if (eqSlot === 'A') {
        setEqBandsA((prev) => prev.map((v, i) => (i === index ? value : v)));
      } else {
        setEqBandsB((prev) => prev.map((v, i) => (i === index ? value : v)));
      }
      setEqPreset('Custom');
    },
    [eqSlot],
  );

  const handleSelectPreset = useCallback(
    (name: string) => {
      const found = allPresets.find((p) => p.name === name);
      if (!found) return;
      setEqPreset(found.name);
      if (eqSlot === 'A') {
        setEqBandsA([...found.bands]);
      } else {
        setEqBandsB([...found.bands]);
      }
      showToast(`EQ Preset: ${found.name}`);
    },
    [allPresets, eqSlot, showToast],
  );

  const handleSavePreset = useCallback(
    (name: string) => {
      const next: EqPreset = { name, bands: [...eqBands], builtIn: false };
      setCustomPresets((prev) => [...prev, next]);
      setEqPreset(name);
      showToast(`Saved preset: ${name}`);
    },
    [eqBands, showToast],
  );

  const handleDeletePreset = useCallback(
    (name: string) => {
      setCustomPresets((prev) => prev.filter((p) => p.name !== name));
      setEqPreset('Flat');
      const flat = [...BUILT_IN_EQ_PRESETS[0].bands];
      if (eqSlot === 'A') setEqBandsA(flat);
      else setEqBandsB(flat);
      showToast(`Deleted preset: ${name}`);
    },
    [eqSlot, showToast],
  );

  const handleResetFlat = useCallback(() => {
    const flat = [...BUILT_IN_EQ_PRESETS[0].bands];
    if (eqSlot === 'A') setEqBandsA(flat);
    else setEqBandsB(flat);
    setPreamp(0);
    setBassWarmth(0);
    setEqPreset('Flat');
    showToast('Reset EQ to Flat');
  }, [eqSlot, showToast]);

  const handleToggleEqSlot = useCallback(() => {
    setEqSlot((prev) => {
      const next = prev === 'A' ? 'B' : 'A';
      showToast(`Switched to EQ Slot ${next}`);
      return next;
    });
  }, [showToast]);

  const handlePersonalisationChange = useCallback(
    (val: SoundPersonalisation) => {
      setSoundPersonalisation(val);
      appendPacket('TX', `Adaptive EQ -> ${val}`, '055A040021020001');
      showToast(`Sound profile: ${val}`);
    },
    [appendPacket, showToast],
  );

  return (
    <div
      className="relative flex min-h-[420px] min-w-0 flex-1 flex-col overflow-x-auto lg:h-full lg:min-h-0 lg:overflow-hidden"
      style={{ backgroundColor: palette.backdrop, color: palette.text }}
    >
      {/* Compact Top Preview Switcher Bar (~36px) */}
      <div
        className="flex min-h-9 shrink-0 flex-wrap items-center justify-between gap-2 border-b px-2.5 py-1 sm:px-3 lg:h-9 lg:flex-nowrap lg:py-0"
        style={{ backgroundColor: palette.topbar, borderColor: palette.border }}
      >
        {/* Left: 3 Surface Tabs */}
        <div
          className="flex items-center gap-1 overflow-x-auto"
          role="tablist"
          aria-label="Nirvana Lucid Control surfaces"
        >
          {([
            ['app', 'Desktop App'],
            ['flyout', 'Taskbar Flyout'],
            ['notch', 'Dynamic Notch'],
          ] as const).map(([id, label]) => {
            const active = surface === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSurface(id)}
                className="shrink-0 cursor-pointer rounded-md border px-2 py-1 text-[10px] font-semibold transition-colors sm:px-2.5 sm:text-[11px]"
                style={
                  active
                    ? {
                        backgroundColor: palette.accentTint,
                        borderColor: ACCENT,
                        color: palette.isDark ? '#FFFFFF' : '#0B0C0F',
                      }
                    : {
                        backgroundColor: 'transparent',
                        borderColor: 'transparent',
                        color: palette.muted,
                      }
                }
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Right: Audio indicator chip + Dark/Light toggle */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-pressed={isPlaying}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10px] font-bold transition-colors"
            style={
              isPlaying
                ? { backgroundColor: ACCENT, borderColor: ACCENT, color: '#0B0C0F' }
                : {
                    backgroundColor: palette.controlBg,
                    borderColor: palette.controlBorder,
                    color: palette.muted,
                  }
            }
          >
            {isPlaying ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
            <span className="hidden sm:inline">Audio:</span>
            {isPlaying ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold transition-colors"
            style={{
              backgroundColor: palette.controlBg,
              borderColor: palette.controlBorder,
              color: palette.text,
            }}
          >
            {theme === 'dark' ? <Sun className="h-3 w-3 text-[#FFD426]" /> : <Moon className="h-3 w-3" />}
            <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </div>

      {/* Active Surface Body */}
      {surface === 'app' && (
        <DesktopApp
          theme={theme}
          palette={palette}
          now={now}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onThemeChange={setTheme}
          onOpenFlyout={() => setSurface('flyout')}
          ringView={ringView}
          onRingViewChange={setRingView}
          battery={battery}
          baseMode={baseMode}
          speakThru={speakThru}
          onToggleSpeakThru={handleToggleSpeakThru}
          onSelectBaseMode={handleSelectBaseMode}
          onCycleNextHexMode={handleCycleNextHexMode}
          onPollMode={handlePollMode}
          onPollBattery={handlePollBattery}
          onReconnect={handleReconnect}
          onClearLog={() => {
            setPacketLog([]);
            showToast('Packet log cleared');
          }}
          soundPersonalisation={soundPersonalisation}
          onPersonalisationChange={handlePersonalisationChange}
          personalisationIntensity={personalisationIntensity}
          onIntensityChange={setPersonalisationIntensity}
          eqEnabled={eqEnabled}
          onToggleEqEnabled={setEqEnabled}
          eqPreset={eqPreset}
          allPresets={allPresets}
          onSelectPreset={handleSelectPreset}
          onSavePreset={handleSavePreset}
          onDeletePreset={handleDeletePreset}
          eqBands={eqBands}
          onBandChange={handleBandChange}
          eqSlot={eqSlot}
          onToggleEqSlot={handleToggleEqSlot}
          onResetFlat={handleResetFlat}
          preamp={preamp}
          onPreampChange={setPreamp}
          bassWarmth={bassWarmth}
          onBassWarmthChange={setBassWarmth}
          appRules={appRules}
          appRulesEnabled={appRulesEnabled}
          onToggleAppRulesEnabled={setAppRulesEnabled}
          onToggleAppRule={(id) =>
            setAppRules((prev) =>
              prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)),
            )
          }
          notchBackdrop={notchBackdrop}
          onNotchBackdropChange={setNotchBackdrop}
          packetLog={packetLog}
          onToast={showToast}
        />
      )}

      {surface === 'flyout' && (
        <TaskbarFlyout
          theme={theme}
          palette={palette}
          now={now}
          battery={battery}
          baseMode={baseMode}
          speakThru={speakThru}
          onToggleSpeakThru={handleToggleSpeakThru}
          onSelectBaseMode={handleSelectBaseMode}
          soundPersonalisation={soundPersonalisation}
          onPersonalisationChange={handlePersonalisationChange}
          volume={volume}
          onVolumeChange={setVolume}
          outputDevice={outputDevice}
          onOutputDeviceChange={(dev) => {
            setOutputDevice(dev);
            showToast(`Output: ${dev}`);
          }}
          session={activeSession}
          isPlaying={isPlaying}
          trackTime={trackTime}
          shuffle={shuffle}
          onTogglePlay={handleTogglePlay}
          onSeek={setTrackTime}
          onPrev={handlePrevTrack}
          onNext={handleNextTrack}
          onToggleShuffle={() => setShuffle((s) => !s)}
          onCycleSession={handleCycleSession}
          onOpenSoundSettings={() => {
            setSurface('app');
            setActiveTab('eq');
          }}
          onOpenFullApp={() => {
            setSurface('app');
            setActiveTab('overview');
          }}
          onToast={showToast}
        />
      )}

      {surface === 'notch' && (
        <DynamicNotch
          theme={theme}
          palette={palette}
          now={now}
          notchView={notchView}
          onNotchViewChange={setNotchView}
          notchBackdrop={notchBackdrop}
          onNotchBackdropChange={setNotchBackdrop}
          battery={battery}
          session={activeSession}
          isPlaying={isPlaying}
          trackTime={trackTime}
          shuffle={shuffle}
          volume={volume}
          onVolumeChange={setVolume}
          onTogglePlay={handleTogglePlay}
          onSeek={setTrackTime}
          onPrev={handlePrevTrack}
          onNext={handleNextTrack}
          onToggleShuffle={() => setShuffle((s) => !s)}
          onCycleSession={handleCycleSession}
        />
      )}

      {/* Transient bottom-right toast inside simulator frame */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute bottom-3 right-3 z-40 rounded-lg border px-3 py-1.5 font-mono text-[10px] font-semibold shadow-lg"
          style={{
            backgroundColor: palette.isDark ? '#1B1F27' : '#111318',
            borderColor: ACCENT,
            color: '#FFFFFF',
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
