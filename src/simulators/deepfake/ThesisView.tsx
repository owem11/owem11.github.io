import { ExternalLink, ShieldCheck } from 'lucide-react';
import { FUTURE_SCOPE, TRAINING_ENV } from './data';

const CASE_STUDIES = [
  {
    title: 'Social Media',
    desc: 'Handles H.264/VP9 re-compression and subtle lip-sync micro-flickering in short viral clips.',
  },
  {
    title: 'E-Commerce & e-KYC',
    desc: 'Low FPR (1.04%) avoids locking out legitimate users during live video identity checks.',
  },
  {
    title: 'E-Learning',
    desc: 'Flags cloned-voice instructor impersonation dubbed over genuine recorded lectures.',
  },
];

export function ThesisView() {
  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto bg-white p-3 sm:gap-3 sm:p-3.5 lg:overflow-hidden"
      data-lenis-prevent
    >
      {/* Top Band: Compact single-row dissertation banner */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-bold text-[#0F172A] sm:text-[15px]">
            B.Tech–M.Tech Dissertation
          </h3>
          <p className="font-mono text-[10.5px] text-slate-600">
            Integrated Dual Degree · Gautam Buddha University · May 2026
          </p>
        </div>
        <a
          href="https://github.com/owem11/Multimodal-Deepfake-Detection"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border-2 border-[#11111F] bg-white px-3 py-1.5 font-mono text-[10.5px] font-bold text-[#11111F] transition-colors hover:bg-[#11111F] hover:text-white"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          View on GitHub
        </a>
      </div>

      {/* Middle Band: 3 Community Case Study cards */}
      <div className="grid shrink-0 grid-cols-1 gap-2.5 md:grid-cols-3">
        {CASE_STUDIES.map((cs) => (
          <div
            key={cs.title}
            className="rounded-xl border border-slate-200 bg-white p-2.5 sm:p-3"
          >
            <p className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase text-[#2563EB]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              {cs.title}
            </p>
            <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-600">
              {cs.desc}
            </p>
          </div>
        ))}
      </div>

      {/* Bottom Band: Training Environment + Future Scope */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-2">
        {/* Left: Training Environment (Table 4.2) */}
        <div className="flex min-h-0 flex-col rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="mb-2 shrink-0 font-mono text-[10.5px] font-bold text-[#0F172A]">
            Training Environment (Table 4.2)
          </p>
          <div className="grid min-h-0 flex-1 grid-cols-2 content-start gap-x-3 gap-y-1.5 text-[11px]">
            {TRAINING_ENV.map(([k, v]) => (
              <div
                key={k}
                className="flex flex-col justify-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono"
              >
                <span className="text-[9px] font-medium uppercase tracking-wide text-slate-500">
                  {k}
                </span>
                <span className="mt-0.5 text-[10.5px] font-semibold leading-tight text-[#0F172A]">
                  {v}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Future Scope (Ch. 5.2) */}
        <div className="flex min-h-0 flex-col rounded-xl border border-slate-200 bg-white p-3">
          <p className="mb-2 shrink-0 font-mono text-[10.5px] font-bold text-[#0F172A]">
            Future Scope (Ch. 5.2)
          </p>
          <div className="grid min-h-0 flex-1 grid-cols-2 gap-2">
            {FUTURE_SCOPE.map((item, idx) => (
              <div
                key={item}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50 p-2"
              >
                <span className="font-mono text-[9.5px] font-bold text-[#FF3358]">
                  0{idx + 1}
                </span>
                <span className="mt-1 font-mono text-[11px] font-semibold leading-snug text-slate-800">
                  {item}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
