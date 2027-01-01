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
      className="pointer-events-none relative z-10 flex min-h-[100dvh] scroll-mt-14 flex-col bg-transparent px-5 pt-[72px] pb-2 text-[#F4F1EA] sm:px-8 lg:min-h-screen lg:scroll-mt-0 lg:px-6 lg:pt-28 lg:pb-10"
    >
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-start gap-6 lg:min-h-[calc(100vh-8.5rem)] lg:grid-cols-[minmax(360px,46%)_1fr] lg:items-center lg:gap-8">
        {/* Left Column on desktop / Upper portion on mobile */}
        <div className="pointer-events-auto z-10 flex flex-col items-start text-left">
          <p className="mb-2 font-mono text-xs font-semibold leading-[1.05] uppercase tracking-[0.22em] text-[#FFD426] sm:mb-3 sm:text-base lg:text-[17px]">
            Ready to plug in
          </p>

          <h2 className="break-words font-display text-[1.85rem] font-bold leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-[3.5rem] xl:text-6xl">
            Let’s build something sharp.
          </h2>

          <p className="mt-2 text-sm text-white/65 sm:mt-3 sm:text-lg">
            {profile.name} · {profile.role}
          </p>

          <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-white/75 sm:mt-5 sm:text-lg">
            I&apos;m a Software Developer building full-stack web apps, Android apps, desktop utilities, and applied AI systems - taking projects from clean architecture and model pipelines to fast, polished interfaces.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-7 sm:gap-3">
            <span className="break-all select-all font-mono text-xs text-white/85 sm:text-base">
              {profile.email}
            </span>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border-2 border-white bg-[#FFD426] px-3.5 py-2 font-mono text-xs font-semibold text-[#11111F] transition-colors hover:bg-[#f2c414] sm:min-h-11 sm:gap-2 sm:px-5 sm:py-2.5 sm:text-base"
            >
              {copiedEmail ? (
                <>
                  <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  Copy Email
                </>
              )}
            </button>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2 sm:mt-4 sm:gap-3">
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/25 bg-[#19192B] px-3.5 py-2 font-mono text-xs font-medium text-white transition-colors hover:border-white/45 hover:bg-[#23233D] sm:min-h-11 sm:gap-2 sm:px-5 sm:py-2.5 sm:text-base"
            >
              <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Email
            </a>

            <a
              href={profile.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/25 bg-[#19192B] px-3.5 py-2 font-mono text-xs font-medium text-white transition-colors hover:border-white/45 hover:bg-[#23233D] sm:min-h-11 sm:gap-2 sm:px-5 sm:py-2.5 sm:text-base"
            >
              <Github className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              GitHub
            </a>

            <a
              href={profile.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/25 bg-[#19192B] px-3.5 py-2 font-mono text-xs font-medium text-white transition-colors hover:border-white/45 hover:bg-[#23233D] sm:min-h-11 sm:gap-2 sm:px-5 sm:py-2.5 sm:text-base"
            >
              <Linkedin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              LinkedIn
            </a>
          </div>
        </div>

        {/* Right Column: Completely open on desktop so the live 3D CartridgeDeck shows through */}
        <div className="pointer-events-none hidden lg:block" aria-hidden="true" />
      </div>

      {/* Unobstructed lower spacer on mobile so the live 3D CartridgeDeck sits cleanly below text */}
      <div className="pointer-events-none min-h-[34dvh] flex-1 lg:hidden" aria-hidden="true" />
    </footer>
  );
}
