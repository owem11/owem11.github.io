import type { ReactNode } from 'react';
import { ExternalLink, Github, Terminal } from 'lucide-react';
import type { MORE_CARTRIDGE_META, ProjectItem } from '../data/projects';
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

  const primaryCtaLabel = isFullProject
    ? project.primaryType === 'app'
      ? 'Get the app'
      : 'Open the full website'
    : '';
  const primaryCtaHref = isFullProject
    ? project.primaryType === 'app'
      ? project.repoUrl
      : project.demoUrl || project.repoUrl
    : '';
  const showSecondaryCodeLink =
    isFullProject && primaryCtaHref !== project.repoUrl;

  return (
    <section
      id={project.id}
      className="relative z-10 flex min-h-full flex-col justify-center scroll-mt-0 pt-[72px] pb-8 lg:min-h-screen lg:pt-20 lg:pb-10"
      style={{
        backgroundColor: project.color,
        color: project.textColor,
      }}
    >
      {/* Keep exact outer container width/split/padding; items-start locks both columns to identical top Y */}
      <div className="mx-auto grid w-full max-w-[1560px] grid-cols-1 items-start gap-6 px-5 sm:px-8 lg:grid-cols-[minmax(300px,30%)_1fr] lg:gap-8 lg:px-10 xl:gap-10">
        {/* Left ~30%: Uniform top-left baseline across every rig */}
        <div className="flex flex-col pt-1">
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

          <h2 className="mt-3 font-display text-4xl font-bold leading-[0.98] tracking-[-0.03em] sm:text-5xl lg:min-h-[10.2rem] lg:text-[3.35rem] xl:min-h-[11.7rem] xl:text-[3.85rem] 2xl:min-h-[13.2rem] 2xl:text-[4.35rem]">
            {project.title}
          </h2>

          <p className="mt-2 text-base font-medium leading-snug lg:min-h-[2.8rem] lg:text-[17px]">
            {project.shortPitch}
          </p>

          {isFullProject ? (
            <p className={`mt-2 text-sm leading-relaxed lg:min-h-[3.8rem] lg:text-[15px] ${mutedClass}`}>
              {project.description}
            </p>
          ) : (
            <div className="mt-2 hidden lg:block lg:min-h-[3.8rem]" aria-hidden="true" />
          )}

          {isFullProject && (
            <div className="mt-3.5 flex flex-wrap gap-2">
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

          {isFullProject && (
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <a
                href={primaryCtaHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-[9px] border-2 border-[#11111F] bg-[#FFFFFF] px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#11111F] brutal-shadow-sm transition-transform duration-150 hover:-translate-y-0.5 sm:text-sm"
              >
                <ExternalLink className="h-4 w-4" />
                {primaryCtaLabel}
              </a>

              {showSecondaryCodeLink && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold underline decoration-2 underline-offset-4 transition-opacity hover:opacity-80 sm:text-sm"
                >
                  <Github className="h-4 w-4" />
                  Read the code
                </a>
              )}
            </div>
          )}

          {isFullProject && project.coldStartNote && (
            <div className={`mt-3.5 flex items-start gap-2 rounded-[8px] border px-3.5 py-2 font-mono text-[11px] leading-relaxed sm:text-xs ${chipClass}`}>
              <span
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full border border-[#11111F] bg-[#FFD426]"
                aria-hidden="true"
              />
              <span>{project.coldStartNote}</span>
            </div>
          )}
        </div>

        {/* Right ~70%: Solid black top bar + pure white body wrapper */}
        <div className="flex w-full flex-col overflow-hidden rounded-[14px] border-2 border-[#11111F] bg-white text-[#11111F] brutal-shadow-lg">
          {/* Top Utility Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#11111F] bg-[#11111F] px-4 py-2.5 text-white">
            <div className="flex min-w-0 items-center gap-2 font-mono text-xs font-semibold">
              <Terminal className="h-3.5 w-3.5 shrink-0 text-[#FFD426]" />
              <span className="truncate">{resolvedBarTitle}</span>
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

          {/* Pure white simulator content area wrapper (strictly fixed height across all tabs) */}
          <div className="flex h-[540px] flex-col overflow-hidden bg-white sm:h-[580px] lg:h-[min(74vh,680px)]">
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
