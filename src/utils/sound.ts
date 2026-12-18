let audioCtx: AudioContext | null = null;
let muted = true; // Initialized from storage in App.tsx

function ensureCtx(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  return audioCtx;
}

export function setSoundMuted(next: boolean) {
  muted = next;
}

export function isSoundMuted() {
  return muted;
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  delay: number
) {
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.onended = () => {
    try {
      osc.disconnect();
      gain.disconnect();
    } catch {
      // Ignore already-disconnected errors
    }
  };
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  gainPeak = 0.09,
  delay = 0
) {
  const ctx = ensureCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => {
        if (!muted) scheduleTone(ctx, freq, duration, type, gainPeak, delay);
      })
      .catch(() => {});
  } else {
    scheduleTone(ctx, freq, duration, type, gainPeak, delay);
  }
}

export function playTap() {
  playTone(640, 0.055, 'sine', 0.06, 0);
}

export function playSoundOnChime() {
  playTone(523.25, 0.09, 'triangle', 0.1, 0); // C5
  playTone(783.99, 0.18, 'sine', 0.1, 0.08); // G5
}

export function playCorrect() {
  playTone(587.33, 0.09, 'triangle', 0.1, 0); // D5
  playTone(880.0, 0.14, 'triangle', 0.11, 0.07); // A5
  playTone(1174.66, 0.2, 'sine', 0.09, 0.14); // D6
}

export function playWrong() {
  playTone(235, 0.13, 'sawtooth', 0.065, 0);
  playTone(235, 0.13, 'triangle', 0.09, 0);
  playTone(175, 0.22, 'sawtooth', 0.065, 0.12);
  playTone(175, 0.22, 'triangle', 0.095, 0.12);
}

export function playTick(urgent = false) {
  playTone(urgent ? 940 : 700, 0.045, 'sine', urgent ? 0.065 : 0.045, 0);
}

export function playScanBeep(step: number) {
  const freqs = [440, 554.37, 659.25];
  playTone(freqs[step % freqs.length], 0.09, 'sine', 0.06, 0);
}

export function playFanfare() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, idx) => {
    playTone(f, 0.25, 'triangle', 0.1, idx * 0.085);
  });
}

export function playRetroReveal() {
  // Playful comedic reveal for low-score "健康脳 (化石級)"
  playTone(392.0, 0.12, 'triangle', 0.09, 0);
  playTone(349.23, 0.12, 'triangle', 0.09, 0.12);
  playTone(329.63, 0.12, 'triangle', 0.09, 0.24);
  playTone(261.63, 0.28, 'sine', 0.1, 0.36);
}

/**
 * ガチャのレアリティ別カットイン＆確定サウンド（R / SR / SSR / UR / LR）
 */
export function playGachaRarityReveal(rarity: 'LR' | 'UR' | 'SSR' | 'SR' | 'R') {
  if (rarity === 'LR') {
    // 昇格→虹確定の重厚ファンファーレ！
    const rise = [392.0, 493.88, 587.33, 739.99, 880.0, 1174.66, 1479.98];
    rise.forEach((f, idx) => {
      playTone(f, 0.28, idx >= 4 ? 'sine' : 'triangle', 0.11, idx * 0.075);
    });
    playTone(587.33, 0.48, 'triangle', 0.09, 0.52);
    playTone(880.0, 0.52, 'sine', 0.1, 0.52);
  } else if (rarity === 'UR') {
    // 金箔フラッシュ確定音
    const gold = [523.25, 659.25, 783.99, 987.77, 1046.5];
    gold.forEach((f, idx) => {
      playTone(f, 0.26, 'triangle', 0.105, idx * 0.08);
    });
  } else if (rarity === 'SSR') {
    // キラ閃光＋ダブルチャイム
    playTone(587.33, 0.14, 'triangle', 0.1, 0);
    playTone(880.0, 0.18, 'triangle', 0.1, 0.08);
    playTone(1174.66, 0.26, 'sine', 0.1, 0.16);
  } else if (rarity === 'SR') {
    playTone(523.25, 0.12, 'triangle', 0.09, 0);
    playTone(783.99, 0.18, 'sine', 0.09, 0.08);
  } else {
    playTone(640, 0.12, 'triangle', 0.08, 0);
  }
}

/**
 * 図鑑30種完全制覇の隠し演出ファンファーレ
 */
export function playSecretCompleteFanfare() {
  const melody = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51, 1567.98];
  melody.forEach((f, idx) => {
    playTone(f, 0.34, idx % 2 === 0 ? 'triangle' : 'sine', 0.11, idx * 0.09);
  });
}
