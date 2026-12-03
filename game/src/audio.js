// Synthesised sound effects: plain WebAudio oscillators, no audio files and no network.
// The context is created only after the first user gesture (browser autoplay rule).
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, gain, when = 0) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  click() {
    this.tone(660, 0.07, 'sine', 0.12);
  }

  fuse(golden) {
    // A rising chime: two notes, a third for a golden fusion.
    this.tone(523.25, 0.16, 'triangle', 0.18);
    this.tone(783.99, 0.22, 'triangle', 0.18, 0.09);
    if (golden) this.tone(1046.5, 0.3, 'triangle', 0.2, 0.18);
  }

  wrong() {
    this.tone(160, 0.18, 'sawtooth', 0.1);
    this.tone(110, 0.22, 'sawtooth', 0.1, 0.08);
  }

  roundClear() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.16, i * 0.1));
  }

  gameOver() {
    [392, 329.63, 261.63].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.14, i * 0.14));
  }
}
