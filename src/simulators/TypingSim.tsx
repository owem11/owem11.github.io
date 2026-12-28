import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Award, Clock, Keyboard, RotateCcw, Target, Zap } from 'lucide-react';
import { useSimActive } from '../hooks/useSimActive';
import type { SimulatorProps } from './index';

type Duration = 15 | 30;

const WORD_BANK = [
  'react', 'typescript', 'shader', 'vertex', 'tensor', 'kernel', 'router', 'socket',
  'async', 'promise', 'deploy', 'bundle', 'canvas', 'matrix', 'vector', 'lambda',
  'docker', 'commit', 'branch', 'python', 'pytorch', 'nextjs', 'tailwind', 'graphql',
  'binary', 'buffer', 'stream', 'worker', 'thread', 'render', 'sprite', 'camera',
  'signal', 'filter', 'audio', 'module', 'static', 'schema', 'query', 'cache',
  'index', 'cursor', 'layout', 'motion', 'scroll', 'trigger', 'state', 'context',
  'effect', 'memory', 'stack', 'queue', 'graph', 'parser', 'token', 'syntax',
  'compile', 'runtime', 'client', 'server', 'edge', 'cloud', 'model', 'layer',
  'epoch', 'weight', 'latent', 'fusion', 'frame', 'pixel', 'depth', 'neural',
];

function shuffleWords(): string[] {
  const arr = [...WORD_BANK];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function TypingSim({ isActive }: SimulatorProps) {
  const simActive = useSimActive(isActive);
  const [duration, setDuration] = useState<Duration>(30);
  const [words, setWords] = useState<string[]>(() => shuffleWords());
  const [wordIndex, setWordIndex] = useState(0);
  const [typedWords, setTypedWords] = useState<string[]>([]);
  const [currentInput, setCurrentInput] = useState('');
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);
  const wordsBoxRef = useRef<HTMLDivElement>(null);
  const activeWordRef = useRef<HTMLSpanElement>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const resetTest = useCallback(
    (nextDuration: Duration = duration, refocus = false) => {
      clearTimer();
      setDuration(nextDuration);
      setWords(shuffleWords());
      setWordIndex(0);
      setTypedWords([]);
      setCurrentInput('');
      setTimeLeft(nextDuration);
      setStarted(false);
      setFinished(false);
      if (refocus && inputRef.current) {
        inputRef.current.focus();
        setIsFocused(true);
      }
    },
    [clearTimer, duration],
  );

  // Countdown interval strictly paused when !simActive or finished
  useEffect(() => {
    if (!started || finished || !simActive) {
      clearTimer();
      return;
    }

    timerRef.current = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearTimer();
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearTimer();
  }, [started, finished, simActive, clearTimer]);

  // Blur cleanly when section loses active state
  useEffect(() => {
    if (!simActive && isFocused) {
      inputRef.current?.blur();
      setIsFocused(false);
    }
  }, [simActive, isFocused]);

  // Keep active word scrolled inside the typing viewport only (never scroll outer page)
  useEffect(() => {
    const box = wordsBoxRef.current;
    const active = activeWordRef.current;
    if (!box || !active) return;
    const topDelta = active.offsetTop - box.scrollTop;
    if (topDelta > 76) {
      box.scrollTop = active.offsetTop - 42;
    } else if (topDelta < 0) {
      box.scrollTop = Math.max(0, active.offsetTop - 10);
    }
  }, [wordIndex]);

  // Live & final telemetry
  const stats = useMemo(() => {
    let correctChars = 0;
    let errorChars = 0;

    typedWords.forEach((typed, idx) => {
      const target = words[idx] ?? '';
      const len = Math.max(typed.length, target.length);
      for (let i = 0; i < len; i += 1) {
        if (typed[i] === target[i]) correctChars += 1;
        else errorChars += 1;
      }
      // Count space separator if word was matched cleanly
      if (typed === target) correctChars += 1;
    });

    const currentTarget = words[wordIndex] ?? '';
    for (let i = 0; i < currentInput.length; i += 1) {
      if (currentInput[i] === currentTarget[i]) correctChars += 1;
      else errorChars += 1;
    }

    const totalChars = correctChars + errorChars;
    const accuracy = totalChars === 0 ? 100 : Math.round((correctChars / totalChars) * 100);
    const elapsedSec = Math.max(1, duration - timeLeft);
    const wpm = started ? Math.round((correctChars / 5) / (elapsedSec / 60)) : 0;

    return {
      correctChars,
      errorChars,
      totalChars,
      accuracy,
      wpm,
    };
  }, [typedWords, words, wordIndex, currentInput, duration, timeLeft, started]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      inputRef.current?.blur();
      setIsFocused(false);
      return;
    }

    if (finished) return;

    if (e.key === ' ') {
      e.preventDefault();
      if (!currentInput.trim()) return;
      if (!started) setStarted(true);
      setTypedWords((prev) => [...prev, currentInput]);
      setCurrentInput('');
      setWordIndex((prev) => {
        const next = prev + 1;
        if (next >= words.length - 10) {
          setWords((curr) => [...curr, ...shuffleWords()]);
        }
        return next;
      });
      return;
    }

    if (e.key === 'Backspace' && currentInput.length === 0) {
      // Prevent browser back navigation and avoid corrupting submitted words
      e.preventDefault();
    }
  };

  const handleInputChange = (value: string) => {
    if (finished || !simActive) return;
    if (!started && value.length > 0) {
      setStarted(true);
    }
    // Space advances via onKeyDown; strip stray spaces if pasted
    setCurrentInput(value.replace(/\s+/g, ''));
  };

  const focusInput = () => {
    if (!simActive || finished) return;
    inputRef.current?.focus();
    setIsFocused(true);
  };

  return (
    <div className="flex h-full flex-1 flex-col justify-between bg-[#141422] p-4 text-[#F4F1EA] sm:p-6">
      {/* Top Telemetry & Duration Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border-2 border-[#11111F] bg-[#1D1D30] px-4 py-3">
        <div className="flex items-center gap-1.5 rounded-[8px] border border-white/15 bg-[#11111F] p-1 font-mono text-[11px] font-bold">
          {([15, 30] as Duration[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => resetTest(d, false)}
              className={`rounded-[5px] px-2.5 py-1 transition-colors cursor-pointer ${
                duration === d
                  ? 'bg-[#E5A00D] text-[#11111F]'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              {d}s
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
          <span className="inline-flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-[#E5A00D]" />
            <strong className="text-sm text-white">{stats.wpm}</strong>
            <span className="text-white/55">WPM</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 text-[#00E676]" />
            <strong className="text-sm text-white">{stats.accuracy}%</strong>
            <span className="text-white/55">ACC</span>
          </span>
          <span className="hidden items-center gap-1.5 sm:inline-flex">
            <Keyboard className="h-3.5 w-3.5 text-[#38BDF8]" />
            <strong className="text-sm text-white">{stats.totalChars}</strong>
            <span className="text-white/55">CH</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E5A00D]/50 bg-[#E5A00D]/15 px-2.5 py-1 font-bold text-[#FFD426]">
            <Clock className="h-3.5 w-3.5" />
            {timeLeft}s
          </span>
        </div>

        <button
          type="button"
          onClick={() => resetTest(duration, true)}
          className="inline-flex items-center gap-1.5 rounded-[7px] border-2 border-[#11111F] bg-[#F4F1EA] px-3 py-1.5 font-mono text-[11px] font-bold text-[#11111F] hover:bg-[#FFD426] cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Restart
        </button>
      </div>

      {/* Center Typing Arena / Result Summary */}
      {finished ? (
        <div className="my-5 flex flex-1 flex-col items-center justify-center rounded-[12px] border-2 border-[#E5A00D] bg-[#1D1D30] p-6 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#11111F] bg-[#E5A00D] px-3.5 py-1 font-mono text-[11px] font-bold uppercase text-[#11111F]">
            <Award className="h-3.5 w-3.5" />
            Run Complete · {duration}s
          </div>

          <div className="mt-5 grid w-full max-w-md grid-cols-3 gap-3">
            <div className="rounded-[10px] border border-white/15 bg-[#11111F] p-3.5">
              <div className="font-mono text-[10px] uppercase text-white/55">WPM</div>
              <div className="mt-1 font-display text-3xl font-bold text-[#FFD426]">
                {stats.wpm}
              </div>
            </div>
            <div className="rounded-[10px] border border-white/15 bg-[#11111F] p-3.5">
              <div className="font-mono text-[10px] uppercase text-white/55">Accuracy</div>
              <div className="mt-1 font-display text-3xl font-bold text-[#00E676]">
                {stats.accuracy}%
              </div>
            </div>
            <div className="rounded-[10px] border border-white/15 bg-[#11111F] p-3.5">
              <div className="font-mono text-[10px] uppercase text-white/55">Ok / Err</div>
              <div className="mt-1 font-display text-2xl font-bold text-white">
                {stats.correctChars}
                <span className="text-white/35">/</span>
                <span className="text-[#FF3358]">{stats.errorChars}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => resetTest(duration, true)}
            className="mt-6 inline-flex items-center gap-2 rounded-[9px] border-2 border-[#11111F] bg-[#FFD426] px-5 py-2.5 font-display text-sm font-bold uppercase tracking-wider text-[#11111F] brutal-shadow-sm transition-transform hover:-translate-y-0.5 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Try again
          </button>
        </div>
      ) : (
        <div
          onClick={focusInput}
          className={`relative my-5 flex flex-1 cursor-text flex-col justify-center overflow-hidden rounded-[12px] border-2 bg-[#10101B] p-5 transition-colors sm:p-7 ${
            isFocused ? 'border-[#E5A00D]' : 'border-white/15'
          }`}
        >
          {/* Hidden strictly-isolated typing input */}
          <input
            ref={inputRef}
            type="text"
            value={currentInput}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label="Typing test input"
            className="sr-only"
          />

          {/* Scroll-isolated word display */}
          <div
            ref={wordsBoxRef}
            className="relative max-h-[168px] overflow-hidden font-mono text-xl leading-[2.1] tracking-wide select-none sm:text-2xl"
          >
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {words.slice(0, wordIndex + 40).map((word, wIdx) => {
                const isPast = wIdx < wordIndex;
                const isCurrent = wIdx === wordIndex;
                const typed = isPast ? (typedWords[wIdx] ?? '') : isCurrent ? currentInput : '';
                const extraChars =
                  typed.length > word.length ? typed.slice(word.length) : '';

                return (
                  <span
                    key={`${wIdx}-${word}`}
                    ref={isCurrent ? activeWordRef : undefined}
                    className={`relative inline-flex ${
                      isPast && typed !== word
                        ? 'underline decoration-[#FF3358] decoration-2 underline-offset-4'
                        : ''
                    }`}
                  >
                    {word.split('').map((char, cIdx) => {
                      let colorClass = 'text-white/35';
                      if (cIdx < typed.length) {
                        colorClass =
                          typed[cIdx] === char
                            ? 'text-[#F4F1EA]'
                            : 'bg-[#FF3358]/25 text-[#FF6B84] rounded-[2px]';
                      }
                      const showCaret = isCurrent && isFocused && cIdx === typed.length;
                      return (
                        <span key={cIdx} className={`relative ${colorClass}`}>
                          {showCaret && (
                            <span
                              className="absolute top-1.5 bottom-1.5 -left-[1px] w-[2px] bg-[#FFD426] animate-pulse"
                              aria-hidden="true"
                            />
                          )}
                          {char}
                        </span>
                      );
                    })}

                    {extraChars.split('').map((extra, eIdx) => (
                      <span
                        key={`extra-${eIdx}`}
                        className="rounded-[2px] bg-[#FF3358]/35 text-[#FF8A9E]"
                      >
                        {extra}
                      </span>
                    ))}

                    {isCurrent && isFocused && typed.length >= word.length && (
                      <span
                        className="inline-block h-[1.2em] w-[2px] translate-y-[0.25em] bg-[#FFD426] animate-pulse"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Unfocused click-to-type overlay */}
          {!isFocused && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#10101B]/68 backdrop-blur-[2px]">
              <div className="inline-flex items-center gap-2 rounded-[10px] border-2 border-[#11111F] bg-[#E5A00D] px-5 py-2.5 font-display text-sm font-bold uppercase tracking-wider text-[#11111F] brutal-shadow-sm">
                <Keyboard className="h-4 w-4" />
                Click here &amp; start typing
              </div>
              <span className="mt-2.5 font-mono text-[10px] text-white/75">
                Space submits word · Esc releases keyboard
              </span>
            </div>
          )}
        </div>
      )}

      {/* Footer Micro-Tip */}
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-white/50">
        <span>
          {isFocused ? 'KEYBOARD CAPTURED · ESC TO RELEASE' : 'PAGE SCROLL UNLOCKED'}
        </span>
        <span>typing-master · Local word bank · Zero backend</span>
      </div>
    </div>
  );
}
