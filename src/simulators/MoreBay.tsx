import { Suspense, lazy, useMemo } from 'react';
import { ExternalLink, Github, Package } from 'lucide-react';
import { extraRepos, getOverflowProjects, type PrimaryType } from '../data/projects';
import type { SimulatorProps } from './index';

// Lazy-load TypingSim so it stays in its own separate chunk when inside MoreBay
const LazyTypingSim = lazy(() => import('./TypingSim'));

function getPrimaryCtaLabel(primaryType: PrimaryType): string {
  return primaryType === 'app' ? 'Get the app' : 'Open the full website';
}

export default function MoreBay({ isActive }: SimulatorProps) {
  const overflowProjects = useMemo(() => getOverflowProjects(), []);

  const typingProject = useMemo(
    () => overflowProjects.find((p) => p.simKey === 'typing') ?? null,
    [overflowProjects],
  );
  const otherOverflow = useMemo(
    () => overflowProjects.filter((p) => p.simKey !== 'typing'),
    [overflowProjects],
  );

  return (
    <div className="paper-grid flex h-full flex-1 flex-col gap-4 bg-[#E6F6FE] p-4 text-[#11111F] sm:p-5">
      {/* Storage Box Header Label */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border-2 border-[#11111F] bg-[#38BDF8] px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-wider brutal-shadow-sm">
        <span className="inline-flex items-center gap-1.5">
          <Package className="h-3.5 w-3.5" />
          Overflow Storage Tray
        </span>
        <span className="rounded bg-[#11111F] px-2 py-0.5 text-[10px] text-[#FFD426]">
          {overflowProjects.length + extraRepos.length} ITEMS
        </span>
      </div>

      {/* Top Tray Slot: typing-master (auto-removed if isFeatured flips to true) */}
      {typingProject && (
        <div className="overflow-hidden rounded-[12px] border-2 border-[#11111F] bg-white brutal-shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#11111F] bg-[#EAE5DA] px-3.5 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-[5px] border-2 border-[#11111F] px-2 py-0.5 font-mono text-[10px] font-bold"
                style={{
                  backgroundColor: typingProject.color,
                  color: typingProject.textColor,
                }}
              >
                {typingProject.serial}
              </span>
              <span className="font-display text-sm font-bold">
                {typingProject.title}
              </span>
              <span className="font-mono text-[10px] text-[#4A4A5E]">
                {typingProject.version} · {typingProject.year}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={
                  typingProject.primaryType === 'app'
                    ? typingProject.repoUrl
                    : typingProject.demoUrl || typingProject.repoUrl
                }
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-[6px] border-2 border-[#11111F] bg-white px-2.5 py-1 font-mono text-[10px] font-bold text-[#11111F] hover:bg-[#FFD426]"
              >
                <ExternalLink className="h-3 w-3" />
                {getPrimaryCtaLabel(typingProject.primaryType)}
              </a>
              {typingProject.demoUrl && (
                <a
                  href={typingProject.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[10px] font-bold underline underline-offset-2"
                >
                  <Github className="h-3 w-3" />
                  Read the code
                </a>
              )}
            </div>
          </div>

          <Suspense
            fallback={
              <div className="flex min-h-[300px] items-center justify-center bg-[#141422] font-mono text-xs font-bold uppercase tracking-widest text-[#F4F1EA]">
                LOADING TYPING LAB...
              </div>
            }
          >
            <div className="flex min-h-[320px] flex-col">
              <LazyTypingSim isActive={isActive} />
            </div>
          </Suspense>
        </div>
      )}

      {/* Bottom Mini-Rig Storage Grid: remaining overflow projects + extra repos */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {otherOverflow.map((project) => {
          const primaryHref =
            project.primaryType === 'app'
              ? project.repoUrl
              : project.demoUrl || project.repoUrl;
          return (
            <article
              key={project.id}
              className="flex flex-col justify-between rounded-[11px] border-2 border-[#11111F] bg-white p-4 brutal-shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="rounded-[5px] border-2 border-[#11111F] px-2 py-0.5 font-mono text-[10px] font-bold"
                    style={{
                      backgroundColor: project.color,
                      color: project.textColor,
                    }}
                  >
                    {project.serial}
                  </span>
                  <span className="font-mono text-[10px] text-[#4A4A5E]">
                    {project.version} · {project.year}
                  </span>
                </div>
                <h3 className="mt-2.5 font-display text-lg font-bold text-[#11111F]">
                  {project.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#4A4A5E]">
                  {project.shortPitch}
                </p>
                <div className="mt-3 flex flex-wrap gap-1">
                  {project.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded border border-[#11111F]/20 bg-[#F4F1EA] px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <a
                  href={primaryHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-[6px] border-2 border-[#11111F] bg-[#FFD426] px-2.5 py-1 font-mono text-[10px] font-bold text-[#11111F]"
                >
                  <ExternalLink className="h-3 w-3" />
                  {getPrimaryCtaLabel(project.primaryType)}
                </a>
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-[6px] border-2 border-[#11111F] bg-[#11111F] px-2.5 py-1 font-mono text-[10px] font-bold text-[#F4F1EA]"
                >
                  <Github className="h-3 w-3" />
                  Repo
                </a>
              </div>
            </article>
          );
        })}

        {extraRepos.map((repo) => {
          const primaryHref =
            repo.primaryType === 'app'
              ? repo.repoUrl
              : repo.demoUrl || repo.repoUrl;
          return (
            <article
              key={repo.id}
              className="flex flex-col justify-between rounded-[11px] border-2 border-[#11111F] bg-white p-4 brutal-shadow-sm transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-semibold text-[#4A4A5E]">
                  <span className="rounded border border-[#11111F]/20 bg-[#EAE5DA] px-1.5 py-0.5 text-[#11111F]">
                    {repo.primaryType === 'app' ? 'APP' : 'WEB'} · {repo.year}
                  </span>
                  <a
                    href={repo.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-[#11111F] hover:underline"
                  >
                    <Github className="h-3 w-3" />
                    Repo
                  </a>
                </div>
                <h3 className="mt-2 font-display text-base font-bold text-[#11111F]">
                  {repo.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#4A4A5E]">
                  {repo.summary}
                </p>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1">
                  {repo.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded border border-[#11111F]/20 bg-[#F4F1EA] px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
                <a
                  href={primaryHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[#11111F] underline underline-offset-2"
                >
                  {getPrimaryCtaLabel(repo.primaryType)}
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
