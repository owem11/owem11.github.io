import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Github,
  RotateCw,
  Shuffle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useSimActive } from '../hooks/useSimActive';
import {
  TYPING_DURATIONS,
  useTypingEngine,
  type TypingDuration,
} from '../hooks/useTypingEngine';
import type { SimulatorProps } from './index';
import { ResultsChart } from './typing/ResultsChart';
import { TypingSoundEngine } from './typing/sound';
import {
  CURATED_THEMES,
  generateRandomTheme,
  getThemeById,
  getTypingThemeCssVars,
  type TypingTheme,
} from './typing/themes';

const STORAGE_THEME = 'portfolio_typing_theme';
const STORAGE_MODE = 'portfolio_typing_mode';
const STORAGE_SOUND = 'portfolio_typing_sound';
const STORAGE_CARET = 'portfolio_typing_caret';

function safeGetStorage(key: string): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, val: string) {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(key, val);
  } catch {
    // ignore storage errors
  }
}

export default function TypingSim({ isActive }: SimulatorProps) {
  const simActive = useSimActive(isActive);

  // Persisted preferences
  const [duration, setDuration] = useState<TypingDuration>(() => {
    const saved = Number(safeGetStorage(STORAGE_MODE));
    return TYPING_DURATIONS.includes(saved as TypingDuration)
      ? (saved as TypingDuration)
      : 15;
  });
  const [theme, setTheme] = useState<TypingTheme>(() => {
    const saved = safeGetStorage(STORAGE_THEME);
    return saved ? getThemeById(saved) : CURATED_THEMES[0];
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    () => safeGetStorage(STORAGE_SOUND) === '1',
  );
  const [caretEnabled, setCaretEnabled] = useState<boolean>(() => {
    const saved = safeGetStorage(STORAGE_CARET);
    return saved === null ? true : saved === '1';
  });

  // UI state
  const [isFocused, setIsFocused] = useState(false);
  const [chromeDimmed, setChromeDimmed] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [restartArmed, setRestartArmed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [lineOffsetY, setLineOffsetY] = useState(0);
  const [caretPos, setCaretPos] = useState({ x: 0, y: 0, h: 28, visible: false, instant: true });
  const [measureTick, setMeasureTick] = useState(0);
  const instantNextCaretRef = useRef(true);

  const inputRef = useRef<HTMLInputElement>(null);
  const wordWrapRef = useRef<HTMLDivElement>(null);
  const wordRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const soundRef = useRef<TypingSoundEngine | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const prevInputValRef = useRef('');

  const engine = useTypingEngine(duration, simActive);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Persist settings safely
  useEffect(() => {
    safeSetStorage(STORAGE_MODE, String(duration));
  }, [duration]);
  useEffect(() => {
    if (theme.id !== 'random') safeSetStorage(STORAGE_THEME, theme.id);
  }, [theme]);
  useEffect(() => {
    safeSetStorage(STORAGE_SOUND, soundEnabled ? '1' : '0');
  }, [soundEnabled]);
  useEffect(() => {
    safeSetStorage(STORAGE_CARET, caretEnabled ? '1' : '0');
  }, [caretEnabled]);

  // Suspend audio when inactive & dispose on unmount
  useEffect(() => {
    if (!simActive) {
      soundRef.current?.suspend();
      setChromeDimmed(false);
      setIsFocused(false);
      if (restartTimerRef.current !== null) {
        window.clearTimeout(restartTimerRef.current);
        restartTimerRef.current = null;
      }
      setRestartArmed(false);
    }
  }, [simActive]);

  useEffect(() => {
    return () => {
      if (restartTimerRef.current !== null) {
        window.clearTimeout(restartTimerRef.current);
      }
      soundRef.current?.dispose();
      soundRef.current = null;
    };
  }, []);

  // Close theme menu on outside click / Esc
  useEffect(() => {
    if (!themeMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setThemeMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [themeMenuOpen]);

  // Un-dim chrome on finish / pause / idle
  useEffect(() => {
    if (engine.status !== 'running') {
      setChromeDimmed(false);
    }
  }, [engine.status]);

  const playFeedback = useCallback(
    (kind: 'key' | 'soft' | 'error' | 'ignored') => {
      if (!soundEnabled || kind === 'ignored') return;
      if (!soundRef.current) {
        soundRef.current = new TypingSoundEngine();
      }
      if (kind === 'error') soundRef.current.playError();
      else if (kind === 'soft') soundRef.current.playSoftTap();
      else soundRef.current.playKey();
    },
    [soundEnabled],
  );

  const focusTypingInput = useCallback(() => {
    if (engine.status === 'finished') return;
    inputRef.current?.focus({ preventScroll: true });
    setIsFocused(true);
    if (engine.status === 'paused') {
      engine.resume();
    }
  }, [engine]);

  const handleRestart = useCallback(
    (nextDuration?: TypingDuration) => {
      if (restartTimerRef.current !== null) {
        window.clearTimeout(restartTimerRef.current);
        restartTimerRef.current = null;
      }
      setRestartArmed(false);
      setChromeDimmed(false);
      setLineOffsetY(0);
      instantNextCaretRef.current = true;
      wordRefs.current = [];
      prevInputValRef.current = '';
      if (inputRef.current) inputRef.current.value = '';
      engine.reset(nextDuration);
      window.setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true });
        setIsFocused(true);
      }, 20);
    },
    [engine],
  );

  const armRestart = useCallback(() => {
    setRestartArmed(true);
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
    }
    restartTimerRef.current = window.setTimeout(() => {
      setRestartArmed(false);
      restartTimerRef.current = null;
    }, 1500);
  }, []);

  // Re-measure caret on container resize & font load so Geist Mono metrics stay exact
  useEffect(() => {
    const wrap = wordWrapRef.current;
    const bump = () => {
      instantNextCaretRef.current = true;
      setMeasureTick((v) => v + 1);
    };

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(bump);
    }

    if (!wrap || typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', bump);
      return () => window.removeEventListener('resize', bump);
    }

    const ro = new ResizeObserver(bump);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [engine.status]);

  // Exact DOM-rect caret positioning relative to wordWrapRef (immune to offsetParent, flex gap, and CSS transforms)
  useLayoutEffect(() => {
    if (engine.status === 'finished') return;
    const container = wordWrapRef.current;
    const wordEl = wordRefs.current[engine.wordIndex];
    if (!container || !wordEl) return;

    const cRect = container.getBoundingClientRect();
    const scaleX = container.offsetWidth > 0 ? cRect.width / container.offsetWidth : 1;
    const scaleY = container.offsetHeight > 0 ? cRect.height / container.offsetHeight : 1;

    const typedLen = (engine.typedWords[engine.wordIndex] ?? '').length;
    const charSpans = wordEl.querySelectorAll<HTMLElement>('[data-char]');

    let x = 0;
    let y = 0;
    let rawH = 28;

    if (charSpans.length > 0) {
      if (typedLen < charSpans.length) {
        const target = charSpans[typedLen].getBoundingClientRect();
        x = (target.left - cRect.left) / scaleX;
        y = (target.top - cRect.top) / scaleY;
        rawH = target.height / scaleY;
      } else {
        const last = charSpans[charSpans.length - 1].getBoundingClientRect();
        x = (last.right - cRect.left) / scaleX;
        y = (last.top - cRect.top) / scaleY;
        rawH = last.height / scaleY;
      }
    } else {
      const wRect = wordEl.getBoundingClientRect();
      x = (wRect.left - cRect.left) / scaleX;
      y = (wRect.top - cRect.top) / scaleY;
      rawH = wRect.height / scaleY;
    }

    const caretH = Math.max(20, rawH * 0.88);
    const caretY = y + (rawH - caretH) / 2;

    // Shift 3-line window smoothly using word line-height measured directly
    const lineHeight = wordEl.offsetHeight || 52;
    const nextOffset = y > lineHeight * 1.15 ? -(Math.floor(y / lineHeight) - 1) * lineHeight : 0;
    setLineOffsetY((prev) => {
      if (prev !== nextOffset) {
        instantNextCaretRef.current = true;
      }
      return nextOffset;
    });

    const instant = instantNextCaretRef.current;
    instantNextCaretRef.current = false;

    setCaretPos({ x, y: caretY, h: caretH, visible: true, instant });
  }, [
    engine.wordIndex,
    engine.typedWords,
    engine.words,
    engine.status,
    duration,
    isFocused,
    measureTick,
  ]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      armRestart();
      return;
    }

    if (e.key === 'Enter' && restartArmed) {
      e.preventDefault();
      handleRestart();
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      inputRef.current?.blur();
      setIsFocused(false);
      if (engine.status === 'running') engine.pause();
      return;
    }

    if (e.key === 'Backspace') {
      e.preventDefault();
      const res = engine.processBackspace();
      playFeedback(res.kind);
      setChromeDimmed(true);
      return;
    }

    if (e.key === ' ') {
      e.preventDefault();
      const res = engine.processChar(' ');
      playFeedback(res.kind);
      setChromeDimmed(true);
      return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key.length === 1) {
      e.preventDefault();
      const res = engine.processChar(e.key);
      playFeedback(res.kind);
      setChromeDimmed(true);
    }
  };

  // Mobile IME fallback
  const handleInputFallback = (e: React.FormEvent<HTMLInputElement>) => {
    const val = e.currentTarget.value;
    if (val.length > prevInputValRef.current.length) {
      const added = val.slice(prevInputValRef.current.length);
      for (const ch of added) {
        const res = engine.processChar(ch);
        playFeedback(res.kind);
      }
      setChromeDimmed(true);
    } else if (val.length < prevInputValRef.current.length) {
      const res = engine.processBackspace();
      playFeedback(res.kind);
    }
    e.currentTarget.value = '';
    prevInputValRef.current = '';
  };

  const results = engine.results;
  const chromeOpacityClass =
    chromeDimmed && engine.status === 'running' ? 'opacity-25' : 'opacity-100';

  return (
    <div
      style={{
        ...getTypingThemeCssVars(theme),
        backgroundColor: 'var(--tm-bg)',
        backgroundImage:
          'radial-gradient(ellipse 68% 50% at 50% 0%, var(--tm-bg-glow), transparent 72%)',
        color: 'var(--tm-text)',
        fontFamily: "'Geist', 'Inter', system-ui, sans-serif",
      }}
      onMouseMove={() => {
        if (chromeDimmed) setChromeDimmed(false);
      }}
      className="relative flex min-h-[400px] min-w-0 flex-1 select-none flex-col justify-between overflow-x-clip lg:h-full lg:min-h-0 lg:overflow-hidden"
    >
      {/* Top Chrome Bar */}
      <header
        className={`z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 pt-3 transition-opacity duration-200 sm:px-6 sm:pt-4 ${chromeOpacityClass}`}
      >
        {/* Left: Brand mark */}
        <button
          type="button"
          onClick={() => handleRestart()}
          className="flex cursor-pointer items-center gap-2.5 text-left"
          title="Restart test"
        >
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg border"
            style={{
              backgroundColor: 'var(--tm-surface)',
              borderColor: 'var(--tm-surface-border)',
            }}
            aria-hidden="true"
          >
            <svg viewBox="0 0 18 14" className="h-3.5 w-4" fill="none">
              <rect x="1" y="1" width="16" height="2.2" rx="1.1" fill="var(--tm-text)" />
              <rect x="1" y="5.9" width="12" height="2.2" rx="1.1" fill="var(--tm-subtext)" />
              <rect x="1" y="10.8" width="14.5" height="2.2" rx="1.1" fill="var(--tm-text)" />
            </svg>
          </span>
          <span className="text-sm font-semibold tracking-tight">typing-master</span>
        </button>

        {/* Right: Frosted Glass Mode/Utility Pill */}
        <div
          className="flex max-w-full flex-wrap items-center gap-0.5 rounded-full border px-1.5 py-1 text-xs backdrop-blur-md"
          style={{
            backgroundColor: 'var(--tm-pill-bg)',
            borderColor: 'var(--tm-surface-border)',
            fontFamily: "'Geist Mono', 'JetBrains Mono', monospace",
          }}
        >
          {TYPING_DURATIONS.map((d) => {
            const active = d === duration;
            return (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setDuration(d);
                  handleRestart(d);
                }}
                aria-pressed={active}
                className="cursor-pointer rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors sm:px-2.5"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--tm-pill-active-bg)',
                        borderColor: 'var(--tm-pill-active-border)',
                        color: 'var(--tm-text)',
                      }
                    : {
                        backgroundColor: 'transparent',
                        borderColor: 'transparent',
                        color: 'var(--tm-subtext)',
                      }
                }
              >
                {d}
              </button>
            );
          })}

          <span
            className="mx-1 h-3.5 w-px"
            style={{ backgroundColor: 'var(--tm-surface-border)' }}
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Mute keystroke sound' : 'Enable keystroke sound'}
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border transition-colors"
            style={
              soundEnabled
                ? {
                    backgroundColor: 'var(--tm-pill-active-bg)',
                    borderColor: 'var(--tm-pill-active-border)',
                    color: 'var(--tm-text)',
                  }
                : {
                    borderColor: 'transparent',
                    color: 'var(--tm-subtext)',
                  }
            }
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setCaretEnabled((c) => !c)}
            aria-pressed={caretEnabled}
            aria-label="Toggle caret"
            title="Toggle caret"
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border text-[11px] font-bold transition-colors"
            style={
              caretEnabled
                ? {
                    backgroundColor: 'var(--tm-pill-active-bg)',
                    borderColor: 'var(--tm-pill-active-border)',
                    color: 'var(--tm-text)',
                  }
                : {
                    borderColor: 'transparent',
                    color: 'var(--tm-subtext)',
                  }
            }
          >
            I
          </button>
        </div>
      </header>

      {/* Center Stage */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-8">
        {engine.status !== 'finished' ? (
          <div
            className="relative w-full max-w-[780px] cursor-text"
            onClick={focusTypingInput}
          >
            {/* Visually-hidden input for strict focus isolation + mobile IME */}
            <input
              ref={inputRef}
              type="text"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label="Typing test input"
              onKeyDown={handleKeyDown}
              onInput={handleInputFallback}
              onFocus={() => {
                setIsFocused(true);
                if (engine.status === 'paused') engine.resume();
              }}
              onBlur={() => {
                setIsFocused(false);
                if (engine.status === 'running') engine.pause();
              }}
              className="pointer-events-none absolute h-0 w-0 opacity-0"
            />

            {/* Header line directly above words */}
            <div className="mb-3 flex h-7 items-center justify-between">
              <span
                className="text-lg font-medium tabular-nums sm:text-xl"
                style={{
                  fontFamily: "'Geist Mono', 'JetBrains Mono', monospace",
                  color: 'var(--tm-accent)',
                }}
              >
                {engine.remainingSec}
              </span>

              {engine.status === 'running' && (
                <div
                  className="inline-flex items-baseline gap-1.5 rounded-full border px-3 py-1 backdrop-blur-md"
                  style={{
                    backgroundColor: 'var(--tm-pill-bg)',
                    borderColor: 'var(--tm-surface-border)',
                    fontFamily: "'Geist Mono', 'JetBrains Mono', monospace",
                  }}
                >
                  <span className="text-xs font-semibold tabular-nums">
                    {engine.liveNetWpm}
                  </span>
                  <span
                    className="text-[9.5px] uppercase tracking-wider"
                    style={{ color: 'var(--tm-subtext)' }}
                  >
                    WPM
                  </span>
                </div>
              )}
            </div>

            {/* 3-line Clipped Word Viewport */}
            <div
              className={`relative overflow-hidden transition-all duration-150 ${
                !isFocused ? 'blur-[2.5px] opacity-65' : ''
              }`}
              style={{ height: 'calc(3 * 2.05 * 1.5rem)' }}
            >
              <div
                ref={wordWrapRef}
                style={{
                  transform: `translate3d(0, ${lineOffsetY}px, 0)`,
                  transition: reducedMotion ? 'none' : 'transform 160ms ease-out',
                  fontFamily: "'Geist Mono', 'JetBrains Mono', monospace",
                }}
                className="relative flex flex-wrap content-start gap-x-4 text-xl leading-[2.05] sm:text-2xl lg:text-[26px]"
              >
                {/* Smooth GPU-accelerated gliding caret positioned directly in wordWrapRef coordinate space */}
                {caretEnabled && caretPos.visible && isFocused && (
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-0 top-0 z-10 w-[2px] rounded-full ${
                      engine.status === 'idle' ? 'animate-pulse' : ''
                    }`}
                    style={{
                      height: `${caretPos.h}px`,
                      backgroundColor: 'var(--tm-caret)',
                      willChange: 'transform',
                      transform: `translate3d(${caretPos.x.toFixed(2)}px, ${caretPos.y.toFixed(2)}px, 0)`,
                      transition:
                        reducedMotion || caretPos.instant ? 'none' : 'transform 70ms ease-out',
                    }}
                  />
                )}

                {engine.words.slice(0, Math.max(45, engine.wordIndex + 28)).map((word, wIdx) => {
                  const typed = engine.typedWords[wIdx] ?? '';
                  const isActiveWord = wIdx === engine.wordIndex;
                  const extras =
                    typed.length > word.length ? typed.slice(word.length).split('') : [];

                  return (
                    <span
                      key={`${wIdx}-${word}`}
                      ref={(el) => {
                        wordRefs.current[wIdx] = el;
                      }}
                      className="inline-flex whitespace-pre"
                    >
                      {word.split('').map((ch, cIdx) => {
                        let color = 'var(--tm-untyped)';
                        let errClass = '';
                        if (cIdx < typed.length) {
                          if (typed[cIdx] === ch) {
                            color = 'var(--tm-text)';
                          } else {
                            color = 'var(--tm-error)';
                            errClass = 'underline decoration-2 underline-offset-4';
                          }
                        } else if (wIdx < engine.wordIndex) {
                          color = 'var(--tm-error-extra)';
                          errClass = 'underline decoration-1 underline-offset-4 opacity-70';
                        }

                        return (
                          <span
                            key={cIdx}
                            data-char={isActiveWord ? cIdx : undefined}
                            className={errClass}
                            style={{ color }}
                          >
                            {ch}
                          </span>
                        );
                      })}
                      {extras.map((ex, eIdx) => (
                        <span
                          key={`ex-${eIdx}`}
                          data-char={isActiveWord ? word.length + eIdx : undefined}
                          className="underline decoration-2 underline-offset-4 opacity-80"
                          style={{ color: 'var(--tm-error-extra)' }}
                        >
                          {ex}
                        </span>
                      ))}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Scoped unfocused blur/resume overlay */}
            {!isFocused && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 top-10 flex items-center justify-center">
                <div
                  className="rounded-full border px-4 py-2 font-mono text-xs font-medium shadow-sm backdrop-blur-md"
                  style={{
                    backgroundColor: 'var(--tm-surface)',
                    borderColor: 'var(--tm-surface-border)',
                    color: 'var(--tm-text)',
                  }}
                >
                  {engine.status === 'paused' ? 'Click to resume' : 'Click to focus & type'}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ==================== RESULTS VIEW ==================== */
          results && (
            <div
              className="flex max-h-full w-full max-w-[820px] flex-col gap-3 overflow-y-auto py-2"
              data-lenis-prevent
            >
              {/* Top Row: Hero WPM/ACC + Dual-Axis Chart */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-[175px_1fr] lg:grid-cols-[195px_1fr]">
                {/* Left Hero Card */}
                <div
                  className="flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:p-5"
                  style={{
                    backgroundColor: 'var(--tm-surface)',
                    borderColor: 'var(--tm-surface-border)',
                  }}
                >
                  <div className="flex flex-col gap-2.5">
                    <div>
                      <p
                        className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
                        style={{ color: 'var(--tm-subtext)' }}
                      >
                        WPM
                      </p>
                      <p
                        className="text-4xl font-bold leading-none tabular-nums sm:text-5xl"
                        style={{ fontFamily: "'Geist Mono', 'JetBrains Mono', monospace" }}
                      >
                        {results.netWpm}
                      </p>
                    </div>
                    <div>
                      <p
                        className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
                        style={{ color: 'var(--tm-subtext)' }}
                      >
                        ACC
                      </p>
                      <p
                        className="text-3xl font-bold leading-none tabular-nums sm:text-4xl"
                        style={{ fontFamily: "'Geist Mono', 'JetBrains Mono', monospace" }}
                      >
                        {results.accuracy}
                        <span
                          className="ml-0.5 text-lg font-medium"
                          style={{ color: 'var(--tm-subtext)' }}
                        >
                          %
                        </span>
                      </p>
                    </div>
                  </div>

                  <span
                    className="inline-flex w-fit rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium"
                    style={{
                      backgroundColor: 'var(--tm-pill-bg)',
                      borderColor: 'var(--tm-surface-border)',
                      color: 'var(--tm-subtext)',
                    }}
                  >
                    {results.duration}s · {theme.name}
                  </span>
                </div>

                {/* Right Chart Card */}
                <div
                  className="flex flex-col rounded-2xl border p-3.5 sm:p-4"
                  style={{
                    backgroundColor: 'var(--tm-surface)',
                    borderColor: 'var(--tm-surface-border)',
                  }}
                >
                  <ResultsChart timeline={results.timeline} theme={theme} />
                </div>
              </div>

              {/* Middle 5-Stat Row */}
              <div
                className="grid grid-cols-2 gap-3 rounded-2xl border px-4 py-3 sm:grid-cols-5 sm:px-6"
                style={{
                  backgroundColor: 'var(--tm-surface)',
                  borderColor: 'var(--tm-surface-border)',
                  fontFamily: "'Geist Mono', 'JetBrains Mono', monospace",
                }}
              >
                <div>
                  <p className="text-[9.5px] uppercase tracking-wider" style={{ color: 'var(--tm-subtext)' }}>
                    RAW
                  </p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums">{results.rawWpm}</p>
                </div>

                <div>
                  <p className="text-[9.5px] uppercase tracking-wider" style={{ color: 'var(--tm-subtext)' }}>
                    CONSISTENCY
                  </p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums">
                    {results.consistency}%
                  </p>
                </div>

                <div title="correct / incorrect / extra / missed">
                  <p className="text-[9.5px] uppercase tracking-wider" style={{ color: 'var(--tm-subtext)' }}>
                    CHARACTERS
                  </p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums">
                    {results.characters.correct}
                    <span className="opacity-45">/</span>
                    <span style={{ color: 'var(--tm-error)' }}>{results.characters.incorrect}</span>
                    <span className="opacity-45">/</span>
                    <span style={{ color: 'var(--tm-subtext)' }}>{results.characters.extra}</span>
                    <span className="opacity-45">/</span>
                    <span style={{ color: 'var(--tm-subtext)' }}>{results.characters.missed}</span>
                  </p>
                </div>

                <div title="correct / incorrect">
                  <p className="text-[9.5px] uppercase tracking-wider" style={{ color: 'var(--tm-subtext)' }}>
                    WORDS
                  </p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums">
                    {results.words.correct}
                    <span className="opacity-45">/</span>
                    <span style={{ color: 'var(--tm-error)' }}>{results.words.incorrect}</span>
                  </p>
                </div>

                <div>
                  <p className="text-[9.5px] uppercase tracking-wider" style={{ color: 'var(--tm-subtext)' }}>
                    TIME
                  </p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums">{results.duration}s</p>
                </div>
              </div>

              {/* Bottom Restart Action */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleRestart()}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold transition-transform hover:scale-[1.02] active:scale-[0.98]"
                  style={{
                    backgroundColor: 'var(--tm-btn-bg)',
                    color: 'var(--tm-btn-text)',
                  }}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  Restart Test
                </button>
                <span className="flex items-center gap-1 font-mono text-[10px]" style={{ color: 'var(--tm-subtext)' }}>
                  <kbd
                    className="rounded border px-1.5 py-0.5 text-[9.5px]"
                    style={{ backgroundColor: 'var(--tm-kbd-bg)', borderColor: 'var(--tm-kbd-border)' }}
                  >
                    Tab
                  </kbd>
                  +
                  <kbd
                    className="rounded border px-1.5 py-0.5 text-[9.5px]"
                    style={{ backgroundColor: 'var(--tm-kbd-bg)', borderColor: 'var(--tm-kbd-border)' }}
                  >
                    Enter
                  </kbd>
                  to restart
                </span>
              </div>
            </div>
          )
        )}
      </div>

      {/* Bottom Footer Bar */}
      <footer
        className={`z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 px-4 pb-3.5 text-[11px] transition-opacity duration-200 sm:px-6 sm:pb-4 ${chromeOpacityClass}`}
        style={{
          color: 'var(--tm-subtext)',
          fontFamily: "'Geist Mono', 'JetBrains Mono', monospace",
        }}
      >
        {/* Left: GitHub link */}
        <a
          href="https://github.com/owem11/typing-master"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 transition-opacity hover:opacity-100"
        >
          <Github className="h-3.5 w-3.5" />
          github
        </a>

        {/* Center: Tab + Enter restart hint */}
        <div className="hidden items-center gap-1 sm:flex">
          <kbd
            className="rounded border px-1.5 py-0.5 text-[9.5px]"
            style={{
              backgroundColor: 'var(--tm-kbd-bg)',
              borderColor: restartArmed ? 'var(--tm-accent)' : 'var(--tm-kbd-border)',
              color: restartArmed ? 'var(--tm-accent)' : 'var(--tm-text)',
            }}
          >
            Tab
          </kbd>
          <span>+</span>
          <kbd
            className="rounded border px-1.5 py-0.5 text-[9.5px]"
            style={{
              backgroundColor: 'var(--tm-kbd-bg)',
              borderColor: restartArmed ? 'var(--tm-accent)' : 'var(--tm-kbd-border)',
              color: restartArmed ? 'var(--tm-accent)' : 'var(--tm-text)',
            }}
          >
            Enter
          </kbd>
          <span className="ml-1">to restart</span>
        </div>

        {/* Right: Theme dropdown pill + random button */}
        <div className="flex items-center gap-1.5">
          <div ref={themeMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setThemeMenuOpen((o) => !o)}
              aria-expanded={themeMenuOpen}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-medium backdrop-blur-md transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--tm-pill-bg)',
                borderColor: 'var(--tm-surface-border)',
                color: 'var(--tm-text)',
              }}
            >
              <span
                className="h-2 w-2 rounded-full border border-white/25"
                style={{ backgroundColor: theme.accent }}
              />
              {theme.name}
              <ChevronDown className={`h-3 w-3 transition-transform ${themeMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {themeMenuOpen && (
              <div
                role="menu"
                className="absolute bottom-full right-0 z-30 mb-1.5 w-40 overflow-hidden rounded-xl border p-1 shadow-xl backdrop-blur-md"
                style={{
                  backgroundColor: 'var(--tm-surface)',
                  borderColor: 'var(--tm-surface-border)',
                }}
              >
                {CURATED_THEMES.map((t) => {
                  const active = t.id === theme.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setTheme(t);
                        setThemeMenuOpen(false);
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-medium transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--tm-pill-active-bg)' : 'transparent',
                        color: active ? 'var(--tm-text)' : 'var(--tm-subtext)',
                      }}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/20"
                        style={{ backgroundColor: t.bg === '#0B0C0F' ? '#232732' : t.accent }}
                      />
                      {t.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setTheme(generateRandomTheme())}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-medium backdrop-blur-md transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--tm-pill-bg)',
              borderColor: 'var(--tm-surface-border)',
              color: 'var(--tm-text)',
            }}
          >
            <Shuffle className="h-3 w-3" />
            random
          </button>
        </div>
      </footer>
    </div>
  );
}
