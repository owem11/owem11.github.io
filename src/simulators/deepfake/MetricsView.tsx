import { useState } from 'react';
import {
  BCE_LOSS_CURVE,
  CLASS_METRICS,
  CONFUSION_MATRIX,
  GLOBAL_METRICS,
  TSNE_POINTS,
} from './data';

export function MetricsView() {
  const [cmHover, setCmHover] = useState<string | null>(null);
  const [lossHoverIdx, setLossHoverIdx] = useState<number | null>(null);

  const cmCells = [
    {
      key: 'tn',
      label: 'TN · Authentic → Authentic',
      count: CONFUSION_MATRIX.tn,
      bg: '#DBEAFE',
      text: '#1E3A8A',
      info: '95 of 96 authentic clips correctly cleared.',
    },
    {
      key: 'fp',
      label: 'FP · Authentic → Forged',
      count: CONFUSION_MATRIX.fp,
      bg: '#EFF6FF',
      text: '#1E3A8A',
      info: 'Only 1 false positive (1.04% FPR) across 96 real clips.',
    },
    {
      key: 'fn',
      label: 'FN · Forged → Authentic',
      count: CONFUSION_MATRIX.fn,
      bg: '#EFF6FF',
      text: '#1E3A8A',
      info: '15 false negatives caused by heavy social media compression.',
    },
    {
      key: 'tp',
      label: 'TP · Forged → Forged',
      count: CONFUSION_MATRIX.tp,
      bg: '#1D4ED8',
      text: '#FFFFFF',
      info: '4,201 of 4,216 forged clips successfully flagged.',
    },
  ];

  // ROC Curve hugging top-left (AUC = 0.999)
  const rocPath = 'M 36 132 L 36 22 C 36 16, 40 14, 52 14 L 244 14';

  // BCE Loss curve paths
  const lossW = 260;
  const lossH = 152;
  const padL = 32;
  const padR = 12;
  const padT = 12;
  const padB = 24;
  const innerW = lossW - padL - padR;
  const innerH = lossH - padT - padB;
  const maxLoss = 0.9;

  const xLoss = (i: number) => padL + (i / (BCE_LOSS_CURVE.length - 1)) * innerW;
  const yLoss = (v: number) => padT + innerH - (Math.min(maxLoss, v) / maxLoss) * innerH;

  const trainPath = BCE_LOSS_CURVE.map(
    (p, i) => `${i === 0 ? 'M' : 'L'} ${xLoss(i).toFixed(1)} ${yLoss(p.train).toFixed(1)}`,
  ).join(' ');
  const valPath = BCE_LOSS_CURVE.map(
    (p, i) => `${i === 0 ? 'M' : 'L'} ${xLoss(i).toFixed(1)} ${yLoss(p.val).toFixed(1)}`,
  ).join(' ');

  const hoveredLoss = lossHoverIdx !== null ? BCE_LOSS_CURVE[lossHoverIdx] : null;

  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto bg-white p-3.5 sm:p-4 lg:p-5"
      data-lenis-prevent
    >
      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {[
          { val: GLOBAL_METRICS.accuracy, lbl: 'Global Accuracy', col: '#059669' },
          { val: GLOBAL_METRICS.auc, lbl: 'AUC-ROC Score', col: '#2563EB' },
          { val: '1 / 96', lbl: `False Positives · ${GLOBAL_METRICS.fpr} FPR`, col: '#B45309' },
          { val: `${GLOBAL_METRICS.latencyMs} ms`, lbl: `Inference · ~${GLOBAL_METRICS.paramsM}M Params`, col: '#E11D48' },
        ].map((kpi) => (
          <div
            key={kpi.lbl}
            className="rounded-xl border border-slate-200 bg-slate-50 p-3"
          >
            <p
              className="font-display text-2xl font-extrabold leading-none tabular-nums"
              style={{ color: kpi.col }}
            >
              {kpi.val}
            </p>
            <p className="mt-1 font-mono text-[9.5px] text-slate-600">{kpi.lbl}</p>
          </div>
        ))}
      </div>

      {/* 2x2 Crisp Academic Pure-SVG Plots */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* 1. Confusion Matrix (Fig. 4.3) */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="mb-2 flex items-center justify-between font-mono text-[10px]">
            <span className="font-bold text-[#0F172A]">Confusion Matrix (Fig. 4.3)</span>
            <span className="text-slate-500">Actual vs Predicted · n = 4,312</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {cmCells.map((cell) => (
              <button
                key={cell.key}
                type="button"
                onMouseEnter={() => setCmHover(cell.info)}
                onMouseLeave={() => setCmHover(null)}
                onFocus={() => setCmHover(cell.info)}
                onBlur={() => setCmHover(null)}
                className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-blue-200 py-3.5 text-center transition-transform hover:scale-[1.02]"
                style={{ backgroundColor: cell.bg, color: cell.text }}
              >
                <span className="font-display text-xl font-extrabold tabular-nums">
                  {cell.count.toLocaleString()}
                </span>
                <span className="mt-0.5 font-mono text-[8.5px] font-semibold opacity-90">
                  {cell.label}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-2 min-h-[14px] truncate font-mono text-[9px] text-slate-500">
            {cmHover ?? 'Hover a cell to inspect Actual vs Predicted breakdown.'}
          </p>
        </div>

        {/* 2. ROC Curve (Fig. 4.4) */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="mb-2 flex items-center justify-between font-mono text-[10px]">
            <span className="font-bold text-[#0F172A]">ROC Curve (Fig. 4.4)</span>
            <span className="font-bold text-[#EA580C]">AUC = 0.999</span>
          </div>
          <svg viewBox="0 0 260 152" className="h-[142px] w-full" aria-label="ROC curve">
            <rect x="36" y="12" width="208" height="120" fill="#F8FAFC" stroke="#E2E8F0" />
            {[0.25, 0.5, 0.75].map((r) => (
              <g key={r}>
                <line x1="36" y1={12 + r * 120} x2="244" y2={12 + r * 120} stroke="#E2E8F0" strokeWidth="1" />
                <line x1={36 + r * 208} y1="12" x2={36 + r * 208} y2="132" stroke="#E2E8F0" strokeWidth="1" />
              </g>
            ))}
            <line
              x1="36"
              y1="132"
              x2="244"
              y2="12"
              stroke="#1E3A8A"
              strokeDasharray="4 4"
              strokeWidth="1.2"
              opacity="0.55"
            />
            <path d={rocPath} fill="none" stroke="#EA580C" strokeWidth="2.8" strokeLinecap="round" />
            <text x="140" y="148" textAnchor="middle" fill="#475569" fontSize="8.5" fontFamily="monospace">
              False Positive Rate (FPR)
            </text>
            <text x="12" y="72" textAnchor="middle" fill="#475569" fontSize="8.5" fontFamily="monospace" transform="rotate(-90 12 72)">
              True Positive Rate
            </text>
          </svg>
        </div>

        {/* 3. BCE Loss over 50 Epochs (Fig. 4.1) */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="mb-2 flex items-center justify-between font-mono text-[10px]">
            <span className="font-bold text-[#0F172A]">BCE Loss · 50 Epochs (Fig. 4.1)</span>
            <div className="flex items-center gap-2 text-[8.5px] font-semibold">
              <span className="text-[#2563EB]">— Train</span>
              <span className="text-[#DC2626]">-- Val</span>
            </div>
          </div>
          <svg
            viewBox={`0 0 ${lossW} ${lossH}`}
            className="h-[142px] w-full"
            onMouseLeave={() => setLossHoverIdx(null)}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const rx = ((e.clientX - rect.left) / rect.width) * lossW;
              const norm = Math.max(0, Math.min(1, (rx - padL) / innerW));
              setLossHoverIdx(Math.round(norm * (BCE_LOSS_CURVE.length - 1)));
            }}
          >
            <rect x={padL} y={padT} width={innerW} height={innerH} fill="#F8FAFC" stroke="#E2E8F0" />
            {[0.25, 0.5, 0.75].map((r) => (
              <line
                key={r}
                x1={padL}
                y1={padT + r * innerH}
                x2={padL + innerW}
                y2={padT + r * innerH}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
            ))}
            <path d={trainPath} fill="none" stroke="#2563EB" strokeWidth="2.2" />
            <path d={valPath} fill="none" stroke="#DC2626" strokeWidth="1.9" strokeDasharray="4 3" />
            {lossHoverIdx !== null && (
              <line
                x1={xLoss(lossHoverIdx)}
                y1={padT}
                x2={xLoss(lossHoverIdx)}
                y2={padT + innerH}
                stroke="#475569"
                strokeDasharray="2 2"
              />
            )}
            <text x={padL + innerW / 2} y={lossH - 6} textAnchor="middle" fill="#475569" fontSize="8.5" fontFamily="monospace">
              {hoveredLoss
                ? `Epoch ${hoveredLoss.epoch} · Train ${hoveredLoss.train.toFixed(3)} · Val ${hoveredLoss.val.toFixed(3)}`
                : 'Epochs (1 → 50) · hover to inspect'}
            </text>
          </svg>
        </div>

        {/* 4. t-SNE Embeddings (Fig. 4.2) */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="mb-2 flex items-center justify-between font-mono text-[10px]">
            <span className="font-bold text-[#0F172A]">t-SNE Late Fusion (Fig. 4.2)</span>
            <div className="flex items-center gap-2 text-[8.5px] font-semibold">
              <span className="text-[#2563EB]">● Authentic</span>
              <span className="text-[#EA580C]">● Forged</span>
            </div>
          </div>
          <svg viewBox="0 0 260 152" className="h-[142px] w-full" aria-label="t-SNE scatter plot">
            <rect x="14" y="10" width="232" height="126" fill="#F8FAFC" stroke="#E2E8F0" />
            {[0.25, 0.5, 0.75].map((r) => (
              <g key={r}>
                <line x1="14" y1={10 + r * 126} x2="246" y2={10 + r * 126} stroke="#E2E8F0" strokeWidth="1" />
                <line x1={14 + r * 232} y1="10" x2={14 + r * 232} y2="136" stroke="#E2E8F0" strokeWidth="1" />
              </g>
            ))}
            {TSNE_POINTS.map((p, idx) => {
              const cx = 130 + p.x * 30;
              const cy = 73 - p.y * 24;
              return (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r={p.forged ? 2.8 : 3.2}
                  fill={p.forged ? '#F97316' : '#3B82F6'}
                  stroke="#FFFFFF"
                  strokeWidth="0.6"
                  opacity={p.forged ? 0.85 : 0.95}
                />
              );
            })}
            <text x="130" y="148" textAnchor="middle" fill="#475569" fontSize="8.5" fontFamily="monospace">
              1024-D Embeddings Projected to 2D
            </text>
          </svg>
        </div>
      </div>

      {/* Table 4.3 Compact Row */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
        <table className="w-full text-left font-mono text-[10.5px]">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-1 pr-3">CLASS (TABLE 4.3)</th>
              <th className="py-1 pr-3">PRECISION</th>
              <th className="py-1 pr-3">RECALL</th>
              <th className="py-1 pr-3">F1-SCORE</th>
              <th className="py-1 text-right">SUPPORT</th>
            </tr>
          </thead>
          <tbody>
            {CLASS_METRICS.map((row) => (
              <tr key={row.label} className="border-b border-slate-200/70 last:border-b-0 text-[#0F172A]">
                <td className="py-1.5 pr-3 font-bold">{row.label}</td>
                <td className="py-1.5 pr-3">{row.precision}</td>
                <td className="py-1.5 pr-3">{row.recall}</td>
                <td className="py-1.5 pr-3">{row.f1}</td>
                <td className="py-1.5 text-right">{row.support.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
