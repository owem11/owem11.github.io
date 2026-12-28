import { useMemo, useState, type ReactNode } from 'react';
import { ExternalLink, Globe, Layers, Lock } from 'lucide-react';

interface WebsitePreviewFrameProps {
  title: string;
  displayUrl: string;
  embedUrl?: string;
  children: ReactNode;
}

function isValidEmbedUrl(url?: string): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed === '#') return false;
  const lower = trimmed.toLowerCase();
  if (lower.includes('todo') || lower.includes('example.com')) return false;
  return lower.startsWith('http://') || lower.startsWith('https://');
}

export function WebsitePreviewFrame({
  title,
  displayUrl,
  embedUrl,
  children,
}: WebsitePreviewFrameProps) {
  const canEmbed = useMemo(() => isValidEmbedUrl(embedUrl), [embedUrl]);
  const [mode, setMode] = useState<'mock' | 'live'>('mock');

  const activeMode = canEmbed ? mode : 'mock';

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden rounded-[10px] border-2 border-[#11111F] bg-white text-[#11111F]">
      {/* Top Browser Chrome Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#11111F] bg-[#EAE5DA] px-3 py-2">
        {/* Left: Window Dots + URL Pill */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <div className="hidden shrink-0 items-center gap-1.5 sm:flex" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full border border-[#11111F] bg-[#FF3358]" />
            <span className="h-2.5 w-2.5 rounded-full border border-[#11111F] bg-[#FFD426]" />
            <span className="h-2.5 w-2.5 rounded-full border border-[#11111F] bg-[#00B86B]" />
          </div>

          <div className="flex min-w-0 max-w-[300px] flex-1 items-center gap-1.5 rounded-[6px] border-2 border-[#11111F] bg-white px-2.5 py-1 font-mono text-[11px] text-[#11111F]">
            <Lock className="h-3 w-3 shrink-0 text-[#00B86B]" />
            <span className="truncate">{displayUrl}</span>
          </div>
        </div>

        {/* Right: Interactive Mock | Live Embed Segmented Toggle + External Link */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="inline-flex rounded-[7px] border-2 border-[#11111F] bg-white p-0.5 font-mono text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setMode('mock')}
              aria-pressed={activeMode === 'mock'}
              className={`inline-flex items-center gap-1 rounded-[4px] px-2 py-1 transition-colors cursor-pointer ${
                activeMode === 'mock'
                  ? 'bg-[#11111F] text-[#F4F1EA]'
                  : 'text-[#4A4A5E] hover:text-[#11111F]'
              }`}
            >
              <Layers className="h-3 w-3" />
              Interactive Mock
            </button>

            <button
              type="button"
              disabled={!canEmbed}
              onClick={() => canEmbed && setMode('live')}
              aria-pressed={activeMode === 'live'}
              title={canEmbed ? 'Switch to live sandboxed embed' : 'Live URL not linked yet'}
              className={`inline-flex items-center gap-1 rounded-[4px] px-2 py-1 transition-colors ${
                !canEmbed
                  ? 'cursor-not-allowed text-[#4A4A5E]/45'
                  : activeMode === 'live'
                    ? 'cursor-pointer bg-[#FF6B2B] text-[#11111F]'
                    : 'cursor-pointer text-[#4A4A5E] hover:text-[#11111F]'
              }`}
            >
              <Globe className="h-3 w-3" />
              Live Embed
            </button>
          </div>

          {canEmbed && (
            <a
              href={embedUrl}
              target="_blank"
              rel="noreferrer"
              title="Open in new tab"
              aria-label={`Open ${title} in new tab`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border-2 border-[#11111F] bg-white text-[#11111F] transition-colors hover:bg-[#FFD426]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Viewport Body */}
      {activeMode === 'mock' ? (
        <div className="relative flex flex-1 flex-col overflow-hidden">
          {children}
        </div>
      ) : (
        <div className="relative flex min-h-[380px] flex-1 flex-col bg-[#F4F1EA]">
          <iframe
            src={embedUrl}
            title={`${title} — Live Embed`}
            loading="lazy"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            className="h-full min-h-[340px] w-full flex-1 border-0 bg-white"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#11111F] bg-[#EAE5DA] px-3 py-1.5 font-mono text-[10px] text-[#4A4A5E]">
            <span>Some hosts block iframe embedding via X-Frame-Options / CSP.</span>
            <a
              href={embedUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-bold text-[#11111F] underline underline-offset-2"
            >
              Open in new tab
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
