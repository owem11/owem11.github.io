import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BatteryCharging,
  Bluetooth,
  Check,
  ChevronDown,
  Headphones,
  Pause,
  Play,
  Speaker,
  Volume2,
  Waves,
} from 'lucide-react';
import { useSimActive } from '../hooks/useSimActive';
import type { SimulatorProps } from './index';

type AncMode = 'ANC' | 'Ambient' | 'SpeakThru' | 'Off';
type EqPresetId = 'balanced' | 'bass' | 'vocal' | 'studio' | 'latenight';

interface EqPreset {
  id: EqPresetId;
  name: string;
  lowDb: number;
  midDb: number;
  highDb: number;
  curve: number[]; // 7 normalized points from -1..1 for mini SVG
}

const ANC_MODES: Array<{ id: AncMode; desc: string; damp: number; spread: number }> = [
  { id: 'ANC', desc: 'Adaptive noise cancellation · -38 dB', damp: 0.42, spread: 0.65 },
  { id: 'Ambient', desc: 'Pass-through mics active · Natural', damp: 0.88, spread: 1.05 },
  { id: 'SpeakThru', desc: 'Auto-ducking on voice detection', damp: 0.65, spread: 0.85 },
  { id: 'Off', desc: 'Passive isolation only', damp: 1.0, spread: 0.92 },
];

const EQ_PRESETS: EqPreset[] = [
  { id: 'balanced', name: 'Balanced', lowDb: 0, midDb: 0, highDb: 0, curve: [0, 0.05, 0, -0.05, 0, 0.08, 0] },
  { id: 'bass', name: 'Bass Boost', lowDb: 9, midDb: -1, highDb: 1, curve: [0.85, 0.72, 0.25, -0.1, -0.05, 0.1, 0.12] },
  { id: 'vocal', name: 'Vocal', lowDb: -3, midDb: 7, highDb: 3, curve: [-0.35, -0.15, 0.35, 0.78, 0.55, 0.25, 0.1] },
  { id: 'studio', name: 'Studio', lowDb: 2, midDb: 1, highDb: 5, curve: [0.22, 0.12, 0.05, 0.1, 0.25, 0.5, 0.42] },
  { id: 'latenight', name: 'Late Night', lowDb: 4, midDb: -3, highDb: -6, curve: [0.45, 0.35, 0.05, -0.22, -0.35, -0.58, -0.72] },
];

const OUTPUT_DEVICES = [
  { id: 'nirvana', label: 'boAt Nirvana Lucid (Stereo)' },
  { id: 'speakers', label: 'Laptop Speakers (Realtek)' },
  { id: 'hdmi', label: 'External Monitor (HDMI)' },
] as const;

interface AudioEngine {
  ctx: AudioContext;
  masterGain: GainNode;
  lowFilter: BiquadFilterNode;
  midFilter: BiquadFilterNode;
  highFilter: BiquadFilterNode;
  oscillators: OscillatorNode[];
}

function buildCurvePath(points: number[]): string {
  const w = 96;
  const h = 28;
  const midY = h / 2;
  return points
    .map((p, idx) => {
      const x = (idx / (points.length - 1)) * w;
      const y = midY - p * 10;
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

export default function NirvanaSim({ isActive }: SimulatorProps) {
  const simActive = useSimActive(isActive);
  const [isPlaying, setIsPlaying] = useState(false);
  const [ancMode, setAncMode] = useState<AncMode>('ANC');
  const [eqId, setEqId] = useState<EqPresetId>('balanced');
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(OUTPUT_DEVICES[0].id);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<AudioEngine | null>(null);
  const rafRef = useRef<number | null>(null);
  const phaseRef = useRef(0);

  const activePreset = useMemo(
    () => EQ_PRESETS.find((p) => p.id === eqId) ?? EQ_PRESETS[0],
    [eqId],
  );
  const activeAnc = useMemo(
    () => ANC_MODES.find((m) => m.id === ancMode) ?? ANC_MODES[0],
    [ancMode],
  );
  const selectedDevice = useMemo(
    () => OUTPUT_DEVICES.find((d) => d.id === selectedDeviceId) ?? OUTPUT_DEVICES[0],
    [selectedDeviceId],
  );

  // Close dropdown on outside click
  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [dropdownOpen]);

  // Helper to lazily create the Web Audio synth chain on user gesture
  const ensureAudioEngine = (): AudioEngine | null => {
    if (audioRef.current) return audioRef.current;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const lowFilter = ctx.createBiquadFilter();
    lowFilter.type = 'lowshelf';
    lowFilter.frequency.value = 220;
    lowFilter.gain.value = activePreset.lowDb;

    const midFilter = ctx.createBiquadFilter();
    midFilter.type = 'peaking';
    midFilter.frequency.value = 1100;
    midFilter.Q.value = 0.9;
    midFilter.gain.value = activePreset.midDb;

    const highFilter = ctx.createBiquadFilter();
    highFilter.type = 'highshelf';
    highFilter.frequency.value = 3800;
    highFilter.gain.value = activePreset.highDb;

    const softLp = ctx.createBiquadFilter();
    softLp.type = 'lowpass';
    softLp.frequency.value = 1650;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0;

    lowFilter.connect(midFilter);
    midFilter.connect(highFilter);
    highFilter.connect(softLp);
    softLp.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Warm ambient major-7th synth chord (zero external audio files)
    const chordFreqs: Array<{ freq: number; type: OscillatorType; gain: number }> = [
      { freq: 110.0, type: 'sawtooth', gain: 0.24 }, // A2 bass body so bass EQ is audible
      { freq: 220.0, type: 'triangle', gain: 0.22 }, // A3
      { freq: 277.18, type: 'sine', gain: 0.2 },     // C#4
      { freq: 329.63, type: 'triangle', gain: 0.16 }, // E4
    ];

    const oscillators = chordFreqs.map(({ freq, type, gain }) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      osc.detune.value = (freq % 5) * 1.4 - 3;
      const g = ctx.createGain();
      g.gain.value = gain;
      osc.connect(g);
      g.connect(lowFilter);
      osc.start();
      return osc;
    });

    const engine: AudioEngine = {
      ctx,
      masterGain,
      lowFilter,
      midFilter,
      highFilter,
      oscillators,
    };
    audioRef.current = engine;
    return engine;
  };

  // Ramp EQ filters smoothly whenever preset changes
  useEffect(() => {
    const engine = audioRef.current;
    if (!engine) return;
    const now = engine.ctx.currentTime;
    engine.lowFilter.gain.setTargetAtTime(activePreset.lowDb, now, 0.06);
    engine.midFilter.gain.setTargetAtTime(activePreset.midDb, now, 0.06);
    engine.highFilter.gain.setTargetAtTime(activePreset.highDb, now, 0.06);
  }, [activePreset]);

  // Smoothly ramp gain & suspend AudioContext when paused or !simActive
  useEffect(() => {
    const engine = audioRef.current;
    if (!engine) return;

    const now = engine.ctx.currentTime;
    if (isPlaying && simActive) {
      if (engine.ctx.state === 'suspended') {
        void engine.ctx.resume();
      }
      engine.masterGain.gain.cancelScheduledValues(now);
      engine.masterGain.gain.setTargetAtTime(0.085, now, 0.08);
    } else {
      engine.masterGain.gain.cancelScheduledValues(now);
      engine.masterGain.gain.setTargetAtTime(0, now, 0.05);
      const timer = window.setTimeout(() => {
        if (audioRef.current && audioRef.current.ctx.state === 'running' && (!isPlaying || !simActive)) {
          void audioRef.current.ctx.suspend();
        }
      }, 220);
      if (!simActive && isPlaying) {
        setIsPlaying(false);
      }
      return () => window.clearTimeout(timer);
    }
  }, [isPlaying, simActive]);

  // Close AudioContext cleanly on unmount
  useEffect(() => {
    return () => {
      const engine = audioRef.current;
      if (engine) {
        engine.oscillators.forEach((osc) => {
          try {
            osc.stop();
          } catch {
            // already stopped
          }
        });
        void engine.ctx.close();
        audioRef.current = null;
      }
    };
  }, []);

  const handleToggleAudio = () => {
    if (!isPlaying) {
      const engine = ensureAudioEngine();
      if (engine && engine.ctx.state === 'suspended') {
        void engine.ctx.resume();
      }
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
    }
  };

  // Animated translucent waveform canvas (pauses cleanly when !simActive)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const speed = isPlaying ? 2.4 : 0.65;
      if (simActive) {
        phaseRef.current += dt * speed;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Horizontal baseline grid hairlines
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      const waves = [
        { amp: 24, freq: 1.5, phaseShift: 0, color: 'rgba(91, 61, 245, 0.85)', width: 2.6 },
        { amp: 17, freq: 2.2, phaseShift: 1.4, color: 'rgba(56, 189, 248, 0.62)', width: 2.0 },
        { amp: 12, freq: 3.1, phaseShift: 2.8, color: 'rgba(255, 255, 255, 0.28)', width: 1.5 },
      ];

      const eqLift = 1 + (activePreset.lowDb * 0.03 + activePreset.highDb * 0.02);
      const activity = isPlaying ? 1.0 : 0.34;

      waves.forEach((wave) => {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 6) {
          const norm = x / w;
          const env = Math.sin(norm * Math.PI);
          const curveBias =
            activePreset.curve[
              Math.min(
                activePreset.curve.length - 1,
                Math.floor(norm * activePreset.curve.length),
              )
            ] * 8;
          const y =
            h / 2 +
            Math.sin(norm * Math.PI * 2 * wave.freq * activeAnc.spread + phaseRef.current + wave.phaseShift) *
              wave.amp *
              activeAnc.damp *
              eqLift *
              activity *
              env -
            curveBias * 0.65 * env;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = wave.color;
        ctx.lineWidth = wave.width;
        ctx.stroke();
      });

      if (simActive) {
        rafRef.current = requestAnimationFrame(drawFrame);
      }
    };

    // Always paint at least one crisp frame
    drawFrame(performance.now());

    if (!simActive) {
      return;
    }

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [activeAnc, activePreset, isPlaying, simActive]);

  const batteries = [
    { label: 'L', pct: 88, icon: Headphones },
    { label: 'Case', pct: 64, icon: BatteryCharging },
    { label: 'R', pct: 85, icon: Headphones },
  ];

  return (
    <div
      className="relative flex h-full flex-1 flex-col justify-between overflow-hidden bg-[#0B0D14] p-4 text-[#F4F1EA] sm:p-5"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 70% 55% at 50% 28%, rgba(91, 61, 245, 0.28), transparent 72%), radial-gradient(ellipse 40% 35% at 82% 80%, rgba(56, 189, 248, 0.14), transparent 70%)',
      }}
    >
      {/* Top Row: Connection Pill + Translucent Glassmorphic Media Notch + Output Dropdown */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Connection Status Pill */}
        <div
          title="RFCOMM Ch 3 · Fast Pair 0xFE2C · AB1562EU"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 font-mono text-[10px] font-semibold text-[#F4F1EA]/90 backdrop-blur-md"
        >
          <span className="h-2 w-2 rounded-full bg-[#00E676] shadow-[0_0_8px_#00E676]" />
          <Bluetooth className="h-3 w-3 text-[#38BDF8]" />
          <span className="truncate">boAt Nirvana Lucid · Connected</span>
        </div>

        {/* Glassmorphic Media Notch */}
        <div className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 backdrop-blur-md shadow-[0_6px_24px_rgba(0,0,0,0.35)]">
          <button
            type="button"
            onClick={handleToggleAudio}
            aria-pressed={isPlaying}
            aria-label={isPlaying ? 'Pause audio preview' : 'Preview audio'}
            className="inline-flex h-6 items-center gap-1 rounded-full bg-[#5B3DF5] px-2.5 font-mono text-[10px] font-bold text-white transition-transform hover:scale-[1.03] cursor-pointer"
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{isPlaying ? 'Pause' : 'Preview audio'}</span>
          </button>

          <span className="hidden text-[11px] font-medium text-[#F4F1EA]/90 sm:inline">
            Midnight Drive · Synth Loop
          </span>

          {/* Tiny 5-bar equalizer */}
          <span className="flex h-3.5 items-end gap-[2px]" aria-hidden="true">
            {[0.45, 0.9, 0.65, 1, 0.55].map((heightRatio, idx) => (
              <span
                key={idx}
                className={`w-[2.5px] rounded-full bg-[#38BDF8] transition-all duration-200 ${
                  isPlaying && simActive ? 'animate-pulse' : 'opacity-40'
                }`}
                style={{
                  height: isPlaying && simActive ? `${Math.round(heightRatio * 14)}px` : '4px',
                  animationDelay: `${idx * 110}ms`,
                }}
              />
            ))}
          </span>
        </div>

        {/* Explicit Click-Only Audio Output Device Dropdown (NO onWheel handler) */}
        <div ref={dropdownRef} className="relative">
          <div className="mb-0.5 text-right font-mono text-[9px] uppercase tracking-wider text-white/45">
            Output (click to switch)
          </div>
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            aria-expanded={dropdownOpen}
            aria-haspopup="listbox"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-white/15 bg-white/8 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#F4F1EA]/90 backdrop-blur-md hover:border-white/30 cursor-pointer"
          >
            <Speaker className="h-3 w-3 shrink-0 text-[#A594FF]" />
            <span className="max-w-[140px] truncate">{selectedDevice.label}</span>
            <ChevronDown className={`h-3 w-3 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {dropdownOpen && (
            <div
              role="listbox"
              aria-label="Audio output devices"
              className="absolute right-0 z-20 mt-1.5 w-56 overflow-hidden rounded-[10px] border border-white/20 bg-[#151828]/95 p-1 shadow-[0_12px_32px_rgba(0,0,0,0.5)] backdrop-blur-md"
            >
              {OUTPUT_DEVICES.map((device) => {
                const selected = device.id === selectedDeviceId;
                return (
                  <button
                    key={device.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      setSelectedDeviceId(device.id);
                      setDropdownOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-[7px] px-2.5 py-2 text-left font-mono text-[10px] transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#5B3DF5] text-white'
                        : 'text-[#F4F1EA]/80 hover:bg-white/10'
                    }`}
                  >
                    <span className="truncate">{device.label}</span>
                    {selected && <Check className="h-3 w-3 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Center: Live Animated Waveform Canvas */}
      <div className="my-3 flex flex-col rounded-[12px] border border-white/12 bg-white/[0.04] p-3 backdrop-blur-sm">
        <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-white/55">
          <span className="inline-flex items-center gap-1.5">
            <Waves className="h-3.5 w-3.5 text-[#A594FF]" />
            DSP Stage · {activePreset.name} EQ
          </span>
          <span className="inline-flex items-center gap-1">
            <Volume2 className="h-3 w-3 text-[#38BDF8]" />
            {isPlaying ? 'SYNTH ACTIVE (3-BAND EQ)' : 'SILENT PREVIEW'}
          </span>
        </div>
        <canvas
          ref={canvasRef}
          width={680}
          height={110}
          className="h-[104px] w-full"
        />
      </div>

      {/* Middle Row: Battery Telemetry + ANC Segmented Control */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1.15fr]">
        {/* L / Case / R Battery Readouts */}
        <div className="grid grid-cols-3 gap-2 rounded-[10px] border border-white/12 bg-white/[0.05] p-3">
          {batteries.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between font-mono text-[10px] text-white/65">
                  <span className="inline-flex items-center gap-1">
                    <Icon className="h-3 w-3 text-[#A594FF]" />
                    {item.label}
                  </span>
                  <span className="font-bold text-white">{item.pct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#00E676]"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Noise Control Segmented Pills */}
        <div className="flex flex-col justify-between rounded-[10px] border border-white/12 bg-white/[0.05] p-3">
          <div className="grid grid-cols-4 gap-1 rounded-[8px] bg-black/35 p-1">
            {ANC_MODES.map((mode) => {
              const active = mode.id === ancMode;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setAncMode(mode.id)}
                  aria-pressed={active}
                  className={`rounded-[6px] px-1.5 py-1.5 font-mono text-[10px] font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#5B3DF5] text-white shadow-[0_0_12px_rgba(91,61,245,0.55)]'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  {mode.id}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 truncate text-center font-mono text-[10px] text-white/60">
            {activeAnc.desc}
          </p>
        </div>
      </div>

      {/* Bottom Row: 5 EQ Preset Cards with mini SVG curves */}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {EQ_PRESETS.map((preset) => {
          const active = preset.id === eqId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => setEqId(preset.id)}
              aria-pressed={active}
              className={`flex flex-col items-start gap-1 rounded-[10px] border p-2.5 text-left transition-all cursor-pointer ${
                active
                  ? 'border-[#5B3DF5] bg-[#5B3DF5]/22 shadow-[0_0_18px_rgba(91,61,245,0.38)]'
                  : 'border-white/12 bg-white/[0.04] hover:border-white/30'
              }`}
            >
              <svg
                viewBox="0 0 96 28"
                className="h-7 w-full"
                aria-hidden="true"
              >
                <line
                  x1="0"
                  y1="14"
                  x2="96"
                  y2="14"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="1"
                />
                <path
                  d={buildCurvePath(preset.curve)}
                  fill="none"
                  stroke={active ? '#38BDF8' : '#A594FF'}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="font-mono text-[11px] font-bold text-white">
                {preset.name}
              </span>
              <span className="font-mono text-[9px] text-white/50">
                {preset.lowDb > 0 ? `+${preset.lowDb}` : preset.lowDb}/
                {preset.midDb > 0 ? `+${preset.midDb}` : preset.midDb}/
                {preset.highDb > 0 ? `+${preset.highDb}` : preset.highDb} dB
              </span>
            </button>
          );
        })}
      </div>

      {/* Subtle footer helper */}
      <p className="mt-2 text-center font-mono text-[9px] text-white/40">
        RFCOMM Ch 3 · Fast Pair 0xFE2C · AB1562EU · Real Web Audio 3-band EQ preview (no external files)
      </p>
    </div>
  );
}
