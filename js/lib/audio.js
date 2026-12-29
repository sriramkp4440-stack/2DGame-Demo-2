/**
 * Procedural Web Audio API sound synthesizer for Sports (Penalty Shootout).
 * Works offline on all modern browsers with zero external audio assets.
 * Exposes window.GameLib.SoundEngine
 */
(function (global) {
  'use strict';

  const GameLib = (global.GameLib = global.GameLib || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem('penalty_muted') === '1';
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      localStorage.setItem('penalty_muted', this.muted ? '1' : '0');
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    _playTone({ type = 'sine', startFreq, endFreq, duration = 0.12, gain = 0.12, delay = 0 }) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      if (endFreq && endFreq !== startFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }

      amp.gain.setValueAtTime(gain, now);
      amp.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(amp);
      amp.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + duration);
    }

    whistle() {
      this._playTone({ type: 'sine', startFreq: 2400, endFreq: 2650, duration: 0.14, gain: 0.08 });
      this._playTone({ type: 'sine', startFreq: 2600, endFreq: 2350, duration: 0.12, gain: 0.07, delay: 0.12 });
    }

    kick() {
      this._playTone({ type: 'triangle', startFreq: 180, endFreq: 48, duration: 0.13, gain: 0.22 });
    }

    goal() {
      this._playTone({ type: 'triangle', startFreq: 440, endFreq: 554, duration: 0.14, gain: 0.14 });
      this._playTone({ type: 'triangle', startFreq: 554, endFreq: 659, duration: 0.14, gain: 0.14, delay: 0.1 });
      this._playTone({ type: 'triangle', startFreq: 659, endFreq: 880, duration: 0.26, gain: 0.16, delay: 0.2 });
      this._crowdRoar(0.65);
    }

    _crowdRoar(duration = 0.6) {
      if (this.muted || !this.ctx) return;
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.6;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900;
      filter.Q.value = 0.9;

      const amp = this.ctx.createGain();
      const now = this.ctx.currentTime;
      amp.gain.setValueAtTime(0.01, now);
      amp.gain.linearRampToValueAtTime(0.11, now + 0.12);
      amp.gain.exponentialRampToValueAtTime(0.001, now + duration);

      src.connect(filter);
      filter.connect(amp);
      amp.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + duration);
    }

    save() {
      this._playTone({ type: 'sawtooth', startFreq: 210, endFreq: 90, duration: 0.2, gain: 0.14 });
    }

    post() {
      this._playTone({ type: 'square', startFreq: 520, endFreq: 310, duration: 0.18, gain: 0.13 });
    }

    miss() {
      this._playTone({ type: 'sine', startFreq: 260, endFreq: 130, duration: 0.24, gain: 0.11 });
    }
  }

  GameLib.SoundEngine = SoundEngine;
})(window);
