class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.06, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playInk() {
    this.playTone(320, 0.07, 'triangle', 0.07);
  }

  playCross() {
    this.playTone(540, 0.05, 'sine', 0.04);
  }

  playErase() {
    this.playTone(210, 0.06, 'sine', 0.04);
  }

  playSelect() {
    this.playTone(440, 0.06, 'triangle', 0.05);
  }

  playLens() {
    this.playTone(587.33, 0.14, 'sine', 0.06, 0);
    this.playTone(880, 0.18, 'sine', 0.05, 0.08);
  }

  playVictory() {
    this.playTone(523.25, 0.16, 'triangle', 0.07, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.07, 0.09);
    this.playTone(783.99, 0.18, 'triangle', 0.07, 0.18);
    this.playTone(1046.5, 0.35, 'triangle', 0.08, 0.27);
  }
}

export const soundFX = new SoundEngine();
