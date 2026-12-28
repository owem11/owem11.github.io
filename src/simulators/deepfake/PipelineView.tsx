import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import {
  PIPELINE_NODES,
  SCENARIOS,
  type BranchMode,
  type PipelineNodeSpec,
  type ScenarioId,
} from './data';

interface DiagramNodeLayout {
  id: string;
  title: string;
  sub: string;
  x: number;
  y: number;
  w: number;
  h: number;
  branch: 'visual' | 'acoustic' | 'fusion';
  stage: 1 | 2 | 3 | 4;
}

const NODE_W = 108;
const NODE_H = 62;
const VISUAL_Y = 22;
const ACOUSTIC_Y = 136;
const BRANCH_XS = [16, 146, 276, 406, 536];

const DIAGRAM_NODES: DiagramNodeLayout[] = [
  // Top Row — Visual Branch (5 evenly spaced nodes)
  { id: 'v_input', title: 'Input Video', sub: 'MP4 Stream', x: BRANCH_XS[0], y: VISUAL_Y, w: NODE_W, h: NODE_H, branch: 'visual', stage: 1 },
  { id: 'v_frames', title: 'Frame Extract', sub: '10 × 299 × 299', x: BRANCH_XS[1], y: VISUAL_Y, w: NODE_W, h: NODE_H, branch: 'visual', stage: 1 },
  { id: 'v_xception', title: 'XceptionNet', sub: 'Spatial Features', x: BRANCH_XS[2], y: VISUAL_Y, w: NODE_W, h: NODE_H, branch: 'visual', stage: 2 },
  { id: 'v_lstm', title: 'LSTM', sub: 'Temporal Jitter', x: BRANCH_XS[3], y: VISUAL_Y, w: NODE_W, h: NODE_H, branch: 'visual', stage: 2 },
  { id: 'v_emb', title: 'Visual Emb.', sub: '512-D Vector', x: BRANCH_XS[4], y: VISUAL_Y, w: NODE_W, h: NODE_H, branch: 'visual', stage: 3 },

  // Bottom Row — Acoustic Branch (5 evenly spaced nodes)
  { id: 'a_input', title: 'Input Audio', sub: '16 kHz · 3 sec', x: BRANCH_XS[0], y: ACOUSTIC_Y, w: NODE_W, h: NODE_H, branch: 'acoustic', stage: 1 },
  { id: 'a_stft', title: 'STFT', sub: 'Windowed FFT', x: BRANCH_XS[1], y: ACOUSTIC_Y, w: NODE_W, h: NODE_H, branch: 'acoustic', stage: 1 },
  { id: 'a_mel', title: 'Mel-Spec.', sub: '64 × 94 Image', x: BRANCH_XS[2], y: ACOUSTIC_Y, w: NODE_W, h: NODE_H, branch: 'acoustic', stage: 2 },
  { id: 'a_resnet', title: 'ResNet-18', sub: 'Spectral Features', x: BRANCH_XS[3], y: ACOUSTIC_Y, w: NODE_W, h: NODE_H, branch: 'acoustic', stage: 2 },
  { id: 'a_emb', title: 'Acoustic Emb.', sub: '512-D Vector', x: BRANCH_XS[4], y: ACOUSTIC_Y, w: NODE_W, h: NODE_H, branch: 'acoustic', stage: 3 },

  // Right Column — Late-Fusion Engine (3 stacked nodes cleanly centered)
  { id: 'f_concat', title: 'Late Fusion', sub: 'Concat 1024-D', x: 696, y: 79, w: 112, h: 62, branch: 'fusion', stage: 3 },
  { id: 'f_mlp', title: 'MLP Engine', sub: 'Dense·BN·ReLU·Drop', x: 830, y: 28, w: 116, h: 64, branch: 'fusion', stage: 4 },
  { id: 'f_sigmoid', title: 'Sigmoid', sub: 'P(Fake) ≥ 0.5', x: 830, y: 128, w: 116, h: 64, branch: 'fusion', stage: 4 },
];

const VISUAL_FLOW_D =
  'M 124 53 L 146 53 M 254 53 L 276 53 M 384 53 L 406 53 M 514 53 L 536 53';
const VISUAL_PULSE_D = 'M 70 53 L 668 53 L 668 100 L 696 100';
const VISUAL_MERGE_D = 'M 644 53 L 668 53 L 668 100 L 694 100';

const ACOUSTIC_FLOW_D =
  'M 124 167 L 146 167 M 254 167 L 276 167 M 384 167 L 406 167 M 514 167 L 536 167';
const ACOUSTIC_PULSE_D = 'M 70 167 L 668 167 L 668 120 L 696 120';
const ACOUSTIC_MERGE_D = 'M 644 167 L 668 167 L 668 120 L 694 120';

const FUSION_TO_MLP_D = 'M 808 102 L 820 102 L 820 60 L 828 60';
const MLP_TO_SIGMOID_D = 'M 888 92 L 888 126';

const STAGE_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: 'Stage 1/4: Ingest',
  2: 'Stage 2/4: Feature Extract',
  3: 'Stage 3/4: Late Fusion',
  4: 'Stage 4/4: Classify',
};

function getBranchStyle(branch: 'visual' | 'acoustic' | 'fusion') {
  if (branch === 'visual') {
    return {
      fill: '#EFF6FF',
      border: '#93C5FD',
      active: '#2563EB',
      text: '#1E3A8A',
      sub: '#2563EB',
      tagBg: '#DBEAFE',
      tagText: '#1E40AF',
      label: 'VISUAL',
    };
  }
  if (branch === 'acoustic') {
    return {
      fill: '#FFFBEB',
      border: '#FCD34D',
      active: '#D97706',
      text: '#78350F',
      sub: '#B45309',
      tagBg: '#FEF3C7',
      tagText: '#92400E',
      label: 'ACOUSTIC',
    };
  }
  return {
    fill: '#F5F3FF',
    border: '#C4B5FD',
    active: '#7C3AED',
    text: '#4C1D95',
    sub: '#6D28D9',
    tagBg: '#EDE9FE',
    tagText: '#5B21B6',
    label: 'FUSION',
  };
}

export function PipelineView({
  simActive,
  scenarioId,
  onSelectScenario,
  branchMode,
  onSelectBranchMode,
  compressed,
  onToggleCompressed,
}: {
  simActive: boolean;
  scenarioId: ScenarioId;
  onSelectScenario: (id: ScenarioId) => void;
  branchMode: BranchMode;
  onSelectBranchMode: (m: BranchMode) => void;
  compressed: boolean;
  onToggleCompressed: () => void;
}) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('f_concat');
  const [activeStage, setActiveStage] = useState<1 | 2 | 3 | 4>(3);
  const [reducedMotion, setReducedMotion] = useState(false);

  const visualPulsePathRef = useRef<SVGPathElement>(null);
  const acousticPulsePathRef = useRef<SVGPathElement>(null);
  const fusionPulsePathRef = useRef<SVGPathElement>(null);
  const visualDotRef = useRef<SVGCircleElement>(null);
  const acousticDotRef = useRef<SVGCircleElement>(null);
  const fusionDotRef = useRef<SVGCircleElement>(null);
  const rafRef = useRef<number | null>(null);
  const progressRef = useRef(0);
  const lastStageRef = useRef<number>(3);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[1];
  const selectedNode: PipelineNodeSpec =
    PIPELINE_NODES.find((n) => n.id === selectedNodeId) ?? PIPELINE_NODES[10];

  const visualOff = branchMode === 'audio';
  const audioOff = branchMode === 'visual';

  // Compute live verdict accounting for ablation & compression stress
  let effectiveVisual = scenario.visualScore;
  let effectiveAudio = scenario.audioScore;
  let effectiveFused = scenario.fusedScore;
  let missedHalfFake = false;

  if (compressed) {
    if (scenario.videoFake) effectiveVisual = Math.max(0.42, effectiveVisual - 0.16);
    if (!scenario.audioFake) effectiveAudio = Math.min(0.46, effectiveAudio + 0.18);
  }

  if (branchMode === 'visual') {
    effectiveFused = effectiveVisual;
    if (!scenario.videoFake && scenario.audioFake) missedHalfFake = true;
  } else if (branchMode === 'audio') {
    effectiveFused = effectiveAudio;
    if (scenario.videoFake && !scenario.audioFake) missedHalfFake = true;
  } else if (compressed && !scenario.videoFake && !scenario.audioFake) {
    effectiveFused = 0.24;
  } else if (compressed && scenario.videoFake && !scenario.audioFake) {
    effectiveFused = 0.84;
  }

  const verdictKind: 'forged' | 'authentic' | 'missed' = missedHalfFake
    ? 'missed'
    : effectiveFused >= 0.5
      ? 'forged'
      : 'authentic';

  const verdictTheme =
    verdictKind === 'forged'
      ? { bg: '#FFF1F2', border: '#FDA4AF', accent: '#E11D48', text: '#9F1239', label: 'FORGED' }
      : verdictKind === 'authentic'
        ? { bg: '#ECFDF5', border: '#6EE7B7', accent: '#059669', text: '#065F46', label: 'AUTHENTIC' }
        : { bg: '#FEF3C7', border: '#FBBF24', accent: '#B45309', text: '#78350F', label: 'MISSED · HALF-FAKE' };

  const shortVerdictNote = missedHalfFake
    ? scenario.videoFake
      ? 'Missed: audio is real; visual branch is off.'
      : 'Missed: video is real; audio branch is off.'
    : verdictKind === 'forged'
      ? compressed
        ? 'Flagged under H.264/AAC compression stress.'
        : 'Cross-modal forgery detected above 0.50 threshold.'
      : 'Both active streams align with authentic media.';

  const visualStatus = visualOff
    ? { label: 'Disabled', bg: '#F8FAFC', border: '#CBD5E1', text: '#64748B' }
    : compressed && scenario.videoFake
      ? { label: 'H.264 Bleached', bg: '#FEF3C7', border: '#FBBF24', text: '#92400E' }
      : scenario.videoFake
        ? { label: 'Micro-flicker', bg: '#FFF1F2', border: '#FDA4AF', text: '#9F1239' }
        : { label: 'Organic', bg: '#ECFDF5', border: '#6EE7B7', text: '#065F46' };

  const audioStatus = audioOff
    ? { label: 'Disabled', bg: '#F8FAFC', border: '#CBD5E1', text: '#64748B' }
    : scenario.audioFake
      ? { label: '8 kHz Cutoff', bg: '#FFF1F2', border: '#FDA4AF', text: '#9F1239' }
      : compressed
        ? { label: 'AAC Cropped', bg: '#FEF3C7', border: '#FBBF24', text: '#92400E' }
        : { label: 'Natural Taper', bg: '#ECFDF5', border: '#6EE7B7', text: '#065F46' };

  // Smooth DOM-ref SVG signal pulses via path.getPointAtLength() (zero per-frame React setState!)
  useEffect(() => {
    const moveDot = (
      pathEl: SVGPathElement | null,
      dotEl: SVGCircleElement | null,
      phase: number,
      hidden: boolean,
    ) => {
      if (!dotEl) return;
      if (hidden || !pathEl) {
        dotEl.style.opacity = '0';
        return;
      }
      const len = pathEl.getTotalLength();
      const pt = pathEl.getPointAtLength(len * ((phase % 1 + 1) % 1));
      dotEl.setAttribute('cx', pt.x.toFixed(1));
      dotEl.setAttribute('cy', pt.y.toFixed(1));
      dotEl.style.opacity = '1';
    };

    const paint = (prog: number) => {
      moveDot(visualPulsePathRef.current, visualDotRef.current, prog, visualOff || reducedMotion);
      moveDot(acousticPulsePathRef.current, acousticDotRef.current, prog + 0.14, audioOff || reducedMotion);
      moveDot(fusionPulsePathRef.current, fusionDotRef.current, prog * 1.4, reducedMotion);
    };

    paint(progressRef.current);

    if (!simActive || !isPlaying || reducedMotion) return;

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      progressRef.current = (progressRef.current + dt * 0.34) % 1;
      paint(progressRef.current);

      const stageNow = (Math.floor(progressRef.current * 4) + 1) as 1 | 2 | 3 | 4;
      if (stageNow !== lastStageRef.current) {
        lastStageRef.current = stageNow;
        setActiveStage(stageNow);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [simActive, isPlaying, visualOff, audioOff, reducedMotion]);

  const selStyle = getBranchStyle(selectedNode.branch);

  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto bg-white p-3.5 sm:p-4 lg:p-5"
      data-lenis-prevent
    >
      {/* 1. Control Strip */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {SCENARIOS.map((sc) => {
            const active = sc.id === scenarioId;
            const activeBg = sc.id === 'rv_ra' ? '#059669' : '#FF3358';
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => onSelectScenario(sc.id)}
                className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[10px] font-bold transition-colors ${
                  active
                    ? 'border-transparent text-white shadow-sm'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
                style={active ? { backgroundColor: activeBg } : undefined}
              >
                {sc.shortLabel}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 font-mono text-[9.5px]">
            {([
              ['both', 'Both'],
              ['visual', 'Visual Only'],
              ['audio', 'Audio Only'],
            ] as const).map(([val, lbl]) => {
              const active = branchMode === val;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => onSelectBranchMode(val)}
                  className={`cursor-pointer rounded-md px-2 py-0.5 font-semibold transition-colors ${
                    active
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lbl}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleCompressed}
            aria-pressed={compressed}
            className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[9.5px] font-bold transition-colors ${
              compressed
                ? 'border-amber-400 bg-[#FEF3C7] text-amber-900'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            H.264 / AAC
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause pipeline animation' : 'Play pipeline animation'}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 font-mono text-[9.5px] font-bold text-slate-800 hover:bg-slate-100"
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
        </div>
      </div>

      {/* 2. Centerpiece — Single Alignment-Locked Responsive SVG Diagram */}
      <div className="flex min-h-[210px] flex-1 flex-col justify-center rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Bifurcated Late-Fusion Architecture
          </span>
          <div className="flex items-center gap-2.5 font-mono text-[9.5px] text-slate-500">
            <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 font-semibold text-slate-700">
              {STAGE_LABELS[activeStage]}
            </span>
            <span className="hidden sm:inline">Click any node to inspect</span>
          </div>
        </div>

        <div className="w-full overflow-x-auto" data-lenis-prevent>
          <svg
            viewBox="0 0 960 220"
            className="h-auto w-full min-w-[680px]"
            role="img"
            aria-label="Bifurcated Late-Fusion Deepfake Detection Architecture Diagram"
          >
            <defs>
              <marker id="arrow-visual" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#2563EB" />
              </marker>
              <marker id="arrow-acoustic" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#D97706" />
              </marker>
              <marker id="arrow-fusion" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#7C3AED" />
              </marker>
              <marker id="arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#CBD5E1" />
              </marker>
            </defs>

            {/* Hidden continuous pulse guide paths */}
            <path ref={visualPulsePathRef} d={VISUAL_PULSE_D} fill="none" stroke="none" />
            <path ref={acousticPulsePathRef} d={ACOUSTIC_PULSE_D} fill="none" stroke="none" />
            <path ref={fusionPulsePathRef} d="M 752 110 L 820 110 L 820 60 L 888 60 L 888 128" fill="none" stroke="none" />

            {/* Orthogonal connecting lines + arrowheads */}
            {BRANCH_XS.slice(0, -1).map((x, idx) => (
              <line
                key={`v-conn-${idx}`}
                x1={x + NODE_W}
                y1={VISUAL_Y + NODE_H / 2}
                x2={BRANCH_XS[idx + 1] - 2}
                y2={VISUAL_Y + NODE_H / 2}
                stroke={visualOff ? '#CBD5E1' : '#93C5FD'}
                strokeWidth="2"
                strokeDasharray={visualOff ? '4 4' : undefined}
                markerEnd={visualOff ? 'url(#arrow-muted)' : 'url(#arrow-visual)'}
              />
            ))}
            <path
              d={VISUAL_MERGE_D}
              fill="none"
              stroke={visualOff ? '#CBD5E1' : '#93C5FD'}
              strokeWidth="2"
              strokeDasharray={visualOff ? '4 4' : undefined}
              markerEnd={visualOff ? 'url(#arrow-muted)' : 'url(#arrow-visual)'}
            />

            {BRANCH_XS.slice(0, -1).map((x, idx) => (
              <line
                key={`a-conn-${idx}`}
                x1={x + NODE_W}
                y1={ACOUSTIC_Y + NODE_H / 2}
                x2={BRANCH_XS[idx + 1] - 2}
                y2={ACOUSTIC_Y + NODE_H / 2}
                stroke={audioOff ? '#CBD5E1' : '#FCD34D'}
                strokeWidth="2"
                strokeDasharray={audioOff ? '4 4' : undefined}
                markerEnd={audioOff ? 'url(#arrow-muted)' : 'url(#arrow-acoustic)'}
              />
            ))}
            <path
              d={ACOUSTIC_MERGE_D}
              fill="none"
              stroke={audioOff ? '#CBD5E1' : '#FCD34D'}
              strokeWidth="2"
              strokeDasharray={audioOff ? '4 4' : undefined}
              markerEnd={audioOff ? 'url(#arrow-muted)' : 'url(#arrow-acoustic)'}
            />

            {/* Keep flow path constants referenced silently for clean linting */}
            <path d={VISUAL_FLOW_D} fill="none" stroke="none" />
            <path d={ACOUSTIC_FLOW_D} fill="none" stroke="none" />

            <path
              d={FUSION_TO_MLP_D}
              fill="none"
              stroke="#C4B5FD"
              strokeWidth="2"
              markerEnd="url(#arrow-fusion)"
            />
            <path
              d={MLP_TO_SIGMOID_D}
              fill="none"
              stroke="#C4B5FD"
              strokeWidth="2"
              markerEnd="url(#arrow-fusion)"
            />

            {/* Animated signal pulses */}
            <circle ref={visualDotRef} r="4.5" fill="#2563EB" opacity="0" />
            <circle ref={acousticDotRef} r="4.5" fill="#D97706" opacity="0" />
            <circle ref={fusionDotRef} r="4.5" fill="#7C3AED" opacity="0" />

            {/* Node boxes */}
            {DIAGRAM_NODES.map((n) => {
              const disabled =
                (n.branch === 'visual' && visualOff) ||
                (n.branch === 'acoustic' && audioOff);
              const selected = n.id === selectedNodeId;
              const isStageNow = n.stage === activeStage && !disabled;
              const style = getBranchStyle(n.branch);

              const fill = disabled
                ? '#F8FAFC'
                : n.id === 'f_sigmoid'
                  ? verdictTheme.bg
                  : style.fill;
              const stroke = disabled
                ? '#CBD5E1'
                : n.id === 'f_sigmoid'
                  ? verdictTheme.border
                  : selected || isStageNow
                    ? style.active
                    : style.border;
              const textCol = disabled
                ? '#94A3B8'
                : n.id === 'f_sigmoid'
                  ? verdictTheme.text
                  : style.text;
              const subCol = disabled
                ? '#94A3B8'
                : n.id === 'f_sigmoid'
                  ? verdictTheme.accent
                  : style.sub;

              return (
                <g
                  key={n.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedNodeId(n.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedNodeId(n.id);
                    }
                  }}
                  opacity={disabled ? 0.48 : 1}
                  className="cursor-pointer outline-none"
                >
                  <rect
                    x={n.x}
                    y={n.y}
                    width={n.w}
                    height={n.h}
                    rx="10"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={selected ? 2.5 : isStageNow ? 2 : 1.4}
                    strokeDasharray={disabled ? '4 4' : undefined}
                  />
                  <text
                    x={n.x + n.w / 2}
                    y={n.y + n.h / 2 - 6}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={textCol}
                    fontSize="11.5"
                    fontWeight="700"
                    fontFamily="'Inter', system-ui, sans-serif"
                  >
                    {n.title}
                  </text>
                  <text
                    x={n.x + n.w / 2}
                    y={n.y + n.h / 2 + 12}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={subCol}
                    fontSize="9.2"
                    fontWeight="600"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    {n.sub}
                  </text>
                </g>
              );
            })}

            {/* Disabled Branch Stamps */}
            {visualOff && (
              <g pointerEvents="none">
                <rect x="266" y="38" width="128" height="30" rx="15" fill="#FEF3C7" stroke="#FBBF24" strokeWidth="1.5" />
                <text x="330" y="54" textAnchor="middle" dominantBaseline="middle" fill="#78350F" fontSize="9.5" fontWeight="700" fontFamily="'JetBrains Mono', monospace">
                  VIDEO DISABLED
                </text>
              </g>
            )}
            {audioOff && (
              <g pointerEvents="none">
                <rect x="266" y="152" width="128" height="30" rx="15" fill="#FEF3C7" stroke="#FBBF24" strokeWidth="1.5" />
                <text x="330" y="168" textAnchor="middle" dominantBaseline="middle" fill="#78350F" fontSize="9.5" fontWeight="700" fontFamily="'JetBrains Mono', monospace">
                  AUDIO DISABLED
                </text>
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* 3. Bottom 3-Card Summary Row */}
      <div className="grid shrink-0 grid-cols-1 gap-3 md:grid-cols-[1.25fr_1fr_0.95fr]">
        {/* Card 1: Selected Node Inspector */}
        <div className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase"
                style={{ backgroundColor: selStyle.tagBg, color: selStyle.tagText }}
              >
                {selStyle.label}
              </span>
              <h4 className="font-display text-sm font-bold text-[#0F172A]">
                {selectedNode.label}
              </h4>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {selectedNode.detail}
            </p>
          </div>
          <span className="inline-flex w-fit rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[9.5px] font-semibold text-slate-700">
            {selectedNode.tensor}
          </span>
        </div>

        {/* Card 2: Independent Branch Scores */}
        <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#0F172A]">Visual (Xception-LSTM)</span>
              <span
                className="rounded border px-1.5 py-0.5 font-mono text-[8.5px] font-bold"
                style={{
                  backgroundColor: visualStatus.bg,
                  borderColor: visualStatus.border,
                  color: visualStatus.text,
                }}
              >
                {visualStatus.label}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
                  style={{ width: visualOff ? '0%' : `${Math.round(effectiveVisual * 100)}%` }}
                />
              </div>
              <span className="w-8 text-right font-mono text-[10.5px] font-bold tabular-nums text-[#0F172A]">
                {visualOff ? '--' : effectiveVisual.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#0F172A]">Acoustic (ResNet-18)</span>
              <span
                className="rounded border px-1.5 py-0.5 font-mono text-[8.5px] font-bold"
                style={{
                  backgroundColor: audioStatus.bg,
                  borderColor: audioStatus.border,
                  color: audioStatus.text,
                }}
              >
                {audioStatus.label}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#D97706] transition-all duration-300"
                  style={{ width: audioOff ? '0%' : `${Math.round(effectiveAudio * 100)}%` }}
                />
              </div>
              <span className="w-8 text-right font-mono text-[10.5px] font-bold tabular-nums text-[#0F172A]">
                {audioOff ? '--' : effectiveAudio.toFixed(2)}
              </span>
            </div>
          </div>

          <p className="font-mono text-[9px] text-slate-500">
            10 frames · 16 kHz · 3s · 1024-D concat
          </p>
        </div>

        {/* Card 3: Late-Fusion Verdict */}
        <div
          className="flex flex-col justify-between gap-2 rounded-xl border p-3.5"
          style={{
            backgroundColor: verdictTheme.bg,
            borderColor: verdictTheme.border,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-600">
              P(FAKE)
            </span>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[8.5px] font-bold uppercase text-white ${
                verdictKind === 'missed' ? 'animate-pulse' : ''
              }`}
              style={{ backgroundColor: verdictTheme.accent }}
            >
              {verdictTheme.label}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <span
              className="font-display text-3xl font-extrabold leading-none tabular-nums"
              style={{ color: verdictTheme.text }}
            >
              {effectiveFused.toFixed(effectiveFused >= 0.995 ? 3 : 2)}
            </span>
            <span className="font-mono text-[9.5px] font-semibold text-slate-600">
              99.62% acc · 115 ms
            </span>
          </div>

          <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/80 ring-1 ring-slate-200/80">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.round(effectiveFused * 100)}%`,
                backgroundColor: verdictTheme.accent,
              }}
            />
            <span
              className="absolute bottom-0 top-0 left-1/2 w-[1.5px] bg-[#0F172A]/60"
              title="0.50 threshold"
            />
          </div>

          <p className="text-[10.5px] font-medium leading-snug" style={{ color: verdictTheme.text }}>
            {shortVerdictNote}
          </p>
        </div>
      </div>

      {/* 4. Scenario Takeaway Line */}
      <div className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-snug text-slate-700">
        <span className="mr-2 font-mono text-[10px] font-bold text-slate-500">
          {scenario.samples.toLocaleString()} / 4,312 samples
        </span>
        <span>{scenario.note}</span>
        {compressed && (
          <span className="ml-2 font-semibold text-amber-800">
            (H.264/AAC stress active: reduces visual jitter and applies 8 kHz low-pass crop.)
          </span>
        )}
      </div>
    </div>
  );
}
