import type { ReactNode } from 'react';
import { Download, ExternalLink, Github, Terminal } from 'lucide-react';
import {
  getProjectCtas,
  type CtaKind,
  type MORE_CARTRIDGE_META,
  type ProjectItem,
} from '../data/projects';
import { SimulatorHost, hasSimulator } from '../simulators';

type SectionData = ProjectItem | typeof MORE_CARTRIDGE_META;

interface ProjectSectionProps {
  project: SectionData;
  index: number;
  isActive: boolean;
  slotLabel?: string;
  statusHint?: string;
  children?: ReactNode;
}

function isProjectItem(item: SectionData): item is ProjectItem {
  return 'isFeatured' in item;
}

function renderCtaIcon(kind: CtaKind) {
  if (kind === 'repo') return <Github className="h-3.5 w-3.5 shrink-0" />;
  if (kind === 'app') return <Download className="h-3.5 w-3.5 shrink-0" />;
  return <ExternalLink className="h-3.5 w-3.5 shrink-0" />;
}

export function ProjectSection({
  project,
  index,
  isActive,
  slotLabel,
  statusHint,
  children,
}: ProjectSectionProps) {
  const isLightText = project.textColor.toUpperCase() === '#FFFFFF';
  const chipClass = isLightText
    ? 'border-white/35 bg-white/15 text-white'
    : 'border-[#11111F]/30 bg-[#11111F]/10 text-[#11111F]';
  const mutedClass = isLightText ? 'text-white/85' : 'text-[#11111F]/80';

  const isFullProject = isProjectItem(project);
  const resolvedSimKey = isFullProject ? project.simKey : 'more';
  const simRegistered = hasSimulator(resolvedSimKey);
  const resolvedSlotLabel = slotLabel ?? `SLOT ${String(index + 1).padStart(2, '0')}`;
  const resolvedBarTitle = isFullProject
    ? `${project.title} — ${project.simKey}.cartridge`
    : `${project.title} — storage.box`;
  const resolvedStatus =
    statusHint ?? (isActive ? (simRegistered ? 'LIVE SIM' : 'ACTIVE') : 'STANDBY');

  const ctas = isFullProject ? getProjectCtas(project) : [];
  const hasMultipleCtas = ctas.length > 1;
  const secondaryCtaClass = isLightText
    ? 'border-2 border-white/80 bg-white/12 text-white hover:bg-white/22'
    : 'border-2 border-[#11111F]/70 bg-[#11111F]/10 text-[#11111F] hover:bg-[#11111F]/18';

  return (
    <section
      id={project.id}
      className="pointer-events-auto relative z-10 flex h-auto min-h-[100dvh] scroll-mt-14 flex-col justify-center overflow-visible pt-20 pb-10 opacity-100 visible sm:pt-20 sm:pb-12 lg:min-h-screen lg:scroll-mt-0 lg:pt-20 lg:pb-10"
      style={{
        backgroundColor: project.color,
        color: project.textColor,
      }}
    >
      {/* Keep exact outer container width/split/padding; items-start locks both columns to identical top Y */}
      <div className="mx-auto grid w-full max-w-[1560px] grid-cols-1 items-start gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(300px,30%)_1fr] lg:gap-8 lg:px-10 xl:gap-10">
        {/* Left ~30%: Uniform top-left baseline across every rig */}
        <div className="flex min-w-0 flex-col pt-1">
          <div className="flex min-h-[28px] flex-wrap items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider">
            <span className="rounded-[6px] border-2 border-[#11111F] bg-[#FFFFFF] px-2.5 py-0.5 text-[#11111F] brutal-shadow-sm">
              {project.serial}
            </span>
            <span className={`rounded-[6px] border px-2 py-0.5 ${chipClass}`}>
              {resolvedSlotLabel}
            </span>
            {isFullProject && (
              <span className={mutedClass}>
                {project.version} · {project.year}
              </span>
            )}
          </div>

          <h2 className="mt-3 break-words font-display text-3xl font-bold leading-[0.98] tracking-[-0.03em] sm:text-5xl lg:text-[3.35rem] xl:text-[3.85rem] 2xl:text-[4.35rem]">
            {project.title}
          </h2>

          <p className="mt-5 break-words text-base font-medium leading-snug sm:mt-8 lg:mt-10 lg:text-[17px] xl:mt-12">
            {project.shortPitch}
          </p>

          {isFullProject && (
            <p className={`mt-3 break-words text-sm leading-relaxed lg:text-[15px] ${mutedClass}`}>
              {project.description}
            </p>
          )}

          {isFullProject && (
            <div className="mt-5 flex flex-wrap gap-2">
              {project.stack.map((tech) => (
                <span
                  key={tech}
                  className={`rounded-[6px] border px-2.5 py-1 font-mono text-xs font-semibold sm:text-[13px] ${chipClass}`}
                >
                  {tech}
                </span>
              ))}
            </div>
          )}

          {isFullProject && ctas.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {ctas.map((cta) => {
                const isPrimary = !hasMultipleCtas || cta.kind !== 'repo';
                const baseClass = isPrimary
                  ? 'border-2 border-[#11111F] bg-[#FFFFFF] text-[#11111F] brutal-shadow-sm'
                  : secondaryCtaClass;

                if (!cta.href) {
                  return (
                    <span
                      key={cta.kind}
                      aria-disabled="true"
                      title="Live website URL pending"
                      className={`inline-flex cursor-not-allowed items-center gap-2 rounded-[9px] px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider opacity-55 sm:text-[13px] ${baseClass}`}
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
                    className={`inline-flex items-center gap-2 rounded-[9px] px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider transition-transform duration-150 hover:-translate-y-0.5 sm:text-[13px] ${baseClass}`}
                  >
                    {renderCtaIcon(cta.kind)}
                    {cta.label}
                  </a>
                );
              })}
            </div>
          )}

          {isFullProject && project.coldStartNote && (
            <div className={`mt-4 flex items-start gap-2 rounded-[8px] border px-3.5 py-2 font-mono text-[11px] leading-relaxed sm:text-xs ${chipClass}`}>
              <span
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full border border-[#11111F] bg-[#FFD426]"
                aria-hidden="true"
              />
              <span>{project.coldStartNote}</span>
            </div>
          )}
        </div>

        {/* Right ~70%: Solid black top bar + pure white body wrapper */}
        <div className="flex w-full min-w-0 max-w-full flex-col overflow-hidden rounded-[14px] border-2 border-[#11111F] bg-white text-[#11111F] brutal-shadow-lg">
          {/* Top Utility Bar */}
          <div className="flex items-center justify-between gap-2 border-b-2 border-[#11111F] bg-[#11111F] px-3 py-2 text-white sm:px-4 sm:py-2.5">
            <div className="flex min-w-0 items-center gap-2 font-mono text-[11px] font-semibold sm:text-xs">
              <Terminal className="h-3.5 w-3.5 shrink-0 text-[#FFD426]" />
              <span className="min-w-0 truncate">{resolvedBarTitle}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2.5 font-mono text-[10px] font-bold uppercase tracking-wider">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-white/90">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isActive ? 'bg-[#00E676]' : 'bg-[#FFD426]/70'
                  }`}
                />
                {resolvedStatus}
              </span>
              <span className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FF3358]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#FFD426]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#00B86B]" />
              </span>
            </div>
          </div>

          {/* Pure white simulator content area wrapper (fluid height on mobile, strictly fixed height on desktop) */}
          <div className="flex min-h-[380px] min-w-0 flex-col bg-white lg:h-[min(74vh,680px)] lg:min-h-0 lg:overflow-hidden">
            {children ??
              (simRegistered ? (
                <SimulatorHost
                  simKey={resolvedSimKey}
                  isActive={isActive}
                  accentColor={project.color}
                />
              ) : null)}
          </div>
        </div>
      </div>
    </section>
  );
}
