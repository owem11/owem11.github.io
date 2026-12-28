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
    latency: { label: 'Latency (ms)', unit: 'ms', max: 660 },
    params: { label: 'Params (M)', unit: 'M', max: 120 },
    flops: { label: 'FLOPs (G)', unit: 'G', max: 160 },
  };
  const meta = effMeta[effMetric];

  const totalSamples = SCENARIOS.reduce((sum, s) => sum + s.samples, 0);
  const distColors = ['#059669', '#D97706', '#2563EB', '#FF3358'];

  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto bg-white p-3.5 sm:p-4 lg:p-5"
      data-lenis-prevent
    >
      {/* Ablation Study (Table 4.5) */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px]">
          <span className="font-bold text-[#0F172A]">Ablation Study (Table 4.5)</span>
          <span className="rounded-full border border-emerald-200 bg-[#ECFDF5] px-2.5 py-0.5 text-[9.5px] font-bold text-[#065F46]">
            +38.17% over best unimodal
          </span>
        </div>
        <div className="flex flex-col gap-2.5">
          {ABLATION_STUDY.map((row) => (
            <div key={row.name} className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                <span className={row.highlight ? 'font-bold text-[#0F172A]' : 'text-slate-700'}>
                  {row.name}
                </span>
                <div className="flex items-center gap-2 text-[9px]">
                  <span className="text-slate-500">P: {row.precision}</span>
                  <span className="text-slate-500">R: {row.recall}</span>
                  <span className={row.highlight ? 'font-bold text-[#E11D48]' : 'font-bold text-slate-800'}>
                    {row.acc.toFixed(2)}%
                  </span>
                </div>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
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

      {/* SOTA Benchmark Comparison (Table 4.4) */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5">
        <p className="mb-2.5 font-mono text-[10.5px] font-bold text-[#0F172A]">
          SOTA Benchmark Comparison (Table 4.4)
        </p>
        <div className="flex flex-col gap-2">
          {SOTA_BENCHMARK.map((row) => (
            <div
              key={row.model}
              className="grid grid-cols-[135px_1fr_56px] items-center gap-2 font-mono text-[10px] sm:grid-cols-[200px_1fr_58px]"
            >
              <div className="truncate">
                <span className={row.proposed ? 'font-bold text-[#0F172A]' : 'text-slate-700'}>
                  {row.model}
                </span>
                <span className="ml-1.5 hidden text-[8.5px] text-slate-400 sm:inline">
                  {row.method}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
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

      {/* Efficiency Comparison (Table 4.6) */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-[10.5px]">
            <span className="font-bold text-[#0F172A]">
              Early vs Late Fusion Efficiency (Table 4.6)
            </span>
            <span className="rounded-full border border-blue-200 bg-[#EFF6FF] px-2 py-0.5 text-[9px] font-bold text-[#1E40AF]">
              ~60% fewer parameters
            </span>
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

        <div className="flex flex-col gap-2">
          {COMPLEXITY_ROWS.map((row) => {
            const val = row[effMetric];
            return (
              <div
                key={row.model}
                className="grid grid-cols-[165px_1fr_66px] items-center gap-2 font-mono text-[10px]"
              >
                <span className={row.highlight ? 'font-bold text-[#0F172A]' : 'text-slate-700'}>
                  {row.model}
                </span>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (val / meta.max) * 100)}%`,
                      backgroundColor: row.highlight ? '#059669' : '#94A3B8',
                    }}
                  />
                </div>
                <span
                  className={`text-right font-bold tabular-nums ${
                    row.highlight ? 'text-[#059669]' : 'text-slate-800'
                  }`}
                >
                  {val} {meta.unit}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* FakeAVCeleb v1.2 Distribution (Table 4.1) */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <div className="mb-2 flex items-center justify-between font-mono text-[10.5px]">
          <span className="font-bold text-[#0F172A]">
            FakeAVCeleb v1.2 Validation Split (Table 4.1)
          </span>
          <span className="text-slate-500">{totalSamples.toLocaleString()} total</span>
        </div>
        <div className="flex h-4 w-full overflow-hidden rounded-full border border-slate-200 bg-white">
          {SCENARIOS.map((sc, i) => (
            <div
              key={sc.id}
              title={`${sc.title}: ${sc.samples}`}
              style={{
                width: `${(sc.samples / totalSamples) * 100}%`,
                backgroundColor: distColors[i],
              }}
            />
          ))}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[9.5px] text-slate-700">
          {SCENARIOS.map((sc, i) => (
            <span key={sc.id} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: distColors[i] }} />
              {sc.shortLabel}: <strong>{sc.samples.toLocaleString()}</strong>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
