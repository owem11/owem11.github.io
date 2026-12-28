import { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, Pause, Play, ShieldAlert, ShieldCheck, ShieldQuestion, Volume2 } from 'lucide-react';
import { useSimActive } from '../hooks/useSimActive';
import type { SimulatorProps } from './index';

type ClipId = 'interview' | 'keynote' | 'podcast';

interface ClipSpec {
  id: ClipId;
  filename: string;
  label: string;
  visualBase: number;
  visualPeak: number;
  audioBase: number;
  audioPeak: number;
  spikeWindows: Array<[number, number]>;
  audioAnomalyWindows: Array<[number, number]>;
  seed: number;
}

const DURATION = 6.0;
const FPS = 30;
const TOTAL_FRAMES = 180;
const SPEC_COLS = 56;

const CLIPS: ClipSpec[] = [
  {
    id: 'interview',
    filename: 'Interview_01.mp4',
    label: 'Real',
    visualBase: 0.08,
    visualPeak: 0.14,
    audioBase: 0.06,
    audioPeak: 0.11,
    spikeWindows: [],
    audioAnomalyWindows: [],
    seed: 1.3,
  },
  {
    id: 'keynote',
    filename: 'Keynote_Swap.mp4',
    label: 'Deepfake',
    visualBase: 0.72,
    visualPeak: 0.24,
    audioBase: 0.14,
    audioPeak: 0.15,
    spikeWindows: [
      [0.8, 2.7],
      [3.4, 5.4],
    ],
    audioAnomalyWindows: [[4.3, 4.9]],
    seed: 3.7,
  },
  {
    id: 'podcast',
    filename: 'Podcast_Clone.mp4',
    label: 'A/V Fake',
    visualBase: 0.76,
    visualPeak: 0.21,
    audioBase: 0.68,
    audioPeak: 0.28,
    spikeWindows: [
      [0.5, 2.6],
      [3.1, 5.8],
    ],
    audioAnomalyWindows: [
      [0.9, 2.9],
      [3.6, 5.7],
    ],
    seed: 6.1,
  },
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function inWindows(t: number, windows: Array<[number, number]>): number {
  let maxStrength = 0;
  for (const [start, end] of windows) {
    if (t >= start && t <= end) {
      const center = (start + end) / 2;
      const half = Math.max((end - start) / 2, 0.1);
      const bell = 1 - Math.pow((t - center) / half, 2) * 0.45;
      maxStrength = Math.max(maxStrength, clamp01(bell));
    }
  }
  return maxStrength;
}

function getTelemetry(clip: ClipSpec, t: number) {
  const waveV = 0.5 + 0.5 * Math.sin(t * 2.1 + clip.seed) * Math.cos(t * 0.9);
  const waveA = 0.5 + 0.5 * Math.sin(t * 2.8 + clip.seed * 1.4);

  const vSpike = inWindows(t, clip.spikeWindows);
  const aSpike = inWindows(t, clip.audioAnomalyWindows);

  const visual = clamp01(
    clip.visualBase + clip.visualPeak * (0.45 * waveV + 0.55 * vSpike),
  );
  const audio = clamp01(
    clip.audioBase + clip.audioPeak * (0.4 * waveA + 0.6 * aSpike),
  );
  const fused = clamp01(visual * 0.58 + audio * 0.42);

  let verdict: 'AUTHENTIC' | 'SUSPICIOUS' | 'DEEPFAKE' = 'AUTHENTIC';
  if (fused >= 0.6) verdict = 'DEEPFAKE';
  else if (fused >= 0.34) verdict = 'SUSPICIOUS';

  return {
    visual,
    audio,
    fused,
    visualPct: Math.round(visual * 100),
    audioPct: Math.round(audio * 100),
    fusedPct: Math.round(fused * 100),
    verdict,
    hasVisualSpike: vSpike > 0.25,
    hasAudioSpike: aSpike > 0.25,
  };
}

export default function DeepfakeSim({ isActive }: SimulatorProps) {
  const simActive = useSimActive(isActive);
  const [selectedClipId, setSelectedClipId] = useState<ClipId>('keynote');
  const [currentTime, setCurrentTime] = useState<number>(1.8);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [heatmapOn, setHeatmapOn] = useState<boolean>(true);

  const faceCanvasRef = useRef<HTMLCanvasElement>(null);
  const specCanvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  const clip = useMemo(
    () => CLIPS.find((c) => c.id === selectedClipId) ?? CLIPS[1],
    [selectedClipId],
  );
  const telemetry = useMemo(
    () => getTelemetry(clip, currentTime),
    [clip, currentTime],
  );

  // Auto-pause when scrolled away or tab hidden
  useEffect(() => {
    if (!simActive && isPlaying) {
      setIsPlaying(false);
    }
  }, [simActive, isPlaying]);

  // Deterministic playback RAF loop (strictly paused when !isPlaying or !simActive)
  useEffect(() => {
    if (!isPlaying || !simActive) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastFrameRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = Math.min((now - lastFrameRef.current) / 1000, 0.05);
      lastFrameRef.current = now;

      setCurrentTime((prev) => {
        const next = prev + dt;
        return next >= DURATION ? 0 : next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastFrameRef.current = null;
    };
  }, [isPlaying, simActive]);

  // Draw Face-Scan Viewport
  useEffect(() => {
    const canvas = faceCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Dark viewfinder background
    ctx.fillStyle = '#0D0E16';
    ctx.fillRect(0, 0, w, h);

    // Subtle forensic grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Subtle deterministic head sway / blink / lip motion
    const t = currentTime;
    const swayX = Math.sin(t * 1.4 + clip.seed) * 7;
    const swayY = Math.cos(t * 1.1 + clip.seed) * 3.5;
    const blinkCycle = (t + clip.seed * 0.4) % 3.1;
    const eyeOpen = blinkCycle < 0.14 ? 0.18 : 1;
    const mouthOpen = 3 + 7 * Math.abs(Math.sin(t * 5.6 + clip.seed));

    const cx = w / 2 + swayX;
    const cy = h / 2 - 4 + swayY;

    // Shoulders silhouette
    ctx.fillStyle = '#191C2B';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 128, 108, 62, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 241, 234, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Neck
    ctx.fillStyle = '#1E2235';
    ctx.fillRect(cx - 22, cy + 56, 44, 34);

    // Head oval contour
    ctx.fillStyle = '#202438';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 241, 234, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Stylized geometric hairline
    ctx.strokeStyle = 'rgba(244, 241, 234, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 58, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    // Wireframe nose bridge + jaw lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22);
    ctx.lineTo(cx, cy + 14);
    ctx.lineTo(cx - 10, cy + 18);
    ctx.moveTo(cx, cy + 14);
    ctx.lineTo(cx + 10, cy + 18);
    ctx.stroke();

    // Eyes
    [-23, 23].forEach((ex) => {
      ctx.fillStyle = '#0D0E16';
      ctx.beginPath();
      ctx.ellipse(cx + ex, cy - 14, 11, 5.5 * eyeOpen + 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      if (eyeOpen > 0.3) {
        ctx.fillStyle = clip.id === 'interview' ? '#38BDF8' : '#FF3358';
        ctx.beginPath();
        ctx.arc(cx + ex, cy - 14, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Mouth contour
    ctx.fillStyle = '#0D0E16';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 36, 19, mouthOpen * 0.55 + 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 241, 234, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // XceptionNet Heatmap Overlay
    if (heatmapOn) {
      const heatAlpha = clip.id === 'interview' ? 0.14 : 0.25 + telemetry.visual * 0.5;
      const zones: Array<[number, number, number, string]> =
        clip.id === 'interview'
          ? [
              [cx, cy, 68, `rgba(0, 184, 107, ${heatAlpha})`],
            ]
          : [
              [cx - 23, cy - 14, 34, `rgba(255, 179, 0, ${heatAlpha})`],
              [cx + 23, cy - 14, 34, `rgba(255, 51, 88, ${heatAlpha})`],
              [cx, cy + 36, 42, `rgba(255, 51, 88, ${heatAlpha * 0.95})`],
              [cx - 46, cy + 44, 34, `rgba(255, 145, 0, ${heatAlpha * 0.72})`],
              [cx + 46, cy + 44, 34, `rgba(255, 145, 0, ${heatAlpha * 0.72})`],
            ];

      zones.forEach(([zx, zy, radius, color]) => {
        const grad = ctx.createRadialGradient(zx, zy, 2, zx, zy, radius);
        grad.addColorStop(0, color);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(zx, zy, radius, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 14 Facial landmark dots
    const landmarks: Array<[number, number]> = [
      [-48, -6], [-34, -26], [-12, -26], [12, -26], [34, -26], [48, -6],
      [-23, -14], [23, -14],
      [0, 12],
      [-20, 36], [0, 34], [20, 36],
      [-34, 58], [0, 72], [34, 58],
    ];
    landmarks.forEach(([lx, ly], idx) => {
      ctx.fillStyle =
        clip.id !== 'interview' && idx >= 6 && idx <= 11
          ? '#FFD426'
          : '#38BDF8';
      ctx.beginPath();
      ctx.arc(cx + lx, cy + ly, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Target bounding box around face
    const bx = cx - 78;
    const by = cy - 94;
    const bw = 156;
    const bh = 186;
    const boxColor =
      telemetry.verdict === 'DEEPFAKE'
        ? '#FF3358'
        : telemetry.verdict === 'SUSPICIOUS'
          ? '#FFD426'
          : '#00B86B';
    ctx.strokeStyle = boxColor;
    ctx.lineWidth = 2;
    const corner = 18;
    ctx.beginPath();
    ctx.moveTo(bx, by + corner); ctx.lineTo(bx, by); ctx.lineTo(bx + corner, by);
    ctx.moveTo(bx + bw - corner, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + corner);
    ctx.moveTo(bx, by + bh - corner); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + corner, by + bh);
    ctx.moveTo(bx + bw - corner, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by + bh - corner);
    ctx.stroke();

    // Sweeping scanline while playing
    if (isPlaying && simActive) {
      const scanY = by + ((t * 145) % bh);
      ctx.strokeStyle = 'rgba(255, 212, 38, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx, scanY);
      ctx.lineTo(bx + bw, scanY);
      ctx.stroke();
    }

    // Viewfinder HUD tags
    ctx.fillStyle = boxColor;
    ctx.fillRect(bx, by - 22, 118, 18);
    ctx.fillStyle = telemetry.verdict === 'SUSPICIOUS' ? '#11111F' : '#FFFFFF';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(`ROI ${telemetry.visualPct}% ANOM`, bx + 7, by - 13);

    ctx.fillStyle = 'rgba(244, 241, 234, 0.65)';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillText(heatmapOn ? 'HEATMAP: XCEPTION' : 'HEATMAP: OFF', 12, 16);
    ctx.textAlign = 'right';
    ctx.fillText(`REC ${clip.filename}`, w - 12, 16);
    ctx.textAlign = 'left';
  }, [clip, currentTime, heatmapOn, isPlaying, simActive, telemetry]);

  // Draw ResNet-18 Audio Spectrogram Strip
  useEffect(() => {
    const canvas = specCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#0D0E16';
    ctx.fillRect(0, 0, w, h);

    const colW = w / SPEC_COLS;
    for (let i = 0; i < SPEC_COLS; i += 1) {
      const colTime = (i / SPEC_COLS) * DURATION;
      const anom = inWindows(colTime, clip.audioAnomalyWindows);
      const baseAmp =
        0.22 +
        0.52 *
          Math.abs(Math.sin(i * 0.43 + clip.seed) * Math.cos(i * 0.19 + 0.5));
      const amp = clamp01(baseAmp + (clip.id === 'podcast' ? anom * 0.35 : anom * 0.12));
      const barH = Math.max(8, amp * (h - 14));
      const isFlagged = clip.id !== 'interview' && anom > 0.25;

      // Vertical intensity blocks mimicking mel spectrogram
      const rows = 8;
      const litRows = Math.max(1, Math.round((barH / h) * rows));
      const cellH = (h - 8) / rows;
      for (let r = 0; r < litRows; r += 1) {
        const y = h - 4 - (r + 1) * cellH;
        if (isFlagged && r >= 2) {
          ctx.fillStyle = r >= 5 ? '#FF3358' : '#FFD426';
        } else {
          ctx.fillStyle = r >= 5 ? '#38BDF8' : '#2563EB';
        }
        ctx.fillRect(i * colW + 1.5, y + 1, Math.max(2, colW - 3), cellH - 2);
      }
    }

    // Playhead synced to currentTime
    const headX = (currentTime / DURATION) * w;
    ctx.strokeStyle = '#FFD426';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(headX, 0);
    ctx.lineTo(headX, h);
    ctx.stroke();

    ctx.fillStyle = '#FFD426';
    ctx.beginPath();
    ctx.moveTo(headX - 5, 0);
    ctx.lineTo(headX + 5, 0);
    ctx.lineTo(headX, 7);
    ctx.closePath();
    ctx.fill();
  }, [clip, currentTime]);

  const frameNumber = Math.min(TOTAL_FRAMES, Math.round(currentTime * FPS));
  const verdictBadge =
    telemetry.verdict === 'DEEPFAKE'
      ? {
          label: 'DEEPFAKE',
          cls: 'border-[#11111F] bg-[#FF3358] text-white',
          Icon: ShieldAlert,
        }
      : telemetry.verdict === 'SUSPICIOUS'
        ? {
            label: 'SUSPICIOUS',
            cls: 'border-[#11111F] bg-[#FFD426] text-[#11111F]',
            Icon: ShieldQuestion,
          }
        : {
            label: 'AUTHENTIC',
            cls: 'border-[#11111F] bg-[#00B86B] text-[#11111F]',
            Icon: ShieldCheck,
          };
  const VerdictIcon = verdictBadge.Icon;

  return (
    <div className="flex h-full flex-1 flex-col justify-between bg-[#12131C] p-4 text-[#F4F1EA] sm:p-5">
      {/* Top: Sample Clip Picker + Heatmap Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Sample video clips">
          {CLIPS.map((item) => {
            const active = item.id === selectedClipId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedClipId(item.id);
                  setCurrentTime(1.8);
                }}
                className={`inline-flex items-center gap-1.5 rounded-[7px] border-2 px-2.5 py-1.5 font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#FF3358] bg-[#FF3358] text-white'
                    : 'border-white/15 bg-[#1C1E2E] text-[#F4F1EA]/80 hover:border-white/40'
                }`}
              >
                <span className="truncate">{item.filename}</span>
                <span
                  className={`rounded px-1 py-0.5 text-[9px] uppercase ${
                    active ? 'bg-[#11111F]/40 text-white' : 'bg-white/10 text-[#F4F1EA]/65'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setHeatmapOn((prev) => !prev)}
          aria-pressed={heatmapOn}
          className={`inline-flex items-center gap-1.5 rounded-[7px] border-2 px-3 py-1.5 font-mono text-[11px] font-bold transition-colors cursor-pointer ${
            heatmapOn
              ? 'border-[#FFD426] bg-[#FFD426] text-[#11111F]'
              : 'border-white/20 bg-[#1C1E2E] text-[#F4F1EA]/75 hover:border-white/45'
          }`}
        >
          {heatmapOn ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          Heatmap {heatmapOn ? 'ON' : 'OFF'}
        </button>
      </div>

      {/* Main Split: Face-Scan Viewport + Late-Fusion Telemetry */}
      <div className="mt-4 grid flex-1 grid-cols-1 gap-4 md:grid-cols-[1.3fr_1fr]">
        {/* Face-Scan Viewport */}
        <div className="flex flex-col justify-between overflow-hidden rounded-[10px] border-2 border-[#11111F] bg-[#0D0E16]">
          <canvas
            ref={faceCanvasRef}
            width={460}
            height={285}
            className="h-full max-h-[285px] w-full object-contain"
          />
        </div>

        {/* Late-Fusion Score Panel */}
        <div className="flex flex-col justify-between rounded-[10px] border-2 border-white/10 bg-[#1A1C2A] p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#F4F1EA]/60">
                Late-Fusion Verdict
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-[6px] border-2 px-2 py-0.5 font-mono text-[10px] font-bold ${verdictBadge.cls}`}
              >
                <VerdictIcon className="h-3 w-3" />
                {verdictBadge.label}
              </span>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-4xl font-bold leading-none text-white">
                {telemetry.fusedPct}%
              </span>
              <span className="font-mono text-[11px] text-[#F4F1EA]/65">
                synthetic risk
              </span>
            </div>

            <div className="mt-2.5 h-3 w-full overflow-hidden rounded-full border border-white/20 bg-[#0D0E16]">
              <div
                className="h-full transition-[width,background-color] duration-150"
                style={{
                  width: `${telemetry.fusedPct}%`,
                  backgroundColor:
                    telemetry.verdict === 'DEEPFAKE'
                      ? '#FF3358'
                      : telemetry.verdict === 'SUSPICIOUS'
                        ? '#FFD426'
                        : '#00B86B',
                }}
              />
            </div>
          </div>

          <div className="mt-4 space-y-3 border-t border-white/10 pt-3.5">
            {/* Visual stream */}
            <div>
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-[#F4F1EA]/80">Visual · XceptionNet + LSTM</span>
                <span className="font-bold text-white">{telemetry.visualPct}%</span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#0D0E16]">
                <div
                  className="h-full bg-[#FF3358] transition-[width] duration-150"
                  style={{ width: `${telemetry.visualPct}%` }}
                />
              </div>
            </div>

            {/* Audio stream */}
            <div>
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-[#F4F1EA]/80">Audio · ResNet-18</span>
                <span className="font-bold text-white">{telemetry.audioPct}%</span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#0D0E16]">
                <div
                  className="h-full bg-[#38BDF8] transition-[width] duration-150"
                  style={{ width: `${telemetry.audioPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10px]">
            <span
              className={`rounded border px-2 py-0.5 ${
                telemetry.hasVisualSpike
                  ? 'border-[#FF3358] bg-[#FF3358]/20 text-[#FF8A9E]'
                  : 'border-white/15 bg-white/5 text-[#F4F1EA]/65'
              }`}
            >
              {telemetry.hasVisualSpike ? 'FACE ARTIFACT SPIKE' : 'FACE STABLE'}
            </span>
            <span
              className={`rounded border px-2 py-0.5 ${
                telemetry.hasAudioSpike
                  ? 'border-[#FFD426] bg-[#FFD426]/20 text-[#FFD426]'
                  : 'border-white/15 bg-white/5 text-[#F4F1EA]/65'
              }`}
            >
              {telemetry.hasAudioSpike ? 'SPECTRAL ANOMALY' : 'AUDIO CLEAN'}
            </span>
          </div>
        </div>
      </div>

      {/* Audio Spectrogram Strip */}
      <div className="mt-4 rounded-[10px] border-2 border-white/10 bg-[#1A1C2A] p-3">
        <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#F4F1EA]/65">
          <span className="inline-flex items-center gap-1.5">
            <Volume2 className="h-3 w-3 text-[#38BDF8]" />
            ResNet-18 Mel Spectrogram (0.0s – 6.0s)
          </span>
          <span className="text-[#FFD426]">
            {clip.id === 'interview' ? 'LOW ANOMALY' : 'CORAL = FLAGGED BAND'}
          </span>
        </div>
        <canvas
          ref={specCanvasRef}
          width={680}
          height={64}
          className="h-[58px] w-full rounded-[6px] border border-white/10"
        />

        {/* Deterministic Transport Controls */}
        <div className="mt-2.5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            className="inline-flex h-8 w-20 shrink-0 items-center justify-center gap-1.5 rounded-[7px] border-2 border-[#11111F] bg-[#FFD426] font-mono text-[11px] font-bold text-[#11111F] cursor-pointer"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          <input
            type="range"
            min={0}
            max={DURATION}
            step={1 / FPS}
            value={currentTime}
            onChange={(e) => setCurrentTime(parseFloat(e.target.value))}
            aria-label="Scrub video timeline"
            className="h-2 flex-1 cursor-pointer accent-[#FF3358]"
          />

          <span className="shrink-0 font-mono text-[11px] font-bold text-[#F4F1EA]">
            {currentTime.toFixed(1).padStart(4, '0')}s · F
            {String(frameNumber).padStart(3, '0')} / {TOTAL_FRAMES}
          </span>
        </div>
      </div>

      {/* Footer Micro-Note */}
      <p className="mt-2.5 text-center font-mono text-[10px] text-[#F4F1EA]/50">
        Simulated browser inference · Full PyTorch pipeline runs on Hugging Face Spaces.
      </p>
    </div>
  );
}
