// WebAudio synth only — no files, no network: engine hum pitched with
// speed, sail flutter when you luff, countdown beeps, item chime, boost
// whoosh, drift squeal, bump thud, lightning crack and a finish fanfare.

export class SenjaAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
  }
  ensure() {
    if (this.ctx || typeof AudioContext === "undefined") return;
    try {
      this.ctx = new AudioContext();
      this.engineOsc = this.ctx.createOscillator();
      this.engineGain = this.ctx.createGain();
      this.engineOsc.type = "sawtooth";
      this.engineOsc.frequency.value = 55;
      this.engineGain.gain.value = 0;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 420;
      this.engineOsc.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
      this.engineOsc.start();
    } catch { this.ctx = null; }
  }
  setEngine(speedRatio, boosting) {
    if (!this.ctx || !this.engineOsc) return;
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(52 + speedRatio * 118 + (boosting ? 26 : 0), t, 0.08);
    this.engineGain.gain.setTargetAtTime(this.muted ? 0 : 0.018 + speedRatio * 0.03, t, 0.1);
  }
  tone(freq, dur, type = "sine", gain = 0.08, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
  noise(dur, gain = 0.06, freq = 900) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start(t0);
  }
  countdown(final) { this.tone(final ? 880 : 440, final ? 0.5 : 0.18, "square", 0.05); }
  pickup() { this.tone(740, 0.12, "sine", 0.07); this.tone(1108, 0.18, "sine", 0.07, null, 0.07); }
  boost() { this.noise(0.45, 0.09, 1400); this.tone(220, 0.4, "sawtooth", 0.035, 660); }
  driftTier(tier) { this.tone(520 + tier * 220, 0.14, "triangle", 0.06); }
  bump() { this.tone(90, 0.16, "sine", 0.12, 45); this.noise(0.1, 0.05, 300); }
  spin() { this.tone(600, 0.55, "triangle", 0.07, 140); }
  lightning() { this.noise(0.22, 0.11, 3200); this.tone(1400, 0.2, "square", 0.03, 300); }
  shieldPop() { this.tone(980, 0.2, "sine", 0.07, 520); }
  lap() { this.tone(659, 0.14, "triangle", 0.07); this.tone(988, 0.22, "triangle", 0.07, null, 0.1); }
  windTurn() { this.noise(0.8, 0.07, 700); this.tone(392, 0.3, "triangle", 0.05); this.tone(587, 0.35, "triangle", 0.05, null, 0.16); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.34, "triangle", 0.08, null, i * 0.14)); }
  gull() { this.tone(1500, 0.16, "sine", 0.018, 1100); }
}
