class ArcadeSoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume: number = 0.14,
    delay: number = 0,
    slideToFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick() {
    this.playTone(520, 0.055, 'sine', 0.07);
  }

  public playCorrect(isFever: boolean) {
    if (isFever) {
      this.playTone(659.25, 0.09, 'triangle', 0.14, 0);
      this.playTone(880, 0.11, 'triangle', 0.15, 0.07);
      this.playTone(1174.66, 0.18, 'sine', 0.16, 0.14);
    } else {
      this.playTone(587.33, 0.09, 'triangle', 0.13, 0);
      this.playTone(880, 0.16, 'sine', 0.14, 0.08);
    }
  }

  public playFeverActivated() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.16, 'sawtooth', 0.09, i * 0.07);
      this.playTone(n * 1.5, 0.16, 'triangle', 0.07, i * 0.07);
    });
  }

  public playWrongSiren() {
    this.playTone(340, 0.16, 'sawtooth', 0.11, 0, 220);
    this.playTone(260, 0.22, 'sawtooth', 0.11, 0.15, 165);
  }

  public playBusted() {
    this.playTone(440, 0.18, 'sawtooth', 0.13, 0, 310);
    this.playTone(310, 0.22, 'sawtooth', 0.13, 0.18, 195);
    this.playTone(155, 0.45, 'square', 0.12, 0.36, 75);
  }

  public playCashPickup() {
    this.playTone(987.77, 0.07, 'sine', 0.11, 0);
    this.playTone(1318.51, 0.12, 'triangle', 0.12, 0.06);
  }

  public playGateLocked() {
    this.playTone(220, 0.12, 'square', 0.08, 0);
    this.playTone(185, 0.16, 'square', 0.08, 0.1);
  }

  public playNitroBoost() {
    this.playTone(140, 0.28, 'sawtooth', 0.1, 0, 520);
    this.playTone(280, 0.32, 'triangle', 0.08, 0.04, 760);
  }

  public playHazardHit() {
    this.playTone(170, 0.18, 'sawtooth', 0.14, 0, 75);
    this.playTone(115, 0.24, 'square', 0.1, 0.05, 55);
  }

  public playGateSmash() {
    this.playTone(180, 0.25, 'sawtooth', 0.14, 0, 620);
    this.playTone(110, 0.35, 'square', 0.12, 0.06, 55);
    this.playTone(660, 0.3, 'triangle', 0.14, 0.16, 1180);
  }

  public playMissionPassed() {
    const fanfare = [
      { f: 440, d: 0.11, t: 0 },
      { f: 554.37, d: 0.11, t: 0.1 },
      { f: 659.25, d: 0.12, t: 0.2 },
      { f: 880, d: 0.35, t: 0.31 },
      { f: 1108.73, d: 0.38, t: 0.44 },
    ];
    fanfare.forEach((n) => {
      this.playTone(n.f, n.d, 'triangle', 0.15, n.t);
      this.playTone(n.f * 0.5, n.d, 'sine', 0.1, n.t);
    });
  }

  public playSideHustlePortal() {
    this.playTone(330, 0.12, 'sine', 0.12, 0, 660);
    this.playTone(495, 0.18, 'triangle', 0.12, 0.08, 990);
  }

  public playSideHustleWin() {
    this.playTone(587.33, 0.09, 'triangle', 0.15, 0);
    this.playTone(783.99, 0.11, 'triangle', 0.15, 0.07);
    this.playTone(1174.66, 0.2, 'sine', 0.16, 0.14);
    this.playTone(1567.98, 0.28, 'sine', 0.14, 0.24);
  }

  public playDisasterExplosion() {
    this.playTone(180, 0.28, 'sawtooth', 0.16, 0, 52);
    this.playTone(125, 0.36, 'square', 0.14, 0.06, 42);
    this.playTone(290, 0.25, 'sawtooth', 0.12, 0.18, 95);
  }
}

export const soundEngine = new ArcadeSoundEngine();
