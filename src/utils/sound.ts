let audioCtx: AudioContext | null = null;
let muted = false;

function getCtx(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSoundMuted(next: boolean) {
  muted = next;
}

export function isSoundMuted() {
  return muted;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  gainPeak = 0.12,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playTap() {
  playTone(620, 0.06, 'sine', 0.08, 0);
}

export function playCorrect() {
  playTone(587.33, 0.1, 'triangle', 0.14, 0); // D5
  playTone(880.0, 0.16, 'triangle', 0.15, 0.075); // A5
  playTone(1174.66, 0.22, 'sine', 0.12, 0.15); // D6
}

export function playWrong() {
  playTone(230, 0.14, 'sawtooth', 0.09, 0);
  playTone(175, 0.24, 'sawtooth', 0.09, 0.12);
}

export function playTick(urgent = false) {
  playTone(urgent ? 980 : 720, 0.05, 'square', 0.05, 0);
}

export function playFanfare() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, idx) => {
    playTone(f, 0.28, 'triangle', 0.13, idx * 0.09);
  });
}
