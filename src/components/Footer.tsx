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
      className="pointer-events-auto relative z-10 flex min-h-[46vh] scroll-mt-0 items-center bg-[#11111F] px-5 py-20 text-[#F4F1EA] sm:px-8 sm:py-24 lg:min-h-[54vh] lg:px-12 lg:py-32"
    >
      <div className="mx-auto flex w-full max-w-[1560px] flex-col gap-10 lg:flex-row lg:items-center lg:justify-between lg:gap-16">
        {/* Left Column: restored text stack */}
        <div className="max-w-3xl">
          <p className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#FFD426] sm:text-sm">
            READY TO PLUG IN
          </p>
          <h2 className="font-display text-4xl font-bold leading-[1.03] tracking-tight text-white sm:text-5xl lg:text-6xl xl:text-7xl">
            Let’s build something sharp.
          </h2>
          <p className="mt-3 text-base text-white/65 sm:text-lg lg:text-xl">
            {profile.name} · {profile.role} · {profile.location}
          </p>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base lg:text-[17px]">
            {profile.aboutText}
          </p>
        </div>

        {/* Right Column: visible email + flat Copy Email + Email / GitHub / LinkedIn */}
        <div className="flex shrink-0 flex-col gap-3.5 lg:items-end">
          <div className="flex flex-wrap items-center gap-3 lg:justify-end">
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

          <div className="flex flex-wrap items-center gap-3 lg:justify-end">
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
      </div>
    </footer>
  );
}
