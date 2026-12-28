import { EQ_FREQUENCIES } from './types';

export interface NirvanaAudioParams {
  bands: number[];
  preamp: number;
  bassWarmth: number;
  eqEnabled: boolean;
  volume: number; // 0..100
}

interface InternalEngine {
  ctx: AudioContext;
  preampGain: GainNode;
  bassShelf: BiquadFilterNode;
  filters: BiquadFilterNode[];
  masterGain: GainNode;
  oscillators: OscillatorNode[];
  chordTimer: number | null;
}

const CHORD_VOICINGS = [
  [110.0, 220.0, 261.63, 329.63], // Am7
  [87.31, 174.61, 220.0, 261.63], // Fmaj7
  [130.81, 196.0, 246.94, 329.63], // Cmaj7
  [98.0, 196.0, 246.94, 293.66], // G6
];

function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

/**
 * Lazy-created 10-band Web Audio synthwave chord loop.
 * Routing: oscillators -> preampGain -> bassWarmth low-shelf (90 Hz) -> 10 peaking EQ filters -> masterGain.
 */
export class NirvanaAudioEngine {
  private engine: InternalEngine | null = null;
  private chordIndex = 0;

  private ensure(params: NirvanaAudioParams): InternalEngine | null {
    if (this.engine) return this.engine;
    if (typeof window === 'undefined') return null;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();

    const preampGain = ctx.createGain();
    preampGain.gain.value = params.eqEnabled ? dbToGain(params.preamp) : 1;

    const bassShelf = ctx.createBiquadFilter();
    bassShelf.type = 'lowshelf';
    bassShelf.frequency.value = 90;
    bassShelf.gain.value = params.eqEnabled ? params.bassWarmth : 0;

    const filters = EQ_FREQUENCIES.map((freq, idx) => {
      const f = ctx.createBiquadFilter();
      f.type = 'peaking';
      f.frequency.value = freq;
      f.Q.value = 1.4;
      f.gain.value = params.eqEnabled ? (params.bands[idx] ?? 0) : 0;
      return f;
    });

    // Gentle low-pass to keep the synth loop silky and pleasant
    const warmLp = ctx.createBiquadFilter();
    warmLp.type = 'lowpass';
    warmLp.frequency.value = 4200;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0;

    preampGain.connect(bassShelf);
    let prev: AudioNode = bassShelf;
    filters.forEach((f) => {
      prev.connect(f);
      prev = f;
    });
    prev.connect(warmLp);
    warmLp.connect(masterGain);
    masterGain.connect(ctx.destination);

    const oscSpecs: Array<{ type: OscillatorType; gain: number; detune: number }> = [
      { type: 'sawtooth', gain: 0.14, detune: -4 },
      { type: 'triangle', gain: 0.18, detune: 3 },
      { type: 'sine', gain: 0.16, detune: -2 },
      { type: 'triangle', gain: 0.12, detune: 5 },
    ];

    const oscillators = oscSpecs.map((spec, idx) => {
      const osc = ctx.createOscillator();
      osc.type = spec.type;
      osc.frequency.value = CHORD_VOICINGS[0][idx];
      osc.detune.value = spec.detune;
      const g = ctx.createGain();
      g.gain.value = spec.gain;
      osc.connect(g);
      g.connect(preampGain);
      osc.start();
      return osc;
    });

    // Subtle slow chord progression for a warm ambient synthwave feel
    const chordTimer = window.setInterval(() => {
      if (!this.engine || this.engine.ctx.state !== 'running') return;
      this.chordIndex = (this.chordIndex + 1) % CHORD_VOICINGS.length;
      const voicing = CHORD_VOICINGS[this.chordIndex];
      const t = this.engine.ctx.currentTime;
      this.engine.oscillators.forEach((osc, i) => {
        osc.frequency.setTargetAtTime(voicing[i], t, 0.18);
      });
    }, 3200);

    this.engine = {
      ctx,
      preampGain,
      bassShelf,
      filters,
      masterGain,
      oscillators,
      chordTimer,
    };
    return this.engine;
  }

  public start(params: NirvanaAudioParams): void {
    const engine = this.ensure(params);
    if (!engine) return;
    if (engine.ctx.state === 'suspended') {
      void engine.ctx.resume();
    }
    this.updateParams(params, true);
  }

  public updateParams(params: NirvanaAudioParams, isAudible: boolean): void {
    const engine = this.engine;
    if (!engine) return;
    const t = engine.ctx.currentTime;

    const preampLinear = params.eqEnabled ? dbToGain(params.preamp) : 1;
    engine.preampGain.gain.setTargetAtTime(preampLinear, t, 0.05);
    engine.bassShelf.gain.setTargetAtTime(params.eqEnabled ? params.bassWarmth : 0, t, 0.05);
    engine.filters.forEach((filter, idx) => {
      filter.gain.setTargetAtTime(params.eqEnabled ? (params.bands[idx] ?? 0) : 0, t, 0.05);
    });

    const targetGain = isAudible ? (params.volume / 100) * 0.11 : 0;
    engine.masterGain.gain.cancelScheduledValues(t);
    engine.masterGain.gain.setTargetAtTime(targetGain, t, isAudible ? 0.07 : 0.04);
  }

  public pause(): void {
    const engine = this.engine;
    if (!engine) return;
    const t = engine.ctx.currentTime;
    engine.masterGain.gain.cancelScheduledValues(t);
    engine.masterGain.gain.setTargetAtTime(0, t, 0.04);
    window.setTimeout(() => {
      if (this.engine && this.engine.ctx.state === 'running') {
        void this.engine.ctx.suspend();
      }
    }, 180);
  }

  public dispose(): void {
    const engine = this.engine;
    if (!engine) return;
    if (engine.chordTimer !== null) {
      window.clearInterval(engine.chordTimer);
    }
    engine.oscillators.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // already stopped
      }
    });
    void engine.ctx.close();
    this.engine = null;
  }
}
