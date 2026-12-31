/**
 * 100% Procedural Web Audio API Synthesizer for Pocket Collapse 250.
 * Zero audio files required. Controlled solely by the disguised top-corner brass screw mute switch.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  // Sustained throw tension oscillator refs
  private tensionOsc: OscillatorNode | null = null;
  private tensionSub: OscillatorNode | null = null;
  private tensionGain: GainNode | null = null;
  private tensionFilter: BiquadFilterNode | null = null;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(nextMuted ? 0 : 0.72, this.ctx.currentTime, 0.015);
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 1.6;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private getReady(): { ctx: AudioContext; out: GainNode; noise: AudioBuffer } | null {
    this.unlock();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return null;
    return { ctx: this.ctx, out: this.masterGain, noise: this.noiseBuffer };
  }

  /** 1. Heavy mechanical bill acceptor zrrrpt-clunk */
  public playBillInsert(): void {
    const r = this.getReady();
    if (!r) return;
    const { ctx, out, noise } = r;
    const now = ctx.currentTime;

    // Two-stage motorized paper roller whir
    const stages = [
      { start: 0, dur: 0.24, freq: 115 },
      { start: 0.29, dur: 0.28, freq: 142 },
    ];
    stages.forEach((s) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(s.freq, now + s.start);
      osc.frequency.linearRampToValueAtTime(s.freq * 1.18, now + s.start + s.dur);
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 340;
      filt.Q.value = 2.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + s.start);
      g.gain.linearRampToValueAtTime(0.22, now + s.start + 0.03);
      g.gain.setValueAtTime(0.18, now + s.start + s.dur - 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + s.start + s.dur);
      osc.connect(filt).connect(g).connect(out);
      osc.start(now + s.start);
      osc.stop(now + s.start + s.dur + 0.02);

      // Paper friction hiss
      const n = ctx.createBufferSource();
      n.buffer = noise;
      const nf = ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.frequency.value = 2400;
      nf.Q.value = 1.4;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now + s.start);
      ng.gain.linearRampToValueAtTime(0.08, now + s.start + 0.04);
      ng.gain.exponentialRampToValueAtTime(0.001, now + s.start + s.dur);
      n.connect(nf).connect(ng).connect(out);
      n.start(now + s.start);
      n.stop(now + s.start + s.dur + 0.02);
    });

    // Solenoid clunk latch
    const clunk = ctx.createOscillator();
    clunk.type = 'triangle';
    clunk.frequency.setValueAtTime(160, now + 0.56);
    clunk.frequency.exponentialRampToValueAtTime(42, now + 0.68);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.38, now + 0.56);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    clunk.connect(cg).connect(out);
    clunk.start(now + 0.56);
    clunk.stop(now + 0.74);
  }

  /** 2. CRT degauss thump/coil ring */
  public playDegauss(): void {
    const r = this.getReady();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.45);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  /** 3. Mechanical reel flap tick */
  public playReelTick(reelIndex = 0): void {
    const r = this.getReady();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(210 + reelIndex * 35, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.025);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  /** 4. Heavy cylindrical reel drum stop thud */
  public playReelStop(reelIndex: number): void {
    const r = this.getReady();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const base = 128 + reelIndex * 18;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.14);

    // Metallic pawl click
    const click = ctx.createOscillator();
    click.type = 'square';
    click.frequency.setValueAtTime(1180 + reelIndex * 220, now);
    click.frequency.exponentialRampToValueAtTime(420, now + 0.03);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.09, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    click.connect(cg).connect(out);
    click.start(now);
    click.stop(now + 0.04);
  }

  /** 5. Rigged fake-euphoria bonus chime */
  public playRiggedBonusFanfare(): void {
    const r = this.getReady();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const t = now + i * 0.075;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const ov = ctx.createOscillator();
      ov.type = 'sine';
      ov.frequency.setValueAtTime(freq * 2, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.19, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(g).connect(out);
      ov.connect(g).connect(out);
      osc.start(t);
      ov.start(t);
      osc.stop(t + 0.36);
      ov.stop(t + 0.36);
    });
  }

  /** 6. Arcade microswitch click */
  public playButtonPress(heavy = false): void {
    const r = this.getReady();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(heavy ? 185 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.055);
    const g = ctx.createGain();
    g.gain.setValueAtTime(heavy ? 0.2 : 0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  /** 7. Start rising throw tension drone */
  public startThrowTension(): void {
    this.stopThrowTension();
    const r = this.getReady();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(72, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.Q.value = 3.5;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.08);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(g).connect(out);
    osc.start(now);
    sub.start(now);

    this.tensionOsc = osc;
    this.tensionSub = sub;
    this.tensionFilter = filter;
    this.tensionGain = g;
  }

  public updateThrowTension(charge01: number): void {
    if (!this.ctx || !this.tensionOsc || !this.tensionSub || !this.tensionFilter || !this.tensionGain) return;
    const c = Math.max(0, Math.min(1, charge01));
    const now = this.ctx.currentTime;
    this.tensionOsc.frequency.setTargetAtTime(145 + c * 520, now, 0.03);
    this.tensionSub.frequency.setTargetAtTime(72 + c * 105, now, 0.03);
    this.tensionFilter.frequency.setTargetAtTime(420 + c * 2200, now, 0.03);
    this.tensionGain.gain.setTargetAtTime(0.14 + c * 0.14, now, 0.03);
  }

  public stopThrowTension(): void {
    const ctx = this.ctx;
    if (this.tensionGain && ctx) {
      try {
        this.tensionGain.gain.cancelScheduledValues(ctx.currentTime);
        this.tensionGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.015);
      } catch {
        // Ignore teardown race
      }
    }
    const osc = this.tensionOsc;
    const sub = this.tensionSub;
    this.tensionOsc = null;
    this.tensionSub = null;
    this.tensionFilter = null;
    this.tensionGain = null;
    if (osc && ctx) {
      try {
        osc.stop(ctx.currentTime + 0.05);
      } catch {
        // Already stopped
      }
    }
    if (sub && ctx) {
      try {
        sub.stop(ctx.currentTime + 0.05);
      } catch {
        // Already stopped
      }
    }
  }

  /** 8. Heavy charging footstep thud */
  public playFootstep(intensity = 0.5): void {
    const r = this.getReady();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(86 + intensity * 18, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16 + intensity * 0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  /** 9. Pump fake whoosh */
  public playPumpFakeWhoosh(): void {
    const r = this.getReady();
    if (!r) return;
    const { ctx, out, noise } = r;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(280, now);
    f.frequency.exponentialRampToValueAtTime(1400, now + 0.12);
    f.frequency.exponentialRampToValueAtTime(320, now + 0.26);
    f.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    src.connect(f).connect(g).connect(out);
    src.start(now);
    src.stop(now + 0.3);
  }

  /** 10. Pathetic underthrow wobble */
  public playUnderthrowWobble(): void {
    const r = this.getReady();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.75);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 9.5;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 26;
    lfo.connect(lfoGain).connect(osc.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    osc.connect(g).connect(out);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.82);
    lfo.stop(now + 0.82);
  }

  /** 11. Sub-bass concussion punch + slap + glass crack + brief tinnitus ring */
  public playKnockoutImpact(): void {
    this.stopThrowTension();
    const r = this.getReady();
    if (!r) return;
    const { ctx, out, noise } = r;
    const now = ctx.currentTime;

    // Massive sub-bass boom
    const boom = ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(150, now);
    boom.frequency.exponentialRampToValueAtTime(28, now + 0.42);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.68, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    boom.connect(bg).connect(out);
    boom.start(now);
    boom.stop(now + 0.48);

    // Meat-slap crunch noise burst
    const slap = ctx.createBufferSource();
    slap.buffer = noise;
    const sf = ctx.createBiquadFilter();
    sf.type = 'lowpass';
    sf.frequency.setValueAtTime(3200, now);
    sf.frequency.exponentialRampToValueAtTime(260, now + 0.19);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.55, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    slap.connect(sf).connect(sg).connect(out);
    slap.start(now);
    slap.stop(now + 0.24);

    // Cracked CRT glass high shard pings
    const shard = ctx.createBufferSource();
    shard.buffer = noise;
    const hf = ctx.createBiquadFilter();
    hf.type = 'highpass';
    hf.frequency.value = 3400;
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.32, now + 0.01);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    shard.connect(hf).connect(hg).connect(out);
    shard.start(now + 0.01);
    shard.stop(now + 0.18);

    // Subtle cartoonish ringing
    const ring = ctx.createOscillator();
    ring.type = 'sine';
    ring.frequency.value = 2850;
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.001, now + 0.05);
    rg.gain.linearRampToValueAtTime(0.045, now + 0.12);
    rg.gain.exponentialRampToValueAtTime(0.0005, now + 0.78);
    ring.connect(rg).connect(out);
    ring.start(now + 0.05);
    ring.stop(now + 0.8);
  }

  /** 12. Obnoxious upbeat 8-note casino jackpot melody for $0.00 payout */
  public playZeroPayoutFanfare(): void {
    const r = this.getReady();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const melody = [523.25, 659.25, 783.99, 659.25, 1046.5, 987.77, 1046.5, 1318.5];
    melody.forEach((freq, i) => {
      const t = now + i * 0.088;
      const osc = ctx.createOscillator();
      osc.type = i === 7 ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const bell = ctx.createOscillator();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(freq * 3, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(i === 7 ? 0.18 : 0.15, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + (i === 7 ? 0.42 : 0.18));
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.04, t);
      bg.gain.exponentialRampToValueAtTime(0.0008, t + 0.16);
      osc.connect(g).connect(out);
      bell.connect(bg).connect(out);
      osc.start(t);
      bell.start(t);
      osc.stop(t + 0.45);
      bell.stop(t + 0.2);
    });
  }

  /** 13. Thermal dot-matrix receipt stepper print sound */
  public playReceiptPrint(): void {
    const r = this.getReady();
    if (!r) return;
    const { ctx, out, noise } = r;
    const now = ctx.currentTime;
    const lines = 11;
    for (let i = 0; i < lines; i++) {
      const t = now + i * 0.055;
      const n = ctx.createBufferSource();
      n.buffer = noise;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 3200 + (i % 3) * 450;
      f.Q.value = 4.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.075, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.036);
      n.connect(f).connect(g).connect(out);
      n.start(t);
      n.stop(t + 0.04);
    }
  }

  /** 14. Receipt paper rip */
  public playReceiptTear(): void {
    const r = this.getReady();
    if (!r) return;
    const { ctx, out, noise } = r;
    const now = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(1800, now);
    f.frequency.exponentialRampToValueAtTime(4200, now + 0.16);
    f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    n.connect(f).connect(g).connect(out);
    n.start(now);
    n.stop(now + 0.22);
  }

  /** 15. MUTE ED angry buzzing backfire (gets louder/harsher per press) */
  public playMuteEdBackfire(level: number): void {
    const r = this.getReady();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const base = 165 + Math.min(level, 6) * 28;
    [base, base * 1.49].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.85, now + 0.34);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16 + Math.min(level, 4) * 0.02, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.4);
    });
  }

  /** 16. BTC siren alarm + breach static burst */
  public playBtcAlarm(): void {
    const r = this.getReady();
    if (!r) return;
    const { ctx, out, noise } = r;
    const now = ctx.currentTime;

    // Two-tone emergency klaxon
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.19;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(i % 2 === 0 ? 740 : 520, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.18);
    }

    // Green CCTV static tear
    const s = ctx.createBufferSource();
    s.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    s.connect(f).connect(g).connect(out);
    s.start(now);
    s.stop(now + 0.58);
  }

  /** 17. Subtle relay click when 7th place pot ticks up $0.01 */
  public playPennyTick(): void {
    const r = this.getReady();
    if (!r) return;
    if (this.ctx?.state !== 'running') return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1680, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.035, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.045);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}

export const soundEngine = new SoundEngine();
