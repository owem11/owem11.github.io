import { useMemo, useState } from 'react';
import type { TimelinePoint } from '../../hooks/useTypingEngine';
import type { TypingTheme } from './themes';

function buildSmoothPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i === 0 ? i : i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export function ResultsChart({
  timeline,
  theme,
}: {
  timeline: TimelinePoint[];
  theme: TypingTheme;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const W = 540;
  const H = 190;
  const padL = 34;
  const padR = 26;
  const padT = 14;
  const padB = 24;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const computed = useMemo(() => {
    const maxObservedWpm = Math.max(
      120,
      ...timeline.map((p) => Math.max(p.netWpm, p.rawWpm)),
    );
    const maxWpm = Math.ceil(maxObservedWpm / 50) * 50;
    const wpmTicks = [0, Math.round(maxWpm / 3), Math.round((maxWpm * 2) / 3), maxWpm];
    // Keep clean 0/50/100/150 ticks when maxWpm === 150
    const leftTicks = maxWpm === 150 ? [0, 50, 100, 150] : wpmTicks;

    const maxObservedErr = Math.max(4, ...timeline.map((p) => p.errors));
    const maxErr = Math.ceil(maxObservedErr / 2) * 2;
    const errTicks = [0, Math.round(maxErr / 2), maxErr];

    const xFor = (i: number) =>
      timeline.length <= 1
        ? padL + innerW / 2
        : padL + (i / (timeline.length - 1)) * innerW;
    const yWpm = (v: number) =>
      padT + innerH - (Math.max(0, Math.min(maxWpm, v)) / maxWpm) * innerH;
    const yErr = (v: number) =>
      padT + innerH - (Math.max(0, Math.min(maxErr, v)) / maxErr) * innerH;

    const netPts = timeline.map((p, i) => ({ x: xFor(i), y: yWpm(p.netWpm) }));
    const rawPts = timeline.map((p, i) => ({ x: xFor(i), y: yWpm(p.rawWpm) }));
    const netPath = buildSmoothPath(netPts);
    const rawPath = buildSmoothPath(rawPts);
    const netArea =
      netPts.length > 0
        ? `${netPath} L ${netPts[netPts.length - 1].x.toFixed(2)} ${(padT + innerH).toFixed(2)} L ${netPts[0].x.toFixed(2)} ${(padT + innerH).toFixed(2)} Z`
        : '';

    const xLabelStep =
      timeline.length <= 16 ? 2 : timeline.length <= 32 ? 5 : timeline.length <= 64 ? 10 : 20;

    return {
      maxWpm,
      leftTicks,
      errTicks,
      netPts,
      rawPts,
      netPath,
      rawPath,
      netArea,
      xFor,
      yErr,
      xLabelStep,
    };
  }, [timeline, innerW, innerH]);

  const hovered = hoverIdx !== null ? timeline[hoverIdx] : null;
  const gradId = `tm-net-fill-${theme.id}`;

  return (
    <div className="relative flex flex-1 flex-col">
      {/* Legend top-right */}
      <div className="mb-1 flex items-center justify-end gap-3 text-[10px]" style={{ color: 'var(--tm-subtext)' }}>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--tm-accent)' }} />
          Net WPM
        </span>
        <span className="inline-flex items-center gap-1">
          <span
            className="h-[2px] w-3 border-t-2 border-dashed"
            style={{ borderColor: 'var(--tm-subtext)' }}
          />
          Raw WPM
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--tm-error)' }} />
          Errors
        </span>
      </div>

      <div
        className="relative flex-1"
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={(e) => {
          if (timeline.length === 0) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = ((e.clientX - rect.left) / rect.width) * W;
          const norm = Math.max(0, Math.min(1, (relX - padL) / innerW));
          setHoverIdx(Math.round(norm * (timeline.length - 1)));
        }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="h-[175px] w-full sm:h-[190px]" aria-label="Typing speed timeline chart">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={theme.accent} stopOpacity="0.22" />
              <stop offset="100%" stopColor={theme.accent} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines + left WPM axis labels */}
          {computed.leftTicks.map((tick) => {
            const y = padT + innerH - (tick / computed.maxWpm) * innerH;
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke={theme.surfaceBorder}
                  strokeWidth="1"
                />
                <text
                  x={padL - 6}
                  y={y + 3}
                  textAnchor="end"
                  fill={theme.subtext}
                  fontSize="9"
                  fontFamily="'Geist Mono', 'JetBrains Mono', monospace"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Right error axis labels */}
          {computed.errTicks.map((tick) => {
            const y = computed.yErr(tick);
            return (
              <text
                key={tick}
                x={W - padR + 6}
                y={y + 3}
                textAnchor="start"
                fill={theme.error}
                fontSize="9"
                opacity="0.85"
                fontFamily="'Geist Mono', 'JetBrains Mono', monospace"
              >
                {tick}
              </text>
            );
          })}

          {/* Bottom X-axis labels */}
          {timeline.map((pt, i) => {
            const isFirst = i === 0;
            const isLast = i === timeline.length - 1;
            if (!isFirst && !isLast && i % computed.xLabelStep !== 0) return null;
            return (
              <text
                key={pt.second}
                x={computed.xFor(i)}
                y={H - 6}
                textAnchor="middle"
                fill={theme.subtext}
                fontSize="9"
                fontFamily="'Geist Mono', 'JetBrains Mono', monospace"
              >
                {pt.second}s
              </text>
            );
          })}

          {/* Area + Net WPM curve */}
          {computed.netArea && <path d={computed.netArea} fill={`url(#${gradId})`} />}
          {computed.rawPath && (
            <path
              d={computed.rawPath}
              fill="none"
              stroke={theme.subtext}
              strokeWidth="1.6"
              strokeDasharray="4 4"
              opacity="0.8"
            />
          )}
          {computed.netPath && (
            <path
              d={computed.netPath}
              fill="none"
              stroke={theme.accent}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          )}

          {/* Error dots only where errors > 0 */}
          {timeline.map((pt, i) => {
            if (pt.errors <= 0) return null;
            return (
              <circle
                key={`err-${pt.second}`}
                cx={computed.xFor(i)}
                cy={computed.yErr(pt.errors)}
                r="3.6"
                fill={theme.error}
                stroke={theme.surface}
                strokeWidth="1.4"
              />
            );
          })}

          {/* Hover vertical hairline */}
          {hoverIdx !== null && computed.netPts[hoverIdx] && (
            <g>
              <line
                x1={computed.xFor(hoverIdx)}
                y1={padT}
                x2={computed.xFor(hoverIdx)}
                y2={padT + innerH}
                stroke={theme.subtext}
                strokeWidth="1"
                strokeDasharray="2 2"
                opacity="0.65"
              />
              <circle
                cx={computed.netPts[hoverIdx].x}
                cy={computed.netPts[hoverIdx].y}
                r="4"
                fill={theme.accent}
                stroke={theme.surface}
                strokeWidth="1.5"
              />
            </g>
          )}
        </svg>

        {/* Scoped hover tooltip */}
        {hovered && hoverIdx !== null && (
          <div
            className="pointer-events-none absolute top-1 z-10 rounded-lg border px-2.5 py-1.5 font-mono text-[9.5px] shadow-md backdrop-blur-sm"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              color: theme.text,
              left: hoverIdx > timeline.length * 0.62 ? undefined : `${Math.min(72, (hoverIdx / Math.max(1, timeline.length - 1)) * 75 + 6)}%`,
              right: hoverIdx > timeline.length * 0.62 ? '28px' : undefined,
            }}
          >
            <span className="font-bold">{hovered.second}s</span> · Net{' '}
            <span className="font-bold">{hovered.netWpm}</span> / Raw{' '}
            <span>{hovered.rawWpm}</span> /{' '}
            <span style={{ color: hovered.errors > 0 ? theme.error : theme.subtext }}>
              {hovered.errors} err
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
