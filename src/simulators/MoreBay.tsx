import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Download, ExternalLink, Github, RotateCcw, RotateCw, Terminal } from 'lucide-react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  extraRepos,
  getOverflowProjects,
  getProjectCtas,
  type CtaKind,
  type PrimaryType,
  type ProjectCta,
} from '../data/projects';
import type { SimulatorProps } from './index';

// Keep TypingSim in its own separate lazy chunk
const LazyTypingSim = lazy(() => import('./TypingSim'));

const CARD_PALETTE: Record<string, string> = {
  'pygame-ii': '#F4C95D',     // warm gold
  'minor-project': '#C4B5FD', // soft lavender
  'gdsc-gbu': '#6EE7B7',      // mint jade
  'dxb-decor': '#FDA4AF',     // soft rose
};

const FALLBACK_PALETTE = ['#FDBA74', '#93C5FD', '#BEF264', '#E2E8F0'];

const extraPreviewModules = import.meta.glob<string>(
  '../assets/previews/*.{webp,png,jpg,jpeg}',
  { eager: true, query: '?url', import: 'default' },
);

const EXTRA_PREVIEW_EXT_PRIORITY = ['webp', 'png', 'jpg', 'jpeg'] as const;
const EXTRA_PREVIEW_ALIASES: Record<string, string[]> = {
  'gdsc-gbu': ['gdsc-gbu', 'gdsc_gbu', 'gdsc', 'gdscgbu'],
};

const extraPreviewLookup = (() => {
  const byNameAndExt = new Map<
    string,
    Partial<Record<(typeof EXTRA_PREVIEW_EXT_PRIORITY)[number], string>>
  >();

  for (const [path, url] of Object.entries(extraPreviewModules)) {
    const match = path.match(/\/([^/]+)\.([^./]+)$/);
    if (!match) continue;
    const name = match[1].toLowerCase();
    const ext = match[2].toLowerCase() as (typeof EXTRA_PREVIEW_EXT_PRIORITY)[number];
    if (!EXTRA_PREVIEW_EXT_PRIORITY.includes(ext)) continue;
    const entry = byNameAndExt.get(name) ?? {};
    entry[ext] = url;
    byNameAndExt.set(name, entry);
  }

  const resolved = new Map<string, string>();
  for (const [name, entry] of byNameAndExt.entries()) {
    for (const ext of EXTRA_PREVIEW_EXT_PRIORITY) {
      const candidateUrl = entry[ext];
      if (candidateUrl) {
        resolved.set(name, candidateUrl);
        break;
      }
    }
  }
  return resolved;
})();

function resolveExtraPreviewUrl(id: string): string | null {
  const key = id.toLowerCase();
  const candidates = EXTRA_PREVIEW_ALIASES[key] ?? [key];
  for (const candidate of candidates) {
    const url = extraPreviewLookup.get(candidate.toLowerCase());
    if (url) return url;
  }
  return null;
}

interface ArchiveCardData {
  id: string;
  title: string;
  description: string;
  stack: string[];
  primaryType: PrimaryType;
  ctas: ProjectCta[];
  color: string;
  serial: string;
  version: string;
  year: string;
  slotLabel: string;
  isClientSim?: boolean;
}

function renderCtaIcon(kind: CtaKind) {
  if (kind === 'repo') return <Github className="h-3.5 w-3.5 shrink-0" />;
  if (kind === 'app') return <Download className="h-3.5 w-3.5 shrink-0" />;
  return <ExternalLink className="h-3.5 w-3.5 shrink-0" />;
}

function buildBarcodeBars(serial: string): Array<{ x: number; w: number }> {
  const bars: Array<{ x: number; w: number }> = [];
  let barX = 0;
  let seed = serial.charCodeAt(serial.length - 1) || 7;
  while (barX < 314) {
    seed = (seed * 31 + 17) % 97;
    const w = seed % 4 === 0 ? 7 : seed % 3 === 0 ? 5 : 3;
    const gap = seed % 5 === 0 ? 6 : 4;
    bars.push({ x: barX, w });
    barX += w + gap;
  }
  return bars;
}

function CartridgeSpineTop({
  serial,
  isFlipped,
  onToggleFlip,
}: {
  serial: string;
  isFlipped: boolean;
  onToggleFlip: () => void;
}) {
  return (
    <div className="relative flex items-center justify-between gap-2 border-b-2 border-[#11111F] bg-black/10 px-1 py-1">
      {/* Narrow raised left outer thumb-grip block + rivet + serial pill */}
      <div className="flex min-w-0 items-center gap-1.5">
        <span
          className="h-5 w-2 shrink-0 rounded-[2px] border border-[#11111F] bg-black/25"
          aria-hidden="true"
        />
        <span className="h-2 w-2 shrink-0 rounded-full bg-[#11111F]" aria-hidden="true" />
        <span className="truncate rounded-[4px] bg-[#11111F] px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-[#FFD426]">
          {serial}
        </span>
      </div>

      {/* Center subtle embossed grip grooves */}
      <div
        className="hidden flex-1 items-center justify-center gap-1 px-2 sm:flex"
        aria-hidden="true"
      >
        <span className="h-[2px] w-full max-w-[90px] rounded-full bg-[#11111F]/25" />
      </div>

      {/* Right vents + green indicator dot + FLIP/FRONT button + outer thumb-grip block */}
      <div className="flex shrink-0 items-center gap-1.5">
        <span className="hidden items-center gap-[3px] sm:flex" aria-hidden="true">
          <span className="h-2.5 w-[2px] rounded-full bg-[#11111F]/70" />
          <span className="h-2.5 w-[2px] rounded-full bg-[#11111F]/70" />
          <span className="h-2.5 w-[2px] rounded-full bg-[#11111F]/70" />
        </span>
        <span
          className="h-2 w-2 shrink-0 rounded-full border border-[#11111F] bg-[#22C55E]"
          aria-hidden="true"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFlip();
          }}
          aria-pressed={isFlipped}
          aria-label="Flip cartridge"
          className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-[#11111F] bg-white px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#11111F] transition-colors hover:bg-[#FFD426] active:bg-[#f2c414]"
        >
          {isFlipped ? (
            <>
              <RotateCcw className="h-2.5 w-2.5" />
              FRONT
            </>
          ) : (
            <>
              <RotateCw className="h-2.5 w-2.5" />
              FLIP
            </>
          )}
        </button>
        <span
          className="h-5 w-2 shrink-0 rounded-[2px] border border-[#11111F] bg-black/25"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

function CartridgeChinAndGoldPins() {
  return (
    <div className="mt-auto">
      {/* Compact bottom chin with downward insert chevron flanked by grip lines */}
      <div className="flex items-center justify-between border-t-2 border-[#11111F] bg-black/10 px-3 py-1">
        <span className="flex items-center gap-1" aria-hidden="true">
          <span className="h-[2px] w-8 rounded-full bg-[#11111F]/35 sm:w-10" />
        </span>
        <span
          className="font-mono text-[9px] font-bold leading-none text-[#11111F]"
          aria-hidden="true"
        >
          ▼
        </span>
        <span className="flex items-center gap-1" aria-hidden="true">
          <span className="h-[2px] w-8 rounded-full bg-[#11111F]/35 sm:w-10" />
        </span>
      </div>

      {/* Full-width gold (#E5B84B) PCB connector teeth strip matching Cartridge.tsx */}
      <div
        className="h-4 w-full border-t-2 border-[#11111F] sm:h-[18px]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to right, #1A1A2C 0 12px, #E5B84B 12px 26px)',
        }}
        aria-hidden="true"
      />
    </div>
  );
}

function SideGripTicks({ side }: { side: 'left' | 'right' }) {
  return (
    <span
      className={`pointer-events-none absolute top-1/2 hidden -translate-y-1/2 flex-col gap-1.5 sm:flex ${
        side === 'left' ? 'left-[2px]' : 'right-[2px]'
      }`}
      aria-hidden="true"
    >
      <span className="h-[2px] w-1.5 rounded-full bg-[#11111F]/40" />
      <span className="h-[2px] w-1.5 rounded-full bg-[#11111F]/40" />
      <span className="h-[2px] w-1.5 rounded-full bg-[#11111F]/40" />
      <span className="h-[2px] w-1.5 rounded-full bg-[#11111F]/40" />
    </span>
  );
}

/**
 * Exact HTML/CSS/SVG recreation of drawBackTexture() in src/three/cartridgeTextures.ts.
 */
function BackSpecSticker({
  card,
  wide = false,
}: {
  card: ArchiveCardData;
  wide?: boolean;
}) {
  const bars = useMemo(() => buildBarcodeBars(card.serial), [card.serial]);
  const metaRows: Array<[string, string]> = [
    ['SERIAL', card.serial],
    ['VERSION', card.version],
    ['YEAR', card.year],
    [
      card.isClientSim ? 'MODE' : 'TYPE',
      card.isClientSim
        ? 'CLIENT-SIDE'
        : card.primaryType === 'app'
          ? 'APP'
          : 'WEBSITE',
    ],
  ];

  return (
    <div
      className={`flex flex-1 flex-col ${wide ? 'p-4 sm:p-5' : 'p-3 sm:p-3.5'}`}
    >
      {/* Recessed dark #11111F bezel framing the off-white #F8F6F0 spec sticker */}
      <div className="flex flex-1 flex-col rounded-[8px] border-2 border-[#11111F] bg-[#11111F] p-1.5 sm:p-2">
        <div className="flex flex-1 flex-col justify-between overflow-hidden rounded-[4px] border-2 border-[#11111F] bg-[#F8F6F0] text-[#11111F]">
          {/* Header bar matching drawBackTexture */}
          <div
            className={`flex items-center justify-between gap-2 bg-[#11111F] ${
              wide ? 'px-4 py-2.5 sm:px-5 sm:py-3' : 'px-2.5 py-2'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`shrink-0 ${wide ? 'h-6 w-2.5' : 'h-4 w-2'}`}
                style={{ backgroundColor: card.color }}
                aria-hidden="true"
              />
              <span
                className={`truncate font-display font-bold text-[#F4F1EA] ${
                  wide ? 'text-lg sm:text-xl' : 'text-sm sm:text-[15px]'
                }`}
              >
                {card.title}
              </span>
            </div>
            <span
              className={`shrink-0 font-mono font-bold uppercase tracking-wider text-[#FFD426] ${
                wide ? 'text-xs sm:text-sm' : 'text-[9px]'
              }`}
            >
              SPEC LABEL
            </span>
          </div>

          {/* Spec sticker body */}
          <div
            className={`flex flex-1 flex-col justify-between ${
              wide ? 'gap-4 p-4 sm:p-5' : 'gap-2.5 p-2.5 sm:p-3'
            }`}
          >
            {/* 2x2 rounded #E8E4DA metadata boxes */}
            <div
              className={`grid grid-cols-2 ${
                wide ? 'gap-3 sm:grid-cols-4' : 'gap-2'
              }`}
            >
              {metaRows.map(([label, val]) => (
                <div
                  key={label}
                  className={`rounded-[6px] border-2 border-[#11111F] bg-[#E8E4DA] ${
                    wide ? 'px-3.5 py-2.5' : 'px-2 py-1.5'
                  }`}
                >
                  <p
                    className={`font-mono font-bold uppercase tracking-wider text-[#4A4A5E] ${
                      wide ? 'text-[10px]' : 'text-[8px]'
                    }`}
                  >
                    {label}
                  </p>
                  <p
                    className={`truncate font-mono font-bold text-[#11111F] ${
                      wide ? 'mt-0.5 text-sm sm:text-base' : 'text-[11px] sm:text-xs'
                    }`}
                  >
                    {val}
                  </p>
                </div>
              ))}
            </div>

            {/* Included stack / modules */}
            <div className={wide ? 'flex flex-col gap-2' : 'flex flex-col gap-1.5'}>
              <p
                className={`font-mono font-bold uppercase tracking-wider text-[#4A4A5E] ${
                  wide ? 'text-[11px]' : 'text-[8px]'
                }`}
              >
                INCLUDED STACK / MODULES
              </p>
              <div className={`flex flex-wrap ${wide ? 'gap-2' : 'gap-1.5'}`}>
                {card.stack.map((tech) => (
                  <span
                    key={tech}
                    className={`rounded-[5px] border-2 border-[#11111F] font-mono font-bold text-[#11111F] ${
                      wide
                        ? 'px-3 py-1 text-xs'
                        : 'px-2 py-0.5 text-[10px]'
                    }`}
                    style={{ backgroundColor: card.color }}
                  >
                    {tech}
                  </span>
                ))}
              </div>
              {wide && (
                <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[#4A4A5E] sm:text-sm">
                  {card.description}
                </p>
              )}
            </div>

            {/* Cooling vents + Barcode row */}
            <div
              className={`grid items-end ${
                wide
                  ? 'grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-8'
                  : 'grid-cols-[1fr_1.15fr] gap-2.5'
              }`}
            >
              <div>
                <p
                  className={`font-mono font-bold uppercase tracking-wider text-[#4A4A5E] ${
                    wide ? 'mb-2 text-[10px]' : 'mb-1 text-[8px]'
                  }`}
                >
                  COOLING VENTS
                </p>
                <div className={`flex flex-col ${wide ? 'gap-1.5' : 'gap-1'}`}>
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`w-full rounded-full bg-[#11111F] ${
                        wide ? 'h-2 max-w-[360px]' : 'h-[4px]'
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
              </div>

              <div className={wide ? 'sm:justify-self-end sm:w-full sm:max-w-[340px]' : ''}>
                <div
                  className={`flex flex-col items-center rounded-[5px] border-2 border-[#11111F] bg-white ${
                    wide ? 'px-3 py-2' : 'px-1.5 py-1'
                  }`}
                >
                  <svg
                    viewBox="0 0 320 44"
                    className={`w-full ${wide ? 'h-10 sm:h-11' : 'h-7'}`}
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    {bars.map((b, idx) => (
                      <rect
                        key={idx}
                        x={b.x}
                        y={2}
                        width={b.w}
                        height={40}
                        fill="#11111F"
                      />
                    ))}
                  </svg>
                  <span
                    className={`mt-0.5 font-mono font-bold tracking-wider text-[#11111F] ${
                      wide ? 'text-[11px]' : 'text-[8px]'
                    }`}
                  >
                    *{card.serial}-{card.year}*
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom stamp line matching drawBackTexture */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#11111F]/15 pt-1.5">
              <p
                className={`font-mono font-semibold uppercase tracking-wide text-[#4A4A5E] ${
                  wide ? 'text-[10px]' : 'text-[7px] leading-tight'
                }`}
              >
                DESIGNED BY ABHISHEK KUMAR · STATIC CARTRIDGE HARDWARE
              </p>
              {wide && (
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#11111F]">
                  {card.slotLabel}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RepoIllustration({ id }: { id: string }) {
  if (id === 'pygame-ii') {
    return (
      <svg viewBox="0 0 240 150" className="h-full w-full" aria-hidden="true">
        <rect width="240" height="150" fill="#FFFDF7" />
        <rect x="14" y="12" width="68" height="20" rx="4" fill="#11111F" />
        <text
          x="48"
          y="26"
          textAnchor="middle"
          fill="#FFD426"
          fontSize="10"
          fontWeight="700"
          fontFamily="monospace"
        >
          HI 0420
        </text>
        <rect x="150" y="28" width="38" height="10" rx="5" fill="#E5E0D5" />
        <rect x="110" y="42" width="28" height="8" rx="4" fill="#E5E0D5" />
        <g transform="translate(66,52)">
          <rect x="4" y="0" width="20" height="18" rx="3" fill="#11111F" />
          <rect x="16" y="5" width="4" height="4" fill="#F4C95D" />
          <rect
            x="2"
            y="18"
            width="22"
            height="20"
            rx="2"
            fill="#F4C95D"
            stroke="#11111F"
            strokeWidth="3"
          />
          <rect x="0" y="38" width="8" height="10" fill="#11111F" />
          <rect x="16" y="32" width="9" height="8" fill="#11111F" />
        </g>
        <rect
          x="150"
          y="84"
          width="26"
          height="36"
          rx="3"
          fill="#FF3358"
          stroke="#11111F"
          strokeWidth="3"
        />
        <line x1="158" y1="92" x2="158" y2="112" stroke="#11111F" strokeWidth="2.5" />
        <line
          x1="12"
          y1="122"
          x2="228"
          y2="122"
          stroke="#11111F"
          strokeWidth="3"
          strokeDasharray="10 6"
        />
        <rect x="12" y="128" width="216" height="10" fill="#F4C95D" opacity="0.4" />
      </svg>
    );
  }

  if (id === 'minor-project') {
    return (
      <svg viewBox="0 0 240 150" className="h-full w-full" aria-hidden="true">
        <rect width="240" height="150" fill="#FAF8FF" />
        <rect
          x="16"
          y="14"
          width="208"
          height="26"
          rx="6"
          fill="#FFFFFF"
          stroke="#11111F"
          strokeWidth="2.5"
        />
        <circle cx="32" cy="27" r="5" fill="none" stroke="#11111F" strokeWidth="2" />
        <line x1="36" y1="31" x2="40" y2="35" stroke="#11111F" strokeWidth="2" />
        <rect x="48" y="24" width="86" height="6" rx="3" fill="#C4B5FD" />
        {[16, 86, 156].map((x, idx) => (
          <g key={x} transform={`translate(${x},54)`}>
            <rect
              width="64"
              height="80"
              rx="6"
              fill="#FFFFFF"
              stroke="#11111F"
              strokeWidth="2.5"
            />
            <rect
              x="0"
              y="0"
              width="64"
              height="18"
              rx="4"
              fill={idx === 1 ? '#C4B5FD' : '#EAE5DA'}
              stroke="#11111F"
              strokeWidth="2"
            />
            <line
              x1="10"
              y1="32"
              x2="54"
              y2="32"
              stroke="#11111F"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <line
              x1="10"
              y1="45"
              x2="46"
              y2="45"
              stroke="#11111F"
              strokeWidth="2"
              opacity="0.45"
              strokeLinecap="round"
            />
            <line
              x1="10"
              y1="56"
              x2="50"
              y2="56"
              stroke="#11111F"
              strokeWidth="2"
              opacity="0.45"
              strokeLinecap="round"
            />
            <rect x="10" y="65" width="24" height="6" rx="3" fill="#C4B5FD" />
          </g>
        ))}
      </svg>
    );
  }

  if (id === 'gdsc-gbu') {
    return (
      <svg viewBox="0 0 240 150" className="h-full w-full" aria-hidden="true">
        <rect width="240" height="150" fill="#F4FFFA" />
        <rect x="0" y="0" width="240" height="28" fill="#11111F" />
        {['#4285F4', '#EA4335', '#FBBC04', '#34A853'].map((c, idx) => (
          <circle key={c} cx={22 + idx * 14} cy={14} r={4.5} fill={c} />
        ))}
        <rect x="172" y="8" width="52" height="12" rx="6" fill="#6EE7B7" />
        <rect x="24" y="48" width="142" height="14" rx="4" fill="#11111F" />
        <rect
          x="24"
          y="70"
          width="106"
          height="10"
          rx="4"
          fill="#6EE7B7"
          stroke="#11111F"
          strokeWidth="1.5"
        />
        <rect x="24" y="88" width="160" height="6" rx="3" fill="#94A3B8" opacity="0.55" />
        <rect x="24" y="108" width="84" height="24" rx="12" fill="#11111F" />
        <text
          x="66"
          y="124"
          textAnchor="middle"
          fill="#6EE7B7"
          fontSize="9.5"
          fontWeight="700"
          fontFamily="monospace"
        >
          EVENTS →
        </text>
        <circle
          cx="196"
          cy="76"
          r="22"
          fill="#6EE7B7"
          opacity="0.45"
          stroke="#11111F"
          strokeWidth="2.5"
        />
        <circle cx="196" cy="76" r="8" fill="#11111F" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" aria-hidden="true">
      <rect width="240" height="150" fill="#FFF8F9" />
      <line x1="16" y1="26" x2="224" y2="26" stroke="#11111F" strokeWidth="2" />
      <text
        x="16"
        y="19"
        fill="#11111F"
        fontSize="11"
        fontWeight="700"
        fontFamily="sans-serif"
        letterSpacing="2"
      >
        DXB DECOR
      </text>
      <rect
        x="180"
        y="9"
        width="44"
        height="12"
        rx="6"
        fill="#FDA4AF"
        stroke="#11111F"
        strokeWidth="1.5"
      />
      {[20, 92, 164].map((x, idx) => (
        <g key={x} transform={`translate(${x},38)`}>
          <rect
            width="56"
            height="94"
            rx="6"
            fill="#FFFFFF"
            stroke="#11111F"
            strokeWidth="2.2"
          />
          <ellipse
            cx="28"
            cy={idx === 1 ? 30 : 34}
            rx="11"
            ry={idx === 1 ? 16 : 12}
            fill="#00B86B"
            stroke="#11111F"
            strokeWidth="2"
          />
          <polygon
            points={
              idx === 0
                ? '14,48 42,48 36,76 20,76'
                : idx === 1
                  ? '16,46 40,46 44,76 12,76'
                  : '15,50 41,50 38,76 18,76'
            }
            fill={idx === 1 ? '#FDA4AF' : '#EAE5DA'}
            stroke="#11111F"
            strokeWidth="2.2"
          />
          <rect x="10" y="82" width="36" height="5" rx="2.5" fill="#11111F" opacity="0.25" />
        </g>
      ))}
    </svg>
  );
}

export default function MoreBay({ isActive }: SimulatorProps) {
  const trayRef = useRef<HTMLDivElement>(null);
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [failedPreviewIds, setFailedPreviewIds] = useState<Record<string, boolean>>({});
  const overflowProjects = useMemo(() => getOverflowProjects(), []);

  const typingProject = useMemo(
    () => overflowProjects.find((p) => p.simKey === 'typing') ?? null,
    [overflowProjects],
  );
  const remainingOverflow = useMemo(
    () => overflowProjects.filter((p) => p.simKey !== 'typing'),
    [overflowProjects],
  );

  const primaryCard = useMemo<ArchiveCardData | null>(() => {
    if (!typingProject) return null;
    return {
      id: typingProject.id,
      title: typingProject.title,
      description: typingProject.description,
      stack: typingProject.stack,
      primaryType: typingProject.primaryType,
      ctas: getProjectCtas(typingProject),
      color: '#38BDF8',
      serial: 'MORE-01',
      version: typingProject.version || 'v1.0',
      year: typingProject.year || '2026',
      slotLabel: 'MORE BAY · PRIMARY',
      isClientSim: true,
    };
  }, [typingProject]);

  const bottomCards = useMemo<ArchiveCardData[]>(() => {
    return [
      ...remainingOverflow.map((p, idx) => ({
        id: p.id,
        title: p.title,
        description: p.shortPitch,
        stack: p.stack,
        primaryType: p.primaryType,
        ctas: getProjectCtas(p),
        color:
          CARD_PALETTE[p.id] ?? p.color ?? FALLBACK_PALETTE[idx % FALLBACK_PALETTE.length],
        serial: p.serial,
        version: p.version || 'v1.0',
        year: p.year || '2026',
        slotLabel: `SLOT ${String(idx + 2).padStart(2, '0')}`,
      })),
      ...extraRepos.map((repo, idx) => ({
        id: repo.id,
        title: repo.name,
        description: repo.summary,
        stack: repo.stack,
        primaryType: repo.primaryType,
        ctas: getProjectCtas(repo),
        color: CARD_PALETTE[repo.id] ?? FALLBACK_PALETTE[idx % FALLBACK_PALETTE.length],
        serial: `EXTRA-${String(idx + 1).padStart(2, '0')}`,
        version: 'v1.0',
        year: repo.year || '2026',
        slotLabel: `ARCHIVE ${String(idx + 1).padStart(2, '0')}`,
      })),
    ];
  }, [remainingOverflow]);

  const toggleFlip = (id: string) => {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Refresh ScrollTrigger whenever MoreBay mounts or changes height (e.g. after lazy TypingSim resolves)
  useEffect(() => {
    const el = trayRef.current;
    if (!el || typeof window === 'undefined') return;

    let timer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 100);

    if (typeof ResizeObserver === 'undefined') {
      return () => window.clearTimeout(timer);
    }

    let lastHeight = el.offsetHeight;
    const ro = new ResizeObserver(() => {
      const nextHeight = el.offsetHeight;
      if (Math.abs(nextHeight - lastHeight) < 2) return;
      lastHeight = nextHeight;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 120);
    });
    ro.observe(el);

    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
    };
  }, []);

  const primaryFlipped = primaryCard ? Boolean(flippedIds[primaryCard.id]) : false;

  return (
    <div
      ref={trayRef}
      className="flex w-full flex-col gap-5 rounded-[14px] border-2 border-[#11111F] bg-[#11111F] p-3 text-[#11111F] sm:gap-6 sm:p-5 lg:gap-8 lg:p-8"
    >
      {/* Top Featured Cartridge (Full width, #38BDF8 sky blue) */}
      {primaryCard && (
        <div className="transition-transform duration-200 ease-out hover:-translate-y-2 hover:drop-shadow-[0_14px_0_rgba(255,255,255,0.12)]">
          <div className="cartridge-perspective">
            <div className={`cartridge-flipper grid ${primaryFlipped ? 'is-flipped' : ''}`}>
              {/* FRONT FACE */}
              <article
                aria-hidden={primaryFlipped}
                className={`cartridge-face col-start-1 row-start-1 flex h-full w-full flex-col overflow-hidden rounded-[10px] border-2 border-[#11111F] ${
                  primaryFlipped ? 'pointer-events-none' : ''
                }`}
                style={{ backgroundColor: primaryCard.color }}
              >
                <div className="relative flex flex-1 flex-col">
                  <CartridgeSpineTop
                    serial={primaryCard.serial}
                    isFlipped={false}
                    onToggleFlip={() => toggleFlip(primaryCard.id)}
                  />
                  <SideGripTicks side="left" />
                  <SideGripTicks side="right" />

                  <div className="grid flex-1 grid-cols-1 items-start gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(280px,30%)_1fr] lg:gap-7">
                    {/* Left: Header / Info / Exact ProjectSection white CTA button */}
                    <div className="flex flex-col items-start pt-1 text-[#11111F]">
                      <h3 className="font-display text-3xl font-bold leading-[1.02] tracking-[-0.03em] text-[#11111F] sm:text-4xl lg:text-[2.6rem] xl:text-[3rem]">
                        {primaryCard.title}
                      </h3>
                      <p className="mt-8 text-base font-medium leading-snug text-[#11111F] sm:text-lg lg:mt-10 xl:mt-12">
                        {typingProject?.shortPitch ?? primaryCard.description}
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-[#11111F]/85 lg:text-[15px]">
                        {primaryCard.description}
                      </p>

                      <div className="mt-5 flex flex-wrap gap-1.5">
                        {primaryCard.stack.map((tech) => (
                          <span
                            key={tech}
                            className="rounded-[6px] border border-[#11111F]/30 bg-[#11111F]/10 px-2.5 py-1 font-mono text-xs font-semibold text-[#11111F]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        {primaryCard.ctas.map((cta) => {
                          const isPrimary = primaryCard.ctas.length === 1 || cta.kind !== 'repo';
                          const styleClass = isPrimary
                            ? 'border-2 border-[#11111F] bg-[#FFFFFF] text-[#11111F] brutal-shadow-sm'
                            : 'border-2 border-[#11111F]/70 bg-[#11111F]/10 text-[#11111F] hover:bg-[#11111F]/18';

                          if (!cta.href) {
                            return (
                              <span
                                key={cta.kind}
                                aria-disabled="true"
                                className={`inline-flex cursor-not-allowed items-center gap-2 rounded-[9px] px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider opacity-55 sm:text-[13px] ${styleClass}`}
                              >
                                {renderCtaIcon(cta.kind)}
                                {cta.label}
                              </span>
                            );
                          }

                          return (
                            <a
                              key={cta.kind}
                              href={cta.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`inline-flex items-center gap-2 rounded-[9px] px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider transition-transform duration-150 hover:-translate-y-0.5 sm:text-[13px] ${styleClass}`}
                            >
                              {renderCtaIcon(cta.kind)}
                              {cta.label}
                            </a>
                          );
                        })}
                      </div>
                    </div>

                    {/* Right: Black-top simulation frame matching ProjectSection.tsx */}
                    <div className="flex min-h-[380px] w-full min-w-0 flex-col overflow-hidden rounded-[12px] border-2 border-[#11111F] bg-white lg:h-[540px]">
                      <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-[#11111F] bg-[#11111F] px-3 py-2 text-white sm:px-4">
                        <div className="flex min-w-0 items-center gap-2 font-mono text-[11px] font-semibold sm:text-xs">
                          <Terminal className="h-3.5 w-3.5 shrink-0 text-[#FFD426]" />
                          <span className="min-w-0 truncate">{primaryCard.title} - typing.cartridge</span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2.5 font-mono text-[10px] font-bold uppercase tracking-wider">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-white/90">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isActive && !primaryFlipped ? 'bg-[#00E676]' : 'bg-[#FFD426]/70'
                              }`}
                            />
                            {isActive && !primaryFlipped ? 'LIVE SIM' : 'STANDBY'}
                          </span>
                          <span className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
                            <span className="h-2.5 w-2.5 rounded-full bg-[#FF3358]" />
                            <span className="h-2.5 w-2.5 rounded-full bg-[#FFD426]" />
                            <span className="h-2.5 w-2.5 rounded-full bg-[#00B86B]" />
                          </span>
                        </div>
                      </div>

                      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
                        <Suspense
                          fallback={
                            <div className="flex flex-1 items-center justify-center bg-[#0B0C0F] font-mono text-xs font-bold uppercase tracking-widest text-[#F3F5F8]">
                              LOADING TYPING MASTER...
                            </div>
                          }
                        >
                          <LazyTypingSim isActive={isActive && !primaryFlipped} />
                        </Suspense>
                      </div>
                    </div>
                  </div>
                </div>

                <CartridgeChinAndGoldPins />
              </article>

              {/* BACK FACE — exact match to cartridgeTextures.ts spec sticker */}
              <article
                aria-hidden={!primaryFlipped}
                className={`cartridge-face cartridge-face-back col-start-1 row-start-1 flex h-full w-full flex-col overflow-hidden rounded-[10px] border-2 border-[#11111F] ${
                  !primaryFlipped ? 'pointer-events-none' : ''
                }`}
                style={{ backgroundColor: primaryCard.color }}
              >
                <div className="relative flex flex-1 flex-col">
                  <CartridgeSpineTop
                    serial={primaryCard.serial}
                    isFlipped={true}
                    onToggleFlip={() => toggleFlip(primaryCard.id)}
                  />
                  <SideGripTicks side="left" />
                  <SideGripTicks side="right" />
                  <BackSpecSticker card={primaryCard} wide />
                </div>

                <CartridgeChinAndGoldPins />
              </article>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Row: 4 colorful mini-cartridge cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7">
        {bottomCards.map((card) => {
          const isFlipped = Boolean(flippedIds[card.id]);
          const hasMultipleCtas = card.ctas.length > 1;
          const previewUrl = resolveExtraPreviewUrl(card.id);
          const showPreviewImage = Boolean(previewUrl && !failedPreviewIds[card.id]);
          return (
            <div
              key={card.id}
              className="transition-transform duration-200 ease-out hover:-translate-y-2 hover:drop-shadow-[0_14px_0_rgba(255,255,255,0.12)]"
            >
              <div className="cartridge-perspective h-full">
                <div className={`cartridge-flipper grid h-full ${isFlipped ? 'is-flipped' : ''}`}>
                  {/* FRONT FACE */}
                  <article
                    aria-hidden={isFlipped}
                    className={`cartridge-face col-start-1 row-start-1 flex h-full w-full flex-col overflow-hidden rounded-[10px] border-2 border-[#11111F] ${
                      isFlipped ? 'pointer-events-none' : ''
                    }`}
                    style={{ backgroundColor: card.color }}
                  >
                    <div className="relative flex flex-1 flex-col">
                      <CartridgeSpineTop
                        serial={card.serial}
                        isFlipped={false}
                        onToggleFlip={() => toggleFlip(card.id)}
                      />
                      <SideGripTicks side="left" />
                      <SideGripTicks side="right" />

                      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
                        <div className="aspect-[16/10] w-full overflow-hidden rounded-[7px] border-2 border-[#11111F] bg-white">
                          {showPreviewImage ? (
                            <img
                              src={previewUrl!}
                              alt={`${card.title} website preview`}
                              loading="lazy"
                              decoding="async"
                              onError={() =>
                                setFailedPreviewIds((prev) =>
                                  prev[card.id] ? prev : { ...prev, [card.id]: true },
                                )
                              }
                              className="h-full w-full bg-white object-contain p-1"
                            />
                          ) : (
                            <RepoIllustration id={card.id} />
                          )}
                        </div>

                        <h3 className="mt-3 font-display text-xl font-bold leading-tight text-[#11111F]">
                          {card.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#11111F]/80 sm:text-[13px]">
                          {card.description}
                        </p>

                        <div className="mt-auto flex flex-col gap-1.5 pt-4">
                          {card.ctas.map((cta) => {
                            const isPrimary = !hasMultipleCtas || cta.kind !== 'repo';
                            const styleClass = isPrimary
                              ? 'border-2 border-[#11111F] bg-[#FFFFFF] text-[#11111F] brutal-shadow-sm'
                              : 'border-2 border-[#11111F]/70 bg-[#11111F]/10 text-[#11111F] hover:bg-[#11111F]/18';

                            if (!cta.href) {
                              return (
                                <span
                                  key={cta.kind}
                                  aria-disabled="true"
                                  className={`inline-flex w-full cursor-not-allowed items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wide opacity-55 ${styleClass}`}
                                >
                                  {renderCtaIcon(cta.kind)}
                                  {cta.label}
                                </span>
                              );
                            }

                            return (
                              <a
                                key={cta.kind}
                                href={cta.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wide transition-transform duration-150 hover:-translate-y-0.5 ${styleClass}`}
                              >
                                {renderCtaIcon(cta.kind)}
                                {cta.label}
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <CartridgeChinAndGoldPins />
                  </article>

                  {/* BACK FACE — exact match to cartridgeTextures.ts spec sticker */}
                  <article
                    aria-hidden={!isFlipped}
                    className={`cartridge-face cartridge-face-back col-start-1 row-start-1 flex h-full w-full flex-col overflow-hidden rounded-[10px] border-2 border-[#11111F] ${
                      !isFlipped ? 'pointer-events-none' : ''
                    }`}
                    style={{ backgroundColor: card.color }}
                  >
                    <div className="relative flex flex-1 flex-col">
                      <CartridgeSpineTop
                        serial={card.serial}
                        isFlipped={true}
                        onToggleFlip={() => toggleFlip(card.id)}
                      />
                      <SideGripTicks side="left" />
                      <SideGripTicks side="right" />
                      <BackSpecSticker card={card} />
                    </div>

                    <CartridgeChinAndGoldPins />
                  </article>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
