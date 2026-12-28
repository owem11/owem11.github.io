import { useCallback, useEffect, useRef, useState } from 'react';
import { shuffleWords } from '../simulators/typing/words';

export const TYPING_DURATIONS = [15, 30, 60, 120] as const;
export type TypingDuration = (typeof TYPING_DURATIONS)[number];

export type TypingStatus = 'idle' | 'running' | 'paused' | 'finished';

export interface TimelinePoint {
  second: number;
  netWpm: number;
  rawWpm: number;
  errors: number;
}

export interface TypingResults {
  netWpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  characters: {
    correct: number;
    incorrect: number;
    extra: number;
    missed: number;
  };
  words: {
    correct: number;
    incorrect: number;
  };
  duration: TypingDuration;
  timeline: TimelinePoint[];
}

const MAX_EXTRA_CHARS = 8;

function computeConsistency(rawSamples: number[]): number {
  const valid = rawSamples.filter((v) => v >= 0);
  if (valid.length < 2) return valid.length === 1 && valid[0] > 0 ? 100 : 0;
  const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
  if (mean <= 0) return 0;
  const variance = valid.reduce((s, v) => s + (v - mean) ** 2, 0) / valid.length;
  const sd = Math.sqrt(variance);
  const cov = sd / mean;
  return Math.max(0, Math.min(100, Math.round(100 * (1 - Math.min(1, cov)))));
}

function computeStats(
  words: string[],
  typedWords: string[],
  wordIndex: number,
  elapsedSec: number,
  totalKeystrokes: number,
  correctKeystrokes: number,
) {
  let correctChars = 0;
  let incorrectChars = 0;
  let extraChars = 0;
  let missedChars = 0;
  let correctWords = 0;
  let incorrectWords = 0;
  let netNumerator = 0;

  for (let i = 0; i < wordIndex; i += 1) {
    const target = words[i] ?? '';
    const typed = typedWords[i] ?? '';
    let wordAllCorrect = typed.length === target.length;

    const minLen = Math.min(target.length, typed.length);
    for (let c = 0; c < minLen; c += 1) {
      if (typed[c] === target[c]) {
        correctChars += 1;
      } else {
        incorrectChars += 1;
        wordAllCorrect = false;
      }
    }
    if (typed.length > target.length) {
      extraChars += typed.length - target.length;
      wordAllCorrect = false;
    } else if (typed.length < target.length) {
      missedChars += target.length - typed.length;
      wordAllCorrect = false;
    }

    if (wordAllCorrect) {
      correctWords += 1;
      netNumerator += target.length + 1; // +1 for space after correct completed word
    } else {
      incorrectWords += 1;
    }
  }

  // Active word contribution: error-free prefix counts toward Net WPM
  const curTarget = words[wordIndex] ?? '';
  const curTyped = typedWords[wordIndex] ?? '';
  if (curTyped.length > 0) {
    let prefixOk = true;
    let activeCorrectPrefix = 0;
    const minLen = Math.min(curTarget.length, curTyped.length);
    for (let c = 0; c < minLen; c += 1) {
      if (curTyped[c] === curTarget[c]) {
        correctChars += 1;
        if (prefixOk) activeCorrectPrefix += 1;
      } else {
        incorrectChars += 1;
        prefixOk = false;
      }
    }
    if (curTyped.length > curTarget.length) {
      extraChars += curTyped.length - curTarget.length;
      prefixOk = false;
    }
    if (prefixOk) {
      netNumerator += activeCorrectPrefix;
    }
  }

  const safeSec = Math.max(0.5, elapsedSec);
  const netWpm = Math.round((netNumerator / 5) * (60 / safeSec));
  const rawWpm = Math.round((totalKeystrokes / 5) * (60 / safeSec));
  const accuracy =
    totalKeystrokes > 0
      ? Math.max(0, Math.min(100, Math.round((correctKeystrokes / totalKeystrokes) * 100)))
      : 100;

  return {
    netWpm: Math.max(0, netWpm),
    rawWpm: Math.max(0, rawWpm),
    accuracy,
    characters: {
      correct: correctChars,
      incorrect: incorrectChars,
      extra: extraChars,
      missed: missedChars,
    },
    words: {
      correct: correctWords,
      incorrect: incorrectWords,
    },
  };
}

export interface KeyEventResult {
  kind: 'key' | 'soft' | 'error' | 'ignored';
}

export function useTypingEngine(duration: TypingDuration, canRun: boolean) {
  const [words, setWords] = useState<string[]>(() => shuffleWords(48));
  const [typedWords, setTypedWords] = useState<string[]>([]);
  const [wordIndex, setWordIndex] = useState(0);
  const [status, setStatus] = useState<TypingStatus>('idle');
  const [remainingSec, setRemainingSec] = useState<number>(duration);
  const [liveNetWpm, setLiveNetWpm] = useState(0);
  const [results, setResults] = useState<TypingResults | null>(null);

  // Wall-clock timing & mutable counters
  const bankMsRef = useRef(0);
  const runStartPerfRef = useRef<number | null>(null);
  const totalKeystrokesRef = useRef(0);
  const correctKeystrokesRef = useRef(0);
  const bucketKeysRef = useRef<number[]>([]);
  const bucketErrorsRef = useRef<number[]>([]);
  const timelineRef = useRef<TimelinePoint[]>([]);
  const lastRecordedSecRef = useRef(0);

  const wordsRef = useRef(words);
  wordsRef.current = words;
  const typedRef = useRef(typedWords);
  typedRef.current = typedWords;
  const wordIndexRef = useRef(wordIndex);
  wordIndexRef.current = wordIndex;
  const statusRef = useRef(status);
  statusRef.current = status;
  const durationRef = useRef(duration);
  durationRef.current = duration;

  const finalizeRun = useCallback((dur: TypingDuration) => {
    // Fill any missing final seconds up to duration
    const timeline = [...timelineRef.current];
    for (let s = timeline.length + 1; s <= dur; s += 1) {
      const bKeys = bucketKeysRef.current[s - 1] ?? 0;
      const bErr = bucketErrorsRef.current[s - 1] ?? 0;
      const st = computeStats(
        wordsRef.current,
        typedRef.current,
        wordIndexRef.current,
        s,
        totalKeystrokesRef.current,
        correctKeystrokesRef.current,
      );
      timeline.push({
        second: s,
        netWpm: st.netWpm,
        rawWpm: Math.round((bKeys / 5) * 60),
        errors: bErr,
      });
    }

    const finalStats = computeStats(
      wordsRef.current,
      typedRef.current,
      wordIndexRef.current,
      dur,
      totalKeystrokesRef.current,
      correctKeystrokesRef.current,
    );
    const consistency = computeConsistency(timeline.map((p) => p.rawWpm));

    setLiveNetWpm(finalStats.netWpm);
    setRemainingSec(0);
    setStatus('finished');
    setResults({
      ...finalStats,
      consistency,
      duration: dur,
      timeline,
    });
    runStartPerfRef.current = null;
    bankMsRef.current = dur * 1000;
  }, []);

  const reset = useCallback((nextDuration?: TypingDuration) => {
    const dur = nextDuration ?? durationRef.current;
    durationRef.current = dur;
    bankMsRef.current = 0;
    runStartPerfRef.current = null;
    totalKeystrokesRef.current = 0;
    correctKeystrokesRef.current = 0;
    bucketKeysRef.current = [];
    bucketErrorsRef.current = [];
    timelineRef.current = [];
    lastRecordedSecRef.current = 0;

    setWords(shuffleWords(48));
    setTypedWords([]);
    setWordIndex(0);
    setStatus('idle');
    setRemainingSec(dur);
    setLiveNetWpm(0);
    setResults(null);
  }, []);

  // Reset cleanly whenever duration prop changes
  useEffect(() => {
    reset(duration);
  }, [duration, reset]);

  const pause = useCallback(() => {
    if (statusRef.current !== 'running') return;
    if (runStartPerfRef.current !== null) {
      bankMsRef.current += performance.now() - runStartPerfRef.current;
      runStartPerfRef.current = null;
    }
    setStatus('paused');
  }, []);

  const resume = useCallback(() => {
    if (statusRef.current !== 'paused') return;
    runStartPerfRef.current = performance.now();
    setStatus('running');
  }, []);

  // Automatically pause when !canRun (scrolled off-screen, flipped, or tab hidden)
  useEffect(() => {
    if (!canRun && statusRef.current === 'running') {
      pause();
    }
  }, [canRun, pause]);

  // Wall-clock tick loop while running
  useEffect(() => {
    if (status !== 'running' || !canRun) return;
    if (runStartPerfRef.current === null) {
      runStartPerfRef.current = performance.now();
    }

    const tick = () => {
      if (statusRef.current !== 'running' || runStartPerfRef.current === null) return;
      const elapsedMs = bankMsRef.current + (performance.now() - runStartPerfRef.current);
      const elapsedSec = elapsedMs / 1000;
      const dur = durationRef.current;

      // Record completed 1-second buckets
      const wholeSec = Math.min(dur, Math.floor(elapsedSec));
      while (lastRecordedSecRef.current < wholeSec) {
        const s = lastRecordedSecRef.current + 1;
        const bKeys = bucketKeysRef.current[s - 1] ?? 0;
        const bErr = bucketErrorsRef.current[s - 1] ?? 0;
        const snap = computeStats(
          wordsRef.current,
          typedRef.current,
          wordIndexRef.current,
          s,
          totalKeystrokesRef.current,
          correctKeystrokesRef.current,
        );
        timelineRef.current.push({
          second: s,
          netWpm: snap.netWpm,
          rawWpm: Math.round((bKeys / 5) * 60),
          errors: bErr,
        });
        lastRecordedSecRef.current = s;
      }

      if (elapsedSec >= dur) {
        finalizeRun(dur);
        return;
      }

      const rem = Math.max(0, Math.ceil(dur - elapsedSec));
      setRemainingSec(rem);
      if (elapsedSec >= 0.35) {
        const snap = computeStats(
          wordsRef.current,
          typedRef.current,
          wordIndexRef.current,
          elapsedSec,
          totalKeystrokesRef.current,
          correctKeystrokesRef.current,
        );
        setLiveNetWpm(snap.netWpm);
      }
    };

    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [status, canRun, finalizeRun]);

  const currentSecBucket = useCallback((): number => {
    const start = runStartPerfRef.current;
    const elapsedMs =
      bankMsRef.current + (start !== null ? performance.now() - start : 0);
    return Math.max(0, Math.min(durationRef.current - 1, Math.floor(elapsedMs / 1000)));
  }, []);

  const ensureRunning = useCallback(() => {
    if (statusRef.current === 'idle') {
      runStartPerfRef.current = performance.now();
      statusRef.current = 'running';
      setStatus('running');
    } else if (statusRef.current === 'paused') {
      runStartPerfRef.current = performance.now();
      statusRef.current = 'running';
      setStatus('running');
    }
  }, []);

  const processChar = useCallback(
    (char: string): KeyEventResult => {
      if (statusRef.current === 'finished') return { kind: 'ignored' };
      if (!char || char.length !== 1) return { kind: 'ignored' };

      const curIdx = wordIndexRef.current;
      const curTarget = wordsRef.current[curIdx] ?? '';
      const curTyped = typedRef.current[curIdx] ?? '';

      if (char === ' ') {
        // Ignore leading space on an empty word
        if (curTyped.length === 0) return { kind: 'ignored' };
        ensureRunning();
        const bucket = currentSecBucket();
        totalKeystrokesRef.current += 1;
        bucketKeysRef.current[bucket] = (bucketKeysRef.current[bucket] ?? 0) + 1;

        if (curTyped === curTarget) {
          correctKeystrokesRef.current += 1;
        } else {
          bucketErrorsRef.current[bucket] = (bucketErrorsRef.current[bucket] ?? 0) + 1;
        }

        const nextIdx = curIdx + 1;
        wordIndexRef.current = nextIdx;
        setWordIndex(nextIdx);

        // Dynamically append 30 words when within 15 words of the end
        if (wordsRef.current.length - nextIdx <= 15) {
          const tail = wordsRef.current[wordsRef.current.length - 1];
          setWords((prev) => [...prev, ...shuffleWords(30, tail)]);
        }
        return { kind: 'soft' };
      }

      if (curTyped.length >= curTarget.length + MAX_EXTRA_CHARS) {
        return { kind: 'ignored' };
      }

      ensureRunning();
      const bucket = currentSecBucket();
      totalKeystrokesRef.current += 1;
      bucketKeysRef.current[bucket] = (bucketKeysRef.current[bucket] ?? 0) + 1;

      const isCorrect =
        curTyped.length < curTarget.length && char === curTarget[curTyped.length];
      if (isCorrect) {
        correctKeystrokesRef.current += 1;
      } else {
        bucketErrorsRef.current[bucket] = (bucketErrorsRef.current[bucket] ?? 0) + 1;
      }

      const updated = curTyped + char;
      const nextTyped = [...typedRef.current];
      nextTyped[curIdx] = updated;
      typedRef.current = nextTyped;
      setTypedWords(nextTyped);

      return { kind: isCorrect ? 'key' : 'error' };
    },
    [currentSecBucket, ensureRunning],
  );

  const processBackspace = useCallback((): KeyEventResult => {
    if (statusRef.current === 'finished') return { kind: 'ignored' };
    const curIdx = wordIndexRef.current;
    const curTyped = typedRef.current[curIdx] ?? '';
    if (curTyped.length === 0) return { kind: 'ignored' };

    const updated = curTyped.slice(0, -1);
    const nextTyped = [...typedRef.current];
    nextTyped[curIdx] = updated;
    typedRef.current = nextTyped;
    setTypedWords(nextTyped);
    return { kind: 'soft' };
  }, []);

  return {
    words,
    typedWords,
    wordIndex,
    status,
    remainingSec,
    liveNetWpm,
    results,
    processChar,
    processBackspace,
    pause,
    resume,
    reset,
  };
}
