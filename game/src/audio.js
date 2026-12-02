// Sunset Apex — sound. One clear job: WebAudio-synthesised engine,
// skids, beeps and fanfare. No audio files; everything is oscillators.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.skidSource = null;
    this.skidGain = null;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        this.ctx = new Ctx();
        this.engineOsc = this.ctx.createOscillator();
        this.engineOsc.type = 'sawtooth';
        this.engineOsc.frequency.value = 60;
        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.value = 0;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 900;
        this.engineOsc.connect(filter);
        filter.connect(this.engineGain);
        this.engineGain.connect(this.ctx.destination);
        this.engineOsc.start();
        // Skid: looped filtered noise.
        const len = this.ctx.sampleRate;
        const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
        this.skidSource = this.ctx.createBufferSource();
        this.skidSource.buffer = buffer;
        this.skidSource.loop = true;
        const band = this.ctx.createBiquadFilter();
        band.type = 'bandpass';
        band.frequency.value = 1400;
        band.Q.value = 1.2;
        this.skidGain = this.ctx.createGain();
        this.skidGain.gain.value = 0;
        this.skidSource.connect(band);
        band.connect(this.skidGain);
        this.skidGain.connect(this.ctx.destination);
        this.skidSource.start();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch { /* sound is optional; the game plays on without it */ }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.engineGain) this.engineGain.gain.value = 0;
    if (this.skidGain) this.skidGain.gain.value = 0;
    return this.muted;
  }

  engine(speedRatio, drifting) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(55 + speedRatio * 190, now, 0.08);
    this.engineGain.gain.setTargetAtTime(0.05 + speedRatio * 0.05, now, 0.1);
    this.skidGain.gain.setTargetAtTime(drifting ? 0.09 : 0, now, 0.05);
  }

  beep(freq, seconds, when = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime + when;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + seconds + 0.02);
    } catch { /* ignore */ }
  }

  countdownTick(final) {
    this.beep(final ? 880 : 440, final ? 0.5 : 0.18);
  }

  fanfare() {
    [523, 659, 784, 1046].forEach((freq, i) => this.beep(freq, 0.35, i * 0.16));
  }
}
