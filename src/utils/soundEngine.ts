export type ZakaFmStation = 'off' | 'zimdancehall' | 'amapiano';

class ArcadeSoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  // Continuous driving & ambient soundscape nodes
  private drivingActive: boolean = false;
  private rainActive: boolean = false;
  private zakaFmStation: ZakaFmStation = 'off';

  private masterBus: GainNode | null = null;
  private engineOscMain: OscillatorNode | null = null;
  private engineOscSub: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  private tireSource: AudioBufferSourceNode | null = null;
  private tireFilter: BiquadFilterNode | null = null;
  private tireGain: GainNode | null = null;

  private rainSource: AudioBufferSourceNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private birdTimerId: number | null = null;
  private thunderTimerId: number | null = null;
  private radioTimerId: number | null = null;
  private radioStep: number = 0;

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterBus && this.ctx) {
      this.masterBus.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.04);
    }
    if (muted) {
      this.stopTimers();
    } else if (this.drivingActive) {
      this.ensureAmbientTimers();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isZakaFMPlaying(): boolean {
    return this.zakaFmStation !== 'off';
  }

  public getZakaFMStation(): ZakaFmStation {
    return this.zakaFmStation;
  }

  public isRainActive(): boolean {
    return this.rainActive;
  }

  private ensureContext(allowWhenMuted = false): AudioContext | null {
    if ((!allowWhenMuted && this.muted) || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterBus = this.ctx.createGain();
      this.masterBus.gain.value = this.muted ? 0 : 1;
      this.masterBus.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      // Smooth warm brown/pink noise without harsh high-frequency hiss
      lastOut = (lastOut + 0.045 * white) / 1.045;
      data[i] = Math.max(-1, Math.min(1, lastOut * 3.4));
    }
    this.noiseBuffer = buf;
    return buf;
  }

  public unlock() {
    this.ensureContext(true);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume: number = 0.14,
    delay: number = 0,
    slideToFreq?: number,
    lowpassHz?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterBus) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideToFreq), now + duration);
    }
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(0.025, duration - 0.01));
    gain.gain.linearRampToValueAtTime(0, now + duration);

    if (lowpassHz) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(lowpassHz, now);
      lp.Q.setValueAtTime(0.7, now);
      osc.connect(lp);
      lp.connect(gain);
      osc.onended = () => {
        osc.disconnect();
        lp.disconnect();
        gain.disconnect();
      };
    } else {
      osc.connect(gain);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    }

    gain.connect(this.masterBus);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // =====================================================================
  // CONTINUOUS DRIVING & ZIMBABWEAN SOUNDSCAPE SYNTHESIS
  // =====================================================================
  public startDrivingAudio() {
    this.drivingActive = true;
    const ctx = this.ensureContext(true);
    if (!ctx || !this.masterBus) return;

    if (!this.engineOscMain) {
      const now = ctx.currentTime;
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.setValueAtTime(135, now);
      engineFilter.Q.setValueAtTime(0.7, now);

      const engineGain = ctx.createGain();
      engineGain.gain.setValueAtTime(0, now);

      const oscMain = ctx.createOscillator();
      oscMain.type = 'sawtooth';
      oscMain.frequency.setValueAtTime(42, now);

      const oscSub = ctx.createOscillator();
      oscSub.type = 'triangle';
      oscSub.frequency.setValueAtTime(21, now);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.75, now);

      oscMain.connect(engineFilter);
      oscSub.connect(subGain);
      subGain.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(this.masterBus);

      oscMain.start(now);
      oscSub.start(now);

      this.engineOscMain = oscMain;
      this.engineOscSub = oscSub;
      this.engineFilter = engineFilter;
      this.engineGain = engineGain;
    }

    if (!this.tireSource) {
      const now = ctx.currentTime;
      const buf = this.getNoiseBuffer(ctx);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      // Warm sub-200 Hz low-pass road hum (no high-frequency tire whine)
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(145, now);
      filter.Q.setValueAtTime(0.65, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterBus);
      src.start(now);

      this.tireSource = src;
      this.tireFilter = filter;
      this.tireGain = gain;
    }

    if (!this.rainSource) {
      const now = ctx.currentTime;
      const buf = this.getNoiseBuffer(ctx);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(820, now);
      filter.Q.setValueAtTime(0.55, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterBus);
      src.start(now);

      this.rainSource = src;
      this.rainFilter = filter;
      this.rainGain = gain;
    }

    this.ensureAmbientTimers();
  }

  public updateDrivingAudio(
    speedKmh: number,
    braking: boolean,
    nitroOn: boolean,
    isRaining: boolean
  ) {
    if (!this.drivingActive) return;
    if (this.rainActive !== isRaining) {
      this.setWeather(isRaining ? 'rain' : 'dry');
    }

    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const speedNorm = Math.max(0, Math.min(1.5, speedKmh / 140));

    // Low-RPM diesel/petrol rumble strictly < 220 Hz with warm low-pass filter
    if (this.engineOscMain && this.engineOscSub && this.engineFilter && this.engineGain) {
      const baseHz = Math.min(
        92,
        nitroOn ? 82 : braking ? 28 + speedNorm * 14 : 36 + speedNorm * 34
      );
      const cutoffHz = Math.min(
        205,
        nitroOn ? 200 : braking ? 98 + speedNorm * 28 : 115 + speedNorm * 58
      );
      this.engineOscMain.frequency.setTargetAtTime(baseHz, now, 0.08);
      this.engineOscSub.frequency.setTargetAtTime(baseHz * 0.5, now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(cutoffHz, now, 0.09);
      const targetGain =
        speedKmh < 2
          ? 0.028
          : nitroOn
          ? 0.068
          : braking
          ? 0.056 + speedNorm * 0.01
          : 0.048 + speedNorm * 0.012;
      this.engineGain.gain.setTargetAtTime(targetGain, now, 0.09);
    }

    // Warm asphalt road hum strictly < 210 Hz (zero high-pitched whine)
    if (this.tireFilter && this.tireGain) {
      const tireHz = Math.min(205, (isRaining ? 145 : 120) + speedNorm * 52);
      const tireVol =
        speedKmh < 3 ? 0 : (isRaining ? 0.045 : 0.032) * Math.min(1.15, speedNorm);
      this.tireFilter.frequency.setTargetAtTime(tireHz, now, 0.12);
      this.tireGain.gain.setTargetAtTime(tireVol, now, 0.12);
    }

    // Soft filtered rain patter intensity
    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(isRaining ? 0.052 : 0, now, 0.28);
    }
  }

  public setWeather(mode: 'dry' | 'rain') {
    this.rainActive = mode === 'rain';
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(this.rainActive ? 0.052 : 0, this.ctx.currentTime, 0.28);
    }
    if (this.drivingActive && !this.muted) {
      this.ensureAmbientTimers();
      if (this.rainActive) {
        this.playThunderRumble();
      }
    }
  }

  public setZakaFMStation(station: ZakaFmStation): ZakaFmStation {
    this.zakaFmStation = station;
    if (this.radioTimerId !== null) {
      window.clearInterval(this.radioTimerId);
      this.radioTimerId = null;
    }
    if (station !== 'off') {
      this.unlock();
      this.radioStep = 0;
      this.startZakaFMScheduler();
    }
    return this.zakaFmStation;
  }

  public cycleZakaFMStation(): ZakaFmStation {
    const order: ZakaFmStation[] = ['off', 'zimdancehall', 'amapiano'];
    const idx = order.indexOf(this.zakaFmStation);
    const next = order[(idx + 1) % order.length];
    return this.setZakaFMStation(next);
  }

  public setZakaFM(enabled: boolean): boolean {
    this.setZakaFMStation(enabled ? 'zimdancehall' : 'off');
    return this.isZakaFMPlaying();
  }

  public toggleZakaFM(): boolean {
    this.cycleZakaFMStation();
    return this.isZakaFMPlaying();
  }

  private ensureAmbientTimers() {
    if (this.muted) return;

    if (this.birdTimerId === null) {
      this.birdTimerId = window.setInterval(() => {
        if (!this.drivingActive || this.muted || this.rainActive) return;
        this.playBushveldBirdsong();
      }, 4800);
    }

    if (this.thunderTimerId === null) {
      this.thunderTimerId = window.setInterval(() => {
        if (!this.drivingActive || this.muted || !this.rainActive) return;
        if (Math.random() < 0.55) this.playThunderRumble();
      }, 6500);
    }

    if (this.zakaFmStation !== 'off' && this.radioTimerId === null) {
      this.startZakaFMScheduler();
    }
  }

  private stopTimers() {
    if (this.birdTimerId !== null) {
      window.clearInterval(this.birdTimerId);
      this.birdTimerId = null;
    }
    if (this.thunderTimerId !== null) {
      window.clearInterval(this.thunderTimerId);
      this.thunderTimerId = null;
    }
    if (this.radioTimerId !== null) {
      window.clearInterval(this.radioTimerId);
      this.radioTimerId = null;
    }
  }

  public stopDrivingAudio() {
    this.drivingActive = false;
    this.stopTimers();
    this.zakaFmStation = 'off';

    const cleanupNode = (node: { stop?: () => void; disconnect: () => void } | null) => {
      if (!node) return;
      try {
        node.stop?.();
      } catch {
        // already stopped
      }
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    };

    cleanupNode(this.engineOscMain);
    cleanupNode(this.engineOscSub);
    cleanupNode(this.engineFilter);
    cleanupNode(this.engineGain);
    cleanupNode(this.tireSource);
    cleanupNode(this.tireFilter);
    cleanupNode(this.tireGain);
    cleanupNode(this.rainSource);
    cleanupNode(this.rainFilter);
    cleanupNode(this.rainGain);

    this.engineOscMain = null;
    this.engineOscSub = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.tireSource = null;
    this.tireFilter = null;
    this.tireGain = null;
    this.rainSource = null;
    this.rainFilter = null;
    this.rainGain = null;
  }

  private playBushveldBirdsong() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterBus) return;
    // Soft, band-pass filtered short chirps (gain <= 0.022) that fully silence to gain = 0 between chirps
    const base = 980 + Math.random() * 260;
    const phrases = [
      [0, 0.14],
      [0, 0.12, 0.28],
    ][Math.floor(Math.random() * 2)];

    phrases.forEach((offset, idx) => {
      const start = ctx.currentTime + offset;
      const dur = 0.075;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const fStart = base * (idx % 2 === 0 ? 1 : 1.12);
      const fEnd = fStart * (idx % 2 === 0 ? 1.14 : 0.9);
      osc.frequency.setValueAtTime(fStart, start);
      osc.frequency.exponentialRampToValueAtTime(fEnd, start + dur);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150, start);
      bp.Q.setValueAtTime(1.6, start);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(0.022, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0005, start + dur - 0.01);
      g.gain.linearRampToValueAtTime(0, start + dur);

      osc.connect(bp);
      bp.connect(g);
      g.connect(this.masterBus!);
      osc.onended = () => {
        osc.disconnect();
        bp.disconnect();
        g.disconnect();
      };
      osc.start(start);
      osc.stop(start + dur + 0.015);
    });
  }

  private playThunderRumble() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterBus) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(130, now);
    lp.frequency.exponentialRampToValueAtTime(45, now + 2.2);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.16);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.35);
    g.gain.linearRampToValueAtTime(0, now + 2.4);

    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterBus);
    src.onended = () => {
      src.disconnect();
      lp.disconnect();
      g.disconnect();
    };
    src.start(now);
    src.stop(now + 2.45);
  }

  private playFilteredNoiseHit(
    centerHz: number,
    qVal: number,
    duration: number,
    volume: number,
    filterType: BiquadFilterType = 'bandpass'
  ) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterBus) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(centerHz, now);
    flt.Q.setValueAtTime(qVal, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(0.015, duration - 0.008));
    g.gain.linearRampToValueAtTime(0, now + duration);

    src.connect(flt);
    flt.connect(g);
    g.connect(this.masterBus);
    src.onended = () => {
      src.disconnect();
      flt.disconnect();
      g.disconnect();
    };
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  private playLogDrum(targetHz: number, volume = 0.13) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterBus) return;
    const now = ctx.currentTime;

    // Classic Amapiano resonant pitch-bending log drum (sine body + warm triangle knock)
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(targetHz * 2.35, now);
    osc.frequency.exponentialRampToValueAtTime(targetHz, now + 0.055);
    osc.frequency.exponentialRampToValueAtTime(Math.max(42, targetHz * 0.86), now + 0.28);

    const knock = ctx.createOscillator();
    knock.type = 'triangle';
    knock.frequency.setValueAtTime(targetHz * 2.8, now);
    knock.frequency.exponentialRampToValueAtTime(targetHz * 1.05, now + 0.045);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(360, now);
    lp.Q.setValueAtTime(2.2, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    g.gain.linearRampToValueAtTime(0, now + 0.32);

    const kg = ctx.createGain();
    kg.gain.setValueAtTime(volume * 0.4, now);
    kg.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    kg.gain.linearRampToValueAtTime(0, now + 0.07);

    osc.connect(lp);
    knock.connect(kg);
    kg.connect(lp);
    lp.connect(g);
    g.connect(this.masterBus);

    osc.onended = () => {
      osc.disconnect();
      knock.disconnect();
      kg.disconnect();
      lp.disconnect();
      g.disconnect();
    };

    osc.start(now);
    knock.start(now);
    osc.stop(now + 0.34);
    knock.stop(now + 0.09);
  }

  private startZakaFMScheduler() {
    if (this.radioTimerId !== null || this.zakaFmStation === 'off') return;

    if (this.zakaFmStation === 'zimdancehall') {
      // ~100 BPM Zimdancehall Riddim (16th-note step = 150ms)
      const subBassRoots = [73.42, 73.42, 87.31, 65.41]; // D2 -> F2 -> C2
      const skankChord = [146.83, 174.61, 220.0]; // Warm low-mid Dm skank (filtered)

      this.radioTimerId = window.setInterval(() => {
        if (this.zakaFmStation !== 'zimdancehall' || this.muted) return;
        const barIdx = Math.floor(this.radioStep / 16) % subBassRoots.length;
        const step = this.radioStep % 16;
        this.radioStep++;

        // Kick & Sub-Bass Drop
        if (step === 0 || step === 6 || step === 8 || step === 14) {
          this.playTone(112, 0.14, 'sine', 0.1, 0, 44, 240);
        }
        if (step === 0 || step === 10) {
          const root = subBassRoots[barIdx];
          this.playTone(root * 1.35, 0.34, 'sine', 0.095, 0, root, 220);
        }

        // Syncopated offbeat warm brass/synth skank chords on the "and" beats (2, 6, 10, 14)
        if (step % 4 === 2) {
          skankChord.forEach((f) => {
            this.playTone(f, 0.095, 'triangle', 0.026, 0, undefined, 780);
            this.playTone(f * 1.5, 0.085, 'sine', 0.015, 0, undefined, 780);
          });
        }

        // Warm rimshot bounce + soft shaker hat ticks (zero piercing high-frequency hiss)
        if (step === 4 || step === 12) {
          this.playTone(320, 0.045, 'triangle', 0.055, 0, 165, 650);
          this.playFilteredNoiseHit(1350, 1.2, 0.055, 0.035, 'bandpass');
        }
        if (step % 2 === 1) {
          this.playFilteredNoiseHit(1950, 1.1, 0.028, 0.018, 'bandpass');
        }
      }, 150);
    } else if (this.zakaFmStation === 'amapiano') {
      // ~113 BPM Amapiano Groove (16th-note step = 132ms)
      const logPattern: Record<number, number> = {
        0: 65.41,
        3: 77.78,
        6: 65.41,
        10: 98.0,
        12: 77.78,
        14: 87.31,
      };
      const rhodesProgression = [
        [196.0, 233.08, 293.66, 349.23], // Warm Gm7
        [174.61, 220.0, 261.63, 329.63], // Warm Fmaj7
      ];

      this.radioTimerId = window.setInterval(() => {
        if (this.zakaFmStation !== 'amapiano' || this.muted) return;
        const barIdx = Math.floor(this.radioStep / 16) % rhodesProgression.length;
        const step = this.radioStep % 16;
        this.radioStep++;

        // Four-on-the-floor deep kick pulse
        if (step % 4 === 0) {
          this.playTone(102, 0.13, 'sine', 0.085, 0, 46, 220);
        }

        // Crisp yet warm Amapiano shakers
        const shakerVol = step % 4 === 2 ? 0.024 : step % 2 === 0 ? 0.016 : 0.01;
        this.playFilteredNoiseHit(2100, 1.25, 0.036, shakerVol, 'bandpass');

        // Resonant pitch-bending log-drum basslines
        const logHz = logPattern[step];
        if (logHz) {
          this.playLogDrum(logHz, 0.115);
        }

        // Warm Rhodes-style chord stabs (filtered below 850 Hz)
        if (step === 0 || step === 10) {
          const chord = rhodesProgression[barIdx];
          chord.forEach((f) => {
            this.playTone(f, 0.36, 'sine', 0.026, 0, undefined, 820);
            this.playTone(f, 0.24, 'triangle', 0.01, 0, undefined, 760);
          });
        }
      }, 132);
    }
  }

  // =====================================================================
  // EXISTING ARCADE / QUIZ / HUSTLE SOUND EFFECTS (PRESERVED)
  // =====================================================================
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
    // Warm turbo boost surge + low-mid air whoosh (zero high-pitched whistle)
    this.playTone(115, 0.32, 'sawtooth', 0.085, 0, 290, 620);
    this.playFilteredNoiseHit(520, 0.7, 0.34, 0.095, 'lowpass');
  }

  public playBrakeDecel() {
    // Subtle low-frequency engine-braking downshift rumble strictly < 185 Hz
    this.playTone(74, 0.28, 'triangle', 0.068, 0, 34, 165);
    this.playFilteredNoiseHit(155, 0.85, 0.22, 0.042, 'lowpass');
  }

  public playHazardHit() {
    // Dual-tone pickup horn honk + deep collision thud
    this.playTone(392, 0.16, 'sawtooth', 0.085, 0, undefined, 950);
    this.playTone(493.88, 0.16, 'sawtooth', 0.075, 0, undefined, 950);
    this.playTone(150, 0.22, 'triangle', 0.16, 0.02, 48);
    this.playFilteredNoiseHit(240, 1.0, 0.18, 0.12, 'lowpass');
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
