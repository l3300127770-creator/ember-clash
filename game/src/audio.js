// Synthesized sound effects and a light music loop, all WebAudio, no audio
// files. Everything is guarded so the game still runs (silently) where the
// AudioContext is suspended or unavailable, such as a headless browser.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* silent */ }
  }

  _noise(dur, vol, filterFreq) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      filter.Q.value = 0.8;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
    } catch { /* silent */ }
  }

  swing() { this._noise(0.12, 0.25, 1800); }
  hit() {
    this._tone(140, 0.14, 'sine', 0.7, 50);
    this._noise(0.09, 0.5, 900);
  }
  heavyHit() {
    this._tone(90, 0.22, 'sine', 0.9, 35);
    this._noise(0.16, 0.7, 600);
  }
  block() {
    this._tone(2400, 0.07, 'square', 0.16, 1800);
    this._noise(0.05, 0.2, 3500);
  }
  jump() { this._tone(300, 0.12, 'sine', 0.2, 620); }
  dash() { this._noise(0.1, 0.18, 1200); }
  superCharge() {
    this._tone(220, 0.5, 'sawtooth', 0.25, 880);
    this._noise(0.5, 0.15, 2500);
  }
  superHit() {
    this._tone(70, 0.5, 'sine', 1.0, 28);
    this._noise(0.4, 0.9, 400);
    this._tone(1600, 0.3, 'square', 0.12, 200);
  }
  bell() {
    this._tone(880, 0.5, 'sine', 0.4);
    this._tone(1320, 0.6, 'sine', 0.25);
  }
  ko() {
    this._tone(392, 0.18, 'square', 0.3);
    this._tone(311, 0.18, 'square', 0.3);
    this._tone(233, 0.5, 'square', 0.35);
  }
  select() { this._tone(660, 0.08, 'sine', 0.3, 990); }

  // A slow pentatonic pluck loop. Each step is one sixteenth note; the
  // pattern is a fixed 32-step phrase so it sounds the same every run.
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const scale = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33];
    const phrase = [0, -1, 2, -1, 4, -1, 3, 5, 0, -1, 2, 4, 7, 5, 4, 2,
                    0, -1, 2, -1, 4, -1, 6, 5, 4, 2, 3, -1, 2, -1, 0, -1];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const note = phrase[this.musicStep % phrase.length];
      this.musicStep++;
      if (note >= 0) this._tone(scale[note], 0.5, 'triangle', 0.07);
    }, 170);
  }
}
