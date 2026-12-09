'use client';
// Spec §22 — synthesized audio (no asset downloads): choir-ish pad, glass chimes, swells, sub-bass hits.

class Audio {
  private ctx?: AudioContext;
  private master?: GainNode;
  private pad?: { stop: () => void };
  muted = false;

  private ensure() {
    if (typeof window === 'undefined') return undefined;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return undefined;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.1);
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, delay = 0, detune = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  /** Glass chime; pitch 0.5 (warm, gold) … 2 (bright, lithium). */
  chime(pitch = 1) {
    const f = 880 * pitch;
    this.tone(f, 1.6, 'sine', 0.12);
    this.tone(f * 2.76, 0.9, 'sine', 0.04, 0.005);
    this.tone(f * 5.4, 0.4, 'sine', 0.015, 0.01);
  }

  click() { this.tone(2200, 0.05, 'square', 0.02); }
  whoosh() { this.tone(180, 0.5, 'sine', 0.03); this.tone(360, 0.4, 'triangle', 0.015, 0.05); }

  /** Rising harmonic swell (ethical) or dissonant undertone (high risk). */
  swell(clean: boolean) {
    const base = clean ? 261.6 : 233.1;
    const intervals = clean ? [1, 1.25, 1.5, 2] : [1, 1.059, 1.414];
    intervals.forEach((r, i) => this.tone(base * r, 2.2, 'sine', 0.05, i * 0.08));
  }

  thud() {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(32, t + 0.8);
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 1.3);
    // cracking stone: filtered noise burst
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    const n = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1800;
    const ng = ctx.createGain();
    ng.gain.value = 0.12;
    n.buffer = buf;
    n.connect(f).connect(ng).connect(this.master);
    n.start(t + 0.05);
  }

  /** Final chord: major for clean chains, minor for dirty. */
  chord(major: boolean) {
    const root = 196;
    const third = major ? 1.26 : 1.189;
    [1, third, 1.498, 2, 2 * third].forEach((r, i) => this.tone(root * r, 4, 'sine', 0.06, i * 0.12));
  }

  /** Ambient: low pad + ocean drone. */
  startAmbient() {
    const ctx = this.ensure();
    if (!ctx || !this.master || this.pad) return;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 4);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 700;
    const oscs = [65.4, 98, 130.8, 196.0, 246.9].map((f, i) => {
      const o = ctx.createOscillator();
      o.type = i < 2 ? 'sine' : 'triangle';
      o.frequency.value = f;
      o.detune.value = (i - 2) * 4;
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 0.05 + i * 0.03;
      lg.gain.value = 3;
      lfo.connect(lg).connect(o.detune);
      lfo.start();
      o.connect(lp);
      o.start();
      return [o, lfo];
    });
    lp.connect(g).connect(this.master);
    this.pad = { stop: () => { oscs.flat().forEach((o) => o.stop()); } };
  }
}

export const audio = new Audio();
