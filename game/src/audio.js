// audio.js — all sound is synthesised with the Web Audio API.
// No audio files, no network: every effect is a short oscillator blip,
// so the game stays a pile of static files and still sounds like an arcade.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = 0.16;
  }

  // Created on the first real gesture (a key or a click). Headless runs
  // and staged screenshots never create one, and every call is guarded,
  // so a missing AudioContext can never break the game.
  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime((gain || 1) * this.master, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // Sound is garnish; never let it throw.
    }
  }

  shoot() { this.tone(880, 0.07, 'square', 0.35, 440); }
  kill() { this.tone(520, 0.12, 'triangle', 0.8, 130); }
  pickup() { this.tone(660, 0.09, 'sine', 0.7, 990); }
  hurt() { this.tone(220, 0.3, 'sawtooth', 0.9, 55); }
  nova() { this.tone(180, 0.5, 'sine', 1.0, 1400); }
  wave() { this.tone(392, 0.16, 'triangle', 0.7, 784); }
  gameOver() {
    this.tone(392, 0.25, 'triangle', 0.8, 392);
    setTimeout(() => this.tone(311, 0.3, 'triangle', 0.8, 311), 240);
    setTimeout(() => this.tone(233, 0.55, 'triangle', 0.8, 110), 480);
  }
}
