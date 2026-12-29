import { useSyncExternalStore } from 'react';

export type AmbientSoundId = 'rain' | 'cafe' | 'fireplace' | 'lofi';

export interface AmbientSoundMeta {
  id: AmbientSoundId;
  label: string;
  shortLabel: string;
  subtitle: string;
}

export interface AmbientPreset {
  id: string;
  label: string;
  sounds: AmbientSoundId[];
  levels?: Partial<Record<AmbientSoundId, number>>;
}

export const AMBIENT_SOUNDS: AmbientSoundMeta[] = [
  {
    id: 'rain',
    label: 'Spring Rain',
    shortLabel: 'Rain',
    subtitle: 'Soft windowpane rain & droplets',
  },
  {
    id: 'cafe',
    label: 'Cozy Cafe',
    shortLabel: 'Cafe',
    subtitle: 'Warm murmur & distant teacups',
  },
  {
    id: 'fireplace',
    label: 'Warm Hearth',
    shortLabel: 'Hearth',
    subtitle: 'Crackling embers & hearth glow',
  },
  {
    id: 'lofi',
    label: 'Soft Lo-Fi',
    shortLabel: 'Lo-Fi',
    subtitle: 'Gentle Rhodes chords & vinyl dust',
  },
];

export const AMBIENT_PRESETS: AmbientPreset[] = [
  {
    id: 'rainy-reading',
    label: 'Rainy Reading',
    sounds: ['rain', 'fireplace'],
    levels: { rain: 0.72, fireplace: 0.58 },
  },
  {
    id: 'cafe-study',
    label: 'Cafe Study',
    sounds: ['cafe', 'lofi'],
    levels: { cafe: 0.52, lofi: 0.65 },
  },
  {
    id: 'midnight-tea',
    label: 'Midnight Tea',
    sounds: ['rain', 'lofi'],
    levels: { rain: 0.55, lofi: 0.68 },
  },
];

export interface AmbientAudioState {
  activeSounds: AmbientSoundId[];
  lastMix: AmbientSoundId[];
  levels: Record<AmbientSoundId, number>;
  volume: number;
  isMuted: boolean;
}

const STORAGE_KEY = 'mochi-ambient-audio-v1';

const DEFAULT_LEVELS: Record<AmbientSoundId, number> = {
  rain: 0.7,
  cafe: 0.62,
  fireplace: 0.65,
  lofi: 0.65,
};

const VALID_IDS = new Set<AmbientSoundId>(['rain', 'cafe', 'fireplace', 'lofi']);

function clamp01(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

function loadSavedState(): AmbientAudioState {
  const fallback: AmbientAudioState = {
    activeSounds: [],
    lastMix: ['rain'],
    levels: { ...DEFAULT_LEVELS },
    volume: 0.55,
    isMuted: false,
  };

  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AmbientAudioState>;

    const levels: Record<AmbientSoundId, number> = {
      rain: clamp01(parsed.levels?.rain ?? DEFAULT_LEVELS.rain, DEFAULT_LEVELS.rain),
      cafe: clamp01(parsed.levels?.cafe ?? DEFAULT_LEVELS.cafe, DEFAULT_LEVELS.cafe),
      fireplace: clamp01(
        parsed.levels?.fireplace ?? DEFAULT_LEVELS.fireplace,
        DEFAULT_LEVELS.fireplace
      ),
      lofi: clamp01(parsed.levels?.lofi ?? DEFAULT_LEVELS.lofi, DEFAULT_LEVELS.lofi),
    };

    const rawMix = Array.isArray(parsed.lastMix)
      ? parsed.lastMix.filter((id): id is AmbientSoundId => VALID_IDS.has(id as AmbientSoundId))
      : [];

    return {
      activeSounds: [], // Never autoplay before user gesture
      lastMix: rawMix.length > 0 ? Array.from(new Set(rawMix)) : ['rain'],
      levels,
      volume: clamp01(parsed.volume ?? fallback.volume, fallback.volume),
      isMuted: Boolean(parsed.isMuted),
    };
  } catch {
    return fallback;
  }
}

function createCrossfadedBuffer(
  ctx: AudioContext,
  durationSec: number,
  fillSample: (index: number, sampleRate: number) => number,
  channels = 2
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const fadeSamples = Math.min(Math.floor(sampleRate * 0.25), Math.floor(length / 4));
  const buffer = ctx.createBuffer(channels, length, sampleRate);

  for (let ch = 0; ch < channels; ch++) {
    const data = buffer.getChannelData(ch);
    const tail = new Float32Array(fadeSamples);
    for (let i = 0; i < length; i++) {
      data[i] = fillSample(i, sampleRate);
    }
    for (let i = 0; i < fadeSamples; i++) {
      tail[i] = fillSample(length + i, sampleRate);
    }
    // Equal-power-like linear blend at loop start so looping is seamless
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      data[i] = data[i] * t + tail[i] * (1 - t);
    }
  }
  return buffer;
}

function createPinkNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  return createCrossfadedBuffer(ctx, durationSec, () => {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
    b6 = white * 0.115926;
    return Math.max(-0.9, Math.min(0.9, sample));
  });
}

function createBrownNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  let lastOut = 0;
  return createCrossfadedBuffer(ctx, durationSec, () => {
    const white = Math.random() * 2 - 1;
    lastOut = (lastOut + 0.025 * white) / 1.025;
    return Math.max(-0.9, Math.min(0.9, lastOut * 2.1));
  });
}

interface ActiveTrack {
  gain: GainNode;
  sources: AudioScheduledSourceNode[];
  nodes: AudioNode[];
  timers: number[];
  disposed: boolean;
}

class AmbientAudioEngine {
  private state: AmbientAudioState = loadSavedState();
  private listeners = new Set<() => void>();
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private tracks = new Map<AmbientSoundId, ActiveTrack>();

  getSnapshot = (): AmbientAudioState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private emit(next: AmbientAudioState) {
    this.state = next;
    this.persistState();
    this.listeners.forEach((listener) => listener());
  }

  private persistState() {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          lastMix: this.state.lastMix,
          levels: this.state.levels,
          volume: this.state.volume,
          isMuted: this.state.isMuted,
        })
      );
    } catch {
      // ignore storage quota / privacy errors
    }
  }

  private ensureContext(): { ctx: AudioContext; masterGain: GainNode } | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      const target = this.state.isMuted ? 0 : this.state.volume;
      this.masterGain.gain.setValueAtTime(target, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    if (!this.masterGain) return null;
    return { ctx: this.ctx, masterGain: this.masterGain };
  }

  private buildTrack(id: AmbientSoundId, ctx: AudioContext, masterGain: GainNode): ActiveTrack {
    const trackGain = ctx.createGain();
    const targetLevel = this.state.levels[id] ?? 0.65;
    trackGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    trackGain.gain.setTargetAtTime(targetLevel, ctx.currentTime, 0.16);
    trackGain.connect(masterGain);

    const track: ActiveTrack = {
      gain: trackGain,
      sources: [],
      nodes: [trackGain],
      timers: [],
      disposed: false,
    };

    const scheduleTimeout = (fn: () => void, ms: number) => {
      const idNum = window.setTimeout(() => {
        track.timers = track.timers.filter((t) => t !== idNum);
        if (!track.disposed) fn();
      }, ms);
      track.timers.push(idNum);
    };

    if (id === 'rain') {
      // Warm pink-noise windowpane bed
      const pink = ctx.createBufferSource();
      pink.buffer = createPinkNoiseBuffer(ctx, 4.5);
      pink.loop = true;

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.setValueAtTime(140, ctx.currentTime);

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(1350, ctx.currentTime);
      lowpass.Q.setValueAtTime(0.4, ctx.currentTime);

      const gustLfo = ctx.createOscillator();
      gustLfo.type = 'sine';
      gustLfo.frequency.setValueAtTime(0.08, ctx.currentTime);
      const gustGain = ctx.createGain();
      gustGain.gain.setValueAtTime(280, ctx.currentTime);
      gustLfo.connect(gustGain);
      gustGain.connect(lowpass.frequency);

      const bedGain = ctx.createGain();
      bedGain.gain.setValueAtTime(0.65, ctx.currentTime);

      pink.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(bedGain);
      bedGain.connect(trackGain);

      // Gentle window-glass shimmer layer
      const patter = ctx.createBufferSource();
      patter.buffer = createPinkNoiseBuffer(ctx, 3.2);
      patter.loop = true;
      const patterBand = ctx.createBiquadFilter();
      patterBand.type = 'bandpass';
      patterBand.frequency.setValueAtTime(2700, ctx.currentTime);
      patterBand.Q.setValueAtTime(0.7, ctx.currentTime);
      const patterGain = ctx.createGain();
      patterGain.gain.setValueAtTime(0.14, ctx.currentTime);

      patter.connect(patterBand);
      patterBand.connect(patterGain);
      patterGain.connect(trackGain);

      pink.start();
      patter.start();
      gustLfo.start();
      track.sources.push(pink, patter, gustLfo);
      track.nodes.push(highpass, lowpass, gustGain, bedGain, patterBand, patterGain);

      // Occasional delicate raindrop plinks
      const scheduleDrop = () => {
        if (track.disposed) return;
        if (ctx.state === 'running') {
          const osc = ctx.createOscillator();
          const dGain = ctx.createGain();
          const baseFreq = 900 + Math.random() * 1400;
          const now = ctx.currentTime;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(baseFreq * 1.18, now);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, now + 0.045);

          dGain.gain.setValueAtTime(0.0001, now);
          dGain.gain.linearRampToValueAtTime(0.008 + Math.random() * 0.01, now + 0.008);
          dGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

          osc.connect(dGain);
          dGain.connect(trackGain);
          osc.onended = () => {
            osc.disconnect();
            dGain.disconnect();
          };
          osc.start(now);
          osc.stop(now + 0.07);
        }
        scheduleTimeout(scheduleDrop, 180 + Math.random() * 440);
      };
      scheduleTimeout(scheduleDrop, 260);
    } else if (id === 'cafe') {
      // Soft room murmur with two drifting vocal-range formants
      const murmur = ctx.createBufferSource();
      murmur.buffer = createBrownNoiseBuffer(ctx, 5.5);
      murmur.loop = true;

      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.setValueAtTime(360, ctx.currentTime);
      f1.Q.setValueAtTime(1.1, ctx.currentTime);

      const f1Lfo = ctx.createOscillator();
      f1Lfo.frequency.setValueAtTime(0.11, ctx.currentTime);
      const f1LfoGain = ctx.createGain();
      f1LfoGain.gain.setValueAtTime(95, ctx.currentTime);
      f1Lfo.connect(f1LfoGain);
      f1LfoGain.connect(f1.frequency);

      const f1Gain = ctx.createGain();
      f1Gain.gain.setValueAtTime(0.55, ctx.currentTime);

      const chatter = ctx.createBufferSource();
      chatter.buffer = createPinkNoiseBuffer(ctx, 4.0);
      chatter.loop = true;

      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.setValueAtTime(820, ctx.currentTime);
      f2.Q.setValueAtTime(1.8, ctx.currentTime);

      const f2Lfo = ctx.createOscillator();
      f2Lfo.frequency.setValueAtTime(0.19, ctx.currentTime);
      const f2LfoGain = ctx.createGain();
      f2LfoGain.gain.setValueAtTime(220, ctx.currentTime);
      f2Lfo.connect(f2LfoGain);
      f2LfoGain.connect(f2.frequency);

      const f2Gain = ctx.createGain();
      f2Gain.gain.setValueAtTime(0.28, ctx.currentTime);

      murmur.connect(f1);
      f1.connect(f1Gain);
      f1Gain.connect(trackGain);

      chatter.connect(f2);
      f2.connect(f2Gain);
      f2Gain.connect(trackGain);

      murmur.start();
      chatter.start();
      f1Lfo.start();
      f2Lfo.start();
      track.sources.push(murmur, chatter, f1Lfo, f2Lfo);
      track.nodes.push(f1, f1LfoGain, f1Gain, f2, f2LfoGain, f2Gain);

      // Randomized gentle ceramic cup clinks
      const scheduleClink = () => {
        if (track.disposed) return;
        if (ctx.state === 'running') {
          const now = ctx.currentTime;
          const base = 2050 + Math.random() * 900;
          [1, 1.62].forEach((ratio, idx) => {
            const osc = ctx.createOscillator();
            const cGain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(base * ratio, now);
            const peak = idx === 0 ? 0.016 : 0.008;
            const dur = idx === 0 ? 0.14 : 0.09;
            cGain.gain.setValueAtTime(0.0001, now);
            cGain.gain.linearRampToValueAtTime(peak, now + 0.004);
            cGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
            osc.connect(cGain);
            cGain.connect(trackGain);
            osc.onended = () => {
              osc.disconnect();
              cGain.disconnect();
            };
            osc.start(now);
            osc.stop(now + dur + 0.01);
          });
        }
        scheduleTimeout(scheduleClink, 3200 + Math.random() * 5200);
      };
      scheduleTimeout(scheduleClink, 2400);
    } else if (id === 'fireplace') {
      // Deep warm hearth rumble
      const rumble = ctx.createBufferSource();
      rumble.buffer = createBrownNoiseBuffer(ctx, 4.5);
      rumble.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(210, ctx.currentTime);
      lowpass.Q.setValueAtTime(0.7, ctx.currentTime);

      const breatheLfo = ctx.createOscillator();
      breatheLfo.type = 'sine';
      breatheLfo.frequency.setValueAtTime(0.14, ctx.currentTime);
      const breatheGain = ctx.createGain();
      breatheGain.gain.setValueAtTime(65, ctx.currentTime);
      breatheLfo.connect(breatheGain);
      breatheGain.connect(lowpass.frequency);

      const rumbleGain = ctx.createGain();
      rumbleGain.gain.setValueAtTime(0.82, ctx.currentTime);

      rumble.connect(lowpass);
      lowpass.connect(rumbleGain);
      rumbleGain.connect(trackGain);

      rumble.start();
      breatheLfo.start();
      track.sources.push(rumble, breatheLfo);
      track.nodes.push(lowpass, breatheGain, rumbleGain);

      // Randomized crackling embers & soft wood pops
      const scheduleCrackle = () => {
        if (track.disposed) return;
        if (ctx.state === 'running') {
          const isPop = Math.random() < 0.24;
          const durSec = isPop ? 0.028 + Math.random() * 0.032 : 0.012 + Math.random() * 0.02;
          const len = Math.max(8, Math.floor(ctx.sampleRate * durSec));
          const cBuf = ctx.createBuffer(1, len, ctx.sampleRate);
          const data = cBuf.getChannelData(0);
          for (let i = 0; i < len; i++) {
            const env = Math.pow(1 - i / len, isPop ? 2.1 : 3.2);
            data[i] = (Math.random() * 2 - 1) * env;
          }

          const src = ctx.createBufferSource();
          src.buffer = cBuf;

          const filt = ctx.createBiquadFilter();
          filt.type = isPop ? 'bandpass' : 'highpass';
          filt.frequency.setValueAtTime(
            isPop ? 680 + Math.random() * 620 : 1400 + Math.random() * 1800,
            ctx.currentTime
          );
          if (isPop) filt.Q.setValueAtTime(1.6, ctx.currentTime);

          const cGain = ctx.createGain();
          cGain.gain.setValueAtTime(
            isPop ? 0.14 + Math.random() * 0.12 : 0.045 + Math.random() * 0.06,
            ctx.currentTime
          );

          src.connect(filt);
          filt.connect(cGain);
          cGain.connect(trackGain);
          src.onended = () => {
            src.disconnect();
            filt.disconnect();
            cGain.disconnect();
          };
          src.start();
        }
        scheduleTimeout(scheduleCrackle, 110 + Math.random() * 520);
      };
      scheduleTimeout(scheduleCrackle, 180);
    } else if (id === 'lofi') {
      // Warm Rhodes-style extended jazz chords (Cmaj9 -> Am9 -> Fmaj9 -> G13)
      const chords: number[][] = [
        [130.81, 246.94, 293.66, 329.63, 392.0],
        [110.0, 196.0, 246.94, 261.63, 329.63],
        [174.61, 220.0, 261.63, 329.63, 392.0],
        [196.0, 246.94, 293.66, 349.23, 329.63],
      ];
      const topNotes = [523.25, 587.33, 659.25, 587.33, 493.88, 523.25];
      let chordIndex = 0;

      // Subtle warm vinyl dust layer
      const dustLen = Math.floor(ctx.sampleRate * 3.0);
      const dustBuf = ctx.createBuffer(1, dustLen, ctx.sampleRate);
      const dustData = dustBuf.getChannelData(0);
      for (let i = 0; i < dustLen; i++) {
        const r = Math.random();
        dustData[i] = r > 0.9985 ? (Math.random() * 2 - 1) * 0.22 : (Math.random() * 2 - 1) * 0.004;
      }
      const dustSrc = ctx.createBufferSource();
      dustSrc.buffer = dustBuf;
      dustSrc.loop = true;
      const dustFilter = ctx.createBiquadFilter();
      dustFilter.type = 'bandpass';
      dustFilter.frequency.setValueAtTime(1900, ctx.currentTime);
      dustFilter.Q.setValueAtTime(0.8, ctx.currentTime);
      const dustGain = ctx.createGain();
      dustGain.gain.setValueAtTime(0.18, ctx.currentTime);

      dustSrc.connect(dustFilter);
      dustFilter.connect(dustGain);
      dustGain.connect(trackGain);
      dustSrc.start();
      track.sources.push(dustSrc);
      track.nodes.push(dustFilter, dustGain);

      const triggerChord = () => {
        if (track.disposed) return;
        if (ctx.state === 'running') {
          const freqs = chords[chordIndex % chords.length];
          const now = ctx.currentTime;

          freqs.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const over = ctx.createOscillator();
            const noteFilter = ctx.createBiquadFilter();
            const noteGain = ctx.createGain();
            const overGain = ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);
            over.type = 'triangle';
            over.frequency.setValueAtTime(freq * 2, now);
            over.detune.setValueAtTime((Math.random() - 0.5) * 6, now);

            noteFilter.type = 'lowpass';
            noteFilter.frequency.setValueAtTime(idx === 0 ? 360 : 720, now);

            overGain.gain.setValueAtTime(0.16, now);

            const peak = idx === 0 ? 0.085 : 0.036;
            noteGain.gain.setValueAtTime(0.0001, now);
            noteGain.gain.linearRampToValueAtTime(peak, now + 0.35 + idx * 0.04);
            noteGain.gain.exponentialRampToValueAtTime(peak * 0.45, now + 2.2);
            noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);

            osc.connect(noteFilter);
            over.connect(overGain);
            overGain.connect(noteFilter);
            noteFilter.connect(noteGain);
            noteGain.connect(trackGain);

            osc.onended = () => {
              osc.disconnect();
              over.disconnect();
              overGain.disconnect();
              noteFilter.disconnect();
              noteGain.disconnect();
            };

            osc.start(now + idx * 0.035);
            over.start(now + idx * 0.035);
            osc.stop(now + 4.55);
            over.stop(now + 4.55);
          });

          // Occasional dreamy top bell note
          if (chordIndex % 2 === 1 || Math.random() < 0.55) {
            const bellFreq = topNotes[chordIndex % topNotes.length];
            const bellOsc = ctx.createOscillator();
            const bellGain = ctx.createGain();
            const start = now + 1.45 + Math.random() * 0.6;
            bellOsc.type = 'sine';
            bellOsc.frequency.setValueAtTime(bellFreq, start);
            bellGain.gain.setValueAtTime(0.0001, start);
            bellGain.gain.linearRampToValueAtTime(0.022, start + 0.06);
            bellGain.gain.exponentialRampToValueAtTime(0.0001, start + 2.1);
            bellOsc.connect(bellGain);
            bellGain.connect(trackGain);
            bellOsc.onended = () => {
              bellOsc.disconnect();
              bellGain.disconnect();
            };
            bellOsc.start(start);
            bellOsc.stop(start + 2.2);
          }

          chordIndex += 1;
        }
        scheduleTimeout(triggerChord, 4600);
      };

      triggerChord();
    }

    return track;
  }

  private disposeTrack(id: AmbientSoundId) {
    const track = this.tracks.get(id);
    if (!track) return;
    this.tracks.delete(id);
    track.disposed = true;
    track.timers.forEach((t) => window.clearTimeout(t));
    track.timers = [];

    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;
    try {
      track.gain.gain.cancelScheduledValues(now);
      track.gain.gain.setTargetAtTime(0.0001, now, 0.08);
    } catch {
      // ignore
    }

    window.setTimeout(() => {
      track.sources.forEach((src) => {
        try {
          src.stop();
        } catch {
          // already stopped
        }
        try {
          src.disconnect();
        } catch {
          // ignore
        }
      });
      track.nodes.forEach((node) => {
        try {
          node.disconnect();
        } catch {
          // ignore
        }
      });
    }, 380);
  }

  toggleSound = (id: AmbientSoundId) => {
    const isActive = this.state.activeSounds.includes(id);
    if (isActive) {
      this.disposeTrack(id);
      const nextActive = this.state.activeSounds.filter((s) => s !== id);
      this.emit({
        ...this.state,
        activeSounds: nextActive,
      });
      return;
    }

    const audio = this.ensureContext();
    if (!audio) return;

    const track = this.buildTrack(id, audio.ctx, audio.masterGain);
    this.tracks.set(id, track);
    const nextActive = [...this.state.activeSounds, id];
    this.emit({
      ...this.state,
      activeSounds: nextActive,
      lastMix: nextActive,
    });
  };

  applyPreset = (preset: AmbientPreset) => {
    const audio = this.ensureContext();
    if (!audio) return;

    const nextLevels = { ...this.state.levels };
    if (preset.levels) {
      (Object.keys(preset.levels) as AmbientSoundId[]).forEach((id) => {
        const val = preset.levels?.[id];
        if (typeof val === 'number') {
          nextLevels[id] = clamp01(val, nextLevels[id]);
        }
      });
    }

    // Check if preset is already exactly playing -> toggle off
    const sameActive =
      this.state.activeSounds.length === preset.sounds.length &&
      preset.sounds.every((id) => this.state.activeSounds.includes(id));

    if (sameActive) {
      this.stopAll();
      return;
    }

    // Stop sounds not in preset
    this.state.activeSounds.forEach((id) => {
      if (!preset.sounds.includes(id)) {
        this.disposeTrack(id);
      }
    });

    // Start new sounds or update existing levels
    this.state = { ...this.state, levels: nextLevels };
    preset.sounds.forEach((id) => {
      const existing = this.tracks.get(id);
      if (existing) {
        existing.gain.gain.setTargetAtTime(nextLevels[id], audio.ctx.currentTime, 0.1);
      } else {
        this.tracks.set(id, this.buildTrack(id, audio.ctx, audio.masterGain));
      }
    });

    this.emit({
      ...this.state,
      levels: nextLevels,
      activeSounds: [...preset.sounds],
      lastMix: [...preset.sounds],
    });
  };

  toggleResumeOrStop = () => {
    if (this.state.activeSounds.length > 0) {
      this.stopAll();
      return;
    }
    const audio = this.ensureContext();
    if (!audio) return;
    const toPlay = this.state.lastMix.length > 0 ? this.state.lastMix : (['rain'] as AmbientSoundId[]);
    toPlay.forEach((id) => {
      if (!this.tracks.has(id)) {
        this.tracks.set(id, this.buildTrack(id, audio.ctx, audio.masterGain));
      }
    });
    this.emit({
      ...this.state,
      activeSounds: [...toPlay],
    });
  };

  stopAll = () => {
    const previous = [...this.state.activeSounds];
    previous.forEach((id) => this.disposeTrack(id));
    this.emit({
      ...this.state,
      activeSounds: [],
      lastMix: previous.length > 0 ? previous : this.state.lastMix,
    });
  };

  setMasterVolume = (nextVolume: number) => {
    const vol = clamp01(nextVolume, this.state.volume);
    const nextMuted = vol > 0 ? false : this.state.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(nextMuted ? 0 : vol, this.ctx.currentTime, 0.04);
    }
    this.emit({
      ...this.state,
      volume: vol,
      isMuted: nextMuted,
    });
  };

  setSoundLevel = (id: AmbientSoundId, nextLevel: number) => {
    const lvl = clamp01(nextLevel, this.state.levels[id]);
    const track = this.tracks.get(id);
    if (track && this.ctx) {
      track.gain.gain.setTargetAtTime(lvl, this.ctx.currentTime, 0.05);
    }
    this.emit({
      ...this.state,
      levels: {
        ...this.state.levels,
        [id]: lvl,
      },
    });
  };

  toggleMute = () => {
    const nextMuted = !this.state.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        nextMuted ? 0 : this.state.volume,
        this.ctx.currentTime,
        0.04
      );
    }
    this.emit({
      ...this.state,
      isMuted: nextMuted,
    });
  };
}

export const ambientAudio = new AmbientAudioEngine();

export function useAmbientAudio() {
  const state = useSyncExternalStore(
    ambientAudio.subscribe,
    ambientAudio.getSnapshot,
    ambientAudio.getSnapshot
  );

  return {
    ...state,
    isPlaying: state.activeSounds.length > 0,
    toggleSound: ambientAudio.toggleSound,
    applyPreset: ambientAudio.applyPreset,
    toggleResumeOrStop: ambientAudio.toggleResumeOrStop,
    stopAll: ambientAudio.stopAll,
    setMasterVolume: ambientAudio.setMasterVolume,
    setSoundLevel: ambientAudio.setSoundLevel,
    toggleMute: ambientAudio.toggleMute,
  };
}
