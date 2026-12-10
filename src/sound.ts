// Tiny synthesised sound effects (no audio files to download). Browsers only allow
// audio after the first tap, so the context is created lazily on first use.

let context: AudioContext | null = null;
let muted = false;

export function setMuted(value: boolean): void {
  muted = value;
}

function audio(): AudioContext | null {
  if (muted) return null;
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

interface ToneOptions {
  at?: number;
  duration?: number;
  type?: OscillatorType;
  volume?: number;
  /** Slide the pitch to this frequency over the tone. */
  to?: number;
}

function tone(frequency: number, { at = 0, duration = 0.15, type = 'sine', volume = 0.1, to }: ToneOptions = {}) {
  const ac = audio();
  if (!ac) return;
  const start = ac.currentTime + at;
  const oscillator = ac.createOscillator();
  const gain = ac.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (to) oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(ac.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

export const sfx = {
  tap: () => tone(700, { duration: 0.05, volume: 0.03 }),
  flip: () => tone(420, { duration: 0.28, volume: 0.06, to: 840 }),
  tick: () => tone(1200, { duration: 0.04, volume: 0.025 }),
  timeUp: () => {
    tone(523, { duration: 0.3, volume: 0.06 });
    tone(392, { at: 0.22, duration: 0.5, volume: 0.06 });
  },
  drumroll: (seconds = 1.3) => {
    for (let t = 0; t < seconds; t += 0.05) {
      tone(90 + Math.random() * 25, { at: t, duration: 0.06, type: 'triangle', volume: 0.02 + 0.08 * (t / seconds) });
    }
  },
  reveal: () => [392, 494, 587, 784].forEach((f, i) => tone(f, { at: i * 0.03, duration: 1.1, volume: 0.045 })),
  win: () =>
    [523, 659, 784, 1047, 1319].forEach((f, i) =>
      tone(f, { at: i * 0.11, duration: i >= 3 ? 1.4 : 0.5, volume: 0.05 }),
    ),
  /** Two equal, unresolved notes: nobody is eliminated. */
  deadlock: () => [0, 0.34].forEach((at) => tone(330, { at, duration: 0.55, type: 'triangle', volume: 0.05 })),
  lose: () => [440, 349, 294].forEach((f, i) => tone(f, { at: i * 0.22, duration: 0.6, volume: 0.045 })),
};
