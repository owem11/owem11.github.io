import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Github, Linkedin, Mail } from 'lucide-react';
import { profile } from '../data/profile';

export function Footer() {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopiedEmail(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedEmail(false);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      setCopiedEmail(false);
    }
  };

  return (
    <footer
      id="contact"
      className="pointer-events-none relative z-10 min-h-screen scroll-mt-0 bg-transparent px-6 pt-24 pb-8 text-[#F4F1EA] sm:pt-28 lg:pb-10"
    >
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-start gap-8 lg:min-h-[calc(100vh-8.5rem)] lg:grid-cols-[minmax(360px,46%)_1fr] lg:items-center">
        {/* Left Column: All footer content stacked cleanly against the restored #11111F backdrop */}
        <div className="pointer-events-auto z-10 flex flex-col items-start rounded-[12px] bg-[#11111F]/95 p-4 text-left sm:p-5 lg:rounded-none lg:bg-transparent lg:p-0">
          <p className="mb-3 font-mono text-sm font-semibold leading-[1.05] uppercase tracking-[0.22em] text-[#FFD426] sm:text-base lg:text-[17px]">
            Ready to plug in
          </p>

          <h2 className="font-display text-4xl font-bold leading-[1.03] tracking-tight text-white sm:text-5xl lg:text-[3.5rem] xl:text-6xl">
            Let’s build something sharp.
          </h2>

          <p className="mt-3 text-base text-white/65 sm:text-lg">
            {profile.name} · {profile.role}
          </p>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
            I&apos;m a Software Developer building full-stack web apps, Android apps, desktop utilities, and applied AI systems - taking projects from clean architecture and model pipelines to fast, polished interfaces.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <span className="select-all font-mono text-sm text-white/85 sm:text-base">
              {profile.email}
            </span>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-2 border-white bg-[#FFD426] px-5 py-3 font-mono text-sm font-semibold text-[#11111F] transition-colors hover:bg-[#f2c414] sm:text-base"
            >
              {copiedEmail ? (
                <>
                  <Check className="h-4 w-4" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy Email
                </>
              )}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-[#19192B] px-5 py-3 font-mono text-sm font-medium text-white transition-colors hover:border-white/45 hover:bg-[#23233D] sm:text-base"
            >
              <Mail className="h-4 w-4" />
              Email
            </a>

            <a
              href={profile.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-[#19192B] px-5 py-3 font-mono text-sm font-medium text-white transition-colors hover:border-white/45 hover:bg-[#23233D] sm:text-base"
            >
              <Github className="h-4 w-4" />
              GitHub
            </a>

            <a
              href={profile.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-[#19192B] px-5 py-3 font-mono text-sm font-medium text-white transition-colors hover:border-white/45 hover:bg-[#23233D] sm:text-base"
            >
              <Linkedin className="h-4 w-4" />
              LinkedIn
            </a>
          </div>
        </div>

        {/* Right Column: Completely open on desktop so the live 3D CartridgeDeck shows through */}
        <div className="pointer-events-none hidden lg:block" aria-hidden="true" />
      </div>

      {/* Mobile spacer so the lower-framed 3D deck never overlaps text or links */}
      <div className="pointer-events-none h-[44vh] min-h-[280px] lg:hidden" aria-hidden="true" />
    </footer>
  );
}
