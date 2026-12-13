const MUTE_KEY = 'lantern_keeper_muted';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        this.muted = window.localStorage.getItem(MUTE_KEY) === '1';
      }
    } catch {
      this.muted = false;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(MUTE_KEY, m ? '1' : '0');
      }
    } catch {
      // ignore
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) {
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainVal: number,
    delay = 0
  ): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, freqEnd),
      now + duration
    );
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playJump(): void {
    const pitch = 0.94 + Math.random() * 0.12;
    this.tone(210 * pitch, 410 * pitch, 0.11, 'triangle', 0.08);
  }

  playLand(): void {
    const pitch = 0.92 + Math.random() * 0.16;
    this.tone(110 * pitch, 55 * pitch, 0.07, 'sine', 0.07);
  }

  playPickup(): void {
    const pitch = 0.95 + Math.random() * 0.1;
    this.tone(520 * pitch, 740 * pitch, 0.12, 'sine', 0.1);
    this.tone(780 * pitch, 1040 * pitch, 0.14, 'triangle', 0.07, 0.05);
  }

  playHit(): void {
    this.tone(150, 52, 0.22, 'sawtooth', 0.12);
    this.tone(95, 40, 0.26, 'square', 0.08);
  }

  playDissolve(): void {
    this.tone(320, 880, 0.28, 'sine', 0.09);
    this.tone(480, 1180, 0.24, 'triangle', 0.06, 0.04);
  }

  playWin(): void {
    this.tone(440, 440, 0.18, 'triangle', 0.09, 0);
    this.tone(554.37, 554.37, 0.18, 'triangle', 0.09, 0.09);
    this.tone(659.25, 659.25, 0.34, 'triangle', 0.11, 0.18);
  }

  playLose(): void {
    this.tone(260, 130, 0.28, 'sine', 0.1, 0);
    this.tone(195, 85, 0.42, 'triangle', 0.09, 0.16);
  }
}

export const sound = new SoundEngine();
