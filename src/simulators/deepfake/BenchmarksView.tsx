import { useState } from 'react';
import {
  ABLATION_STUDY,
  COMPLEXITY_ROWS,
  SCENARIOS,
  SOTA_BENCHMARK,
} from './data';

type EffMetric = 'latency' | 'params' | 'flops';

export function BenchmarksView() {
  const [effMetric, setEffMetric] = useState<EffMetric>('latency');

  const effMeta: Record<EffMetric, { label: string; unit: string; max: number }> = {
    latency: { label: 'Latency', unit: 'ms', max: 660 },
    params: { label: 'Params', unit: 'M', max: 120 },
    flops: { label: 'FLOPs', unit: 'G', max: 160 },
  };
  const meta = effMeta[effMetric];

  const totalSamples = SCENARIOS.reduce((sum, s) => sum + s.samples, 0);
  const distColors = ['#059669', '#D97706', '#2563EB', '#FF3358'];

  return (
    <div
      className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-y-auto bg-white p-3 sm:gap-3 sm:p-3.5 lg:grid-cols-2 lg:grid-rows-2 lg:overflow-hidden"
      data-lenis-prevent
    >
      {/* Top-Left: SOTA Benchmark Comparison (Table 4.4) */}
      <div className="flex min-h-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
          <span className="font-bold text-[#0F172A]">SOTA Benchmark Comparison</span>
          <span className="text-[9.5px] font-medium text-slate-500">Table 4.4</span>
        </div>
        <div className="mt-2 flex flex-1 flex-col justify-center gap-1.5">
          {SOTA_BENCHMARK.map((row) => (
            <div
              key={row.model}
              className="grid grid-cols-[120px_1fr_48px] items-center gap-2 font-mono text-[11px] sm:grid-cols-[136px_1fr_52px]"
            >
              <span
                className={`truncate ${
                  row.proposed ? 'font-bold text-[#0F172A]' : 'text-slate-700'
                }`}
                title={`${row.model} (${row.method})`}
              >
                {row.model}
              </span>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${row.acc}%`,
                    backgroundColor: row.proposed ? '#FF3358' : '#3B82F6',
                  }}
                />
              </div>
              <span
                className={`text-right font-bold tabular-nums ${
                  row.proposed ? 'text-[#E11D48]' : 'text-slate-800'
                }`}
              >
                {row.acc.toFixed(2)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Top-Right: Ablation Study (Table 4.5) */}
      <div className="flex min-h-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-center justify-between gap-1.5 font-mono text-[10.5px]">
          <span className="font-bold text-[#0F172A]">Ablation Study (Table 4.5)</span>
          <span className="rounded-full border border-emerald-200 bg-[#ECFDF5] px-2 py-0.5 text-[9.5px] font-bold text-[#065F46]">
            +38.17% over best unimodal
          </span>
        </div>
        <div className="mt-2 flex flex-1 flex-col justify-center gap-2.5">
          {ABLATION_STUDY.map((row) => (
            <div key={row.name} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                <span
                  className={`truncate ${
                    row.highlight ? 'font-bold text-[#0F172A]' : 'text-slate-700'
                  }`}
                >
                  {row.name}
                </span>
                <div className="flex shrink-0 items-center gap-1.5 text-[9.5px]">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">
                    P:{row.precision}
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">
                    R:{row.recall}
                  </span>
                  <span
                    className={`w-12 text-right font-bold tabular-nums ${
                      row.highlight ? 'text-[#E11D48]' : 'text-slate-800'
                    }`}
                  >
                    {row.acc.toFixed(2)}%
                  </span>
                </div>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${row.acc}%`,
                    backgroundColor: row.highlight ? '#FF3358' : '#94A3B8',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom-Left: Early vs. Late Fusion Efficiency (Table 4.6) */}
      <div className="flex min-h-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 font-mono text-[10.5px]">
            <span className="font-bold text-[#0F172A]">Fusion Efficiency</span>
            <span className="text-[9.5px] font-medium text-slate-500">T4.6</span>
          </div>
          <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 font-mono text-[9.5px]">
            {(['latency', 'params', 'flops'] as EffMetric[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setEffMetric(m)}
                className={`cursor-pointer rounded-md px-2 py-0.5 font-semibold transition-colors ${
                  effMetric === m
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {effMeta[m].label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-2 flex flex-1 flex-col justify-center gap-2">
          {COMPLEXITY_ROWS.map((row) => {
            const val = row[effMetric];
            return (
              <div key={row.model} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span
                    className={`truncate ${
                      row.highlight ? 'font-bold text-[#0F172A]' : 'text-slate-700'
                    }`}
                  >
                    {row.model}
                  </span>
                  <span
                    className={`shrink-0 font-bold tabular-nums ${
                      row.highlight ? 'text-[#059669]' : 'text-slate-800'
                    }`}
                  >
                    {val} {meta.unit}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (val / meta.max) * 100)}%`,
                      backgroundColor: row.highlight ? '#059669' : '#94A3B8',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-2 flex items-center justify-between font-mono text-[9.5px] text-slate-500">
          <span>Early vs. Late Fusion</span>
          <span className="rounded-full border border-blue-200 bg-[#EFF6FF] px-2 py-0.5 font-bold text-[#1E40AF]">
            ~60% fewer params
          </span>
        </div>
      </div>

      {/* Bottom-Right: FakeAVCeleb v1.2 Split (Table 4.1) */}
      <div className="flex min-h-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
          <span className="font-bold text-[#0F172A]">FakeAVCeleb v1.2 Split</span>
          <span className="text-[9.5px] font-medium text-slate-500">
            Table 4.1 · {totalSamples.toLocaleString()} total
          </span>
        </div>

        <div className="my-auto flex flex-col gap-3">
          <div className="flex h-5 w-full overflow-hidden rounded-full border border-slate-200 bg-slate-50">
            {SCENARIOS.map((sc, i) => (
              <div
                key={sc.id}
                title={`${sc.title}: ${sc.samples.toLocaleString()}`}
                style={{
                  width: `${(sc.samples / totalSamples) * 100}%`,
                  backgroundColor: distColors[i],
                }}
              />
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {SCENARIOS.map((sc, i) => {
              const pct = ((sc.samples / totalSamples) * 100).toFixed(1);
              return (
                <div
                  key={sc.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-[10.5px]"
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: distColors[i] }}
                    />
                    <span className="truncate font-semibold text-slate-700">
                      {sc.id.replace('_', '-').toUpperCase()}
                    </span>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="font-bold tabular-nums text-[#0F172A]">
                      {sc.samples.toLocaleString()}
                    </span>
                    <span className="ml-1 text-[9px] text-slate-500">({pct}%)</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="font-mono text-[9.5px] text-slate-500">
          25% Real-Video/Fake-Audio · 25% Fake-Video/Real-Audio · 49% Full Fake
        </p>
      </div>
    </div>
  );
}
