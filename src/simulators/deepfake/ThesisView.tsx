import { ExternalLink, FileText, ShieldCheck } from 'lucide-react';
import { FUTURE_SCOPE, TRAINING_ENV } from './data';

export function ThesisView() {
  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto bg-white p-3.5 sm:p-4 lg:p-5"
      data-lenis-prevent
    >
      {/* Publication Card with crisp #FF3358 left accent border */}
      <div className="rounded-xl border border-rose-200 border-l-4 border-l-[#FF3358] bg-[#FFF1F2]/60 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#9F1239]">
              <FileText className="h-3 w-3" />
              PUBLICATION
            </span>
            <p className="mt-2.5 text-sm font-medium leading-relaxed text-[#0F172A] sm:text-[14.5px]">
              Abhishek Kumar, Gaurav Kumar, &ldquo;Community-Based Recommendations for Mitigating
              Cross Modal Deepfakes: Case Studies in Social Media, E-Commerce, and Learning
              Platforms.&rdquo; <strong>Bentham Science, 2026.</strong>
            </p>
            <p className="mt-1.5 font-mono text-[10px] text-slate-600">
              Integrated Dual Degree (B.Tech–M.Tech) Dissertation · Gautam Buddha University · May
              2026
            </p>
          </div>
          <a
            href="https://github.com/owem11/Multimodal-Deepfake-Detection"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border-2 border-[#11111F] bg-white px-3.5 py-2 font-mono text-[10.5px] font-bold text-[#11111F] transition-colors hover:bg-[#11111F] hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            GitHub Repo
          </a>
        </div>
      </div>

      {/* 3 Community Case Studies */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {[
          {
            title: 'Social Media',
            desc: 'Targets heavy H.264/VP9 re-compression and subtle lip-sync micro-flickering in short viral clips.',
          },
          {
            title: 'E-Commerce & e-KYC',
            desc: 'Near-zero FPR (1.04%) prevents legitimate users from getting locked out during video verification.',
          },
          {
            title: 'E-Learning',
            desc: 'Detects cloned-voice instructor impersonation dubbed over genuine lecture recordings.',
          },
        ].map((cs) => (
          <div key={cs.title} className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#2563EB]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {cs.title}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{cs.desc}</p>
          </div>
        ))}
      </div>

      {/* Training Environment (Table 4.2) */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <p className="mb-2.5 font-mono text-[10.5px] font-bold text-[#0F172A]">
          Training Environment (Table 4.2)
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {TRAINING_ENV.map(([k, v]) => (
            <div
              key={k}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-[9.5px]"
            >
              <span className="text-slate-500">{k}</span>
              <span className="truncate font-semibold text-[#0F172A]">{v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Future Scope (Ch. 5.2) */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5">
        <p className="mb-2.5 font-mono text-[10.5px] font-bold text-[#0F172A]">
          Future Scope (Ch. 5.2)
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {FUTURE_SCOPE.map((item) => (
            <div
              key={item}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[10px] font-semibold text-slate-800"
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
