/**
 * Procedural Web Audio API sound synthesizer.
 * Works offline on all modern browsers with zero external audio assets.
 * Exposes window.GameLib.SoundEngine
 */
(function (global) {
  'use strict';

  const GameLib = (global.GameLib = global.GameLib || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem('starlight_muted') === '1';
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
      localStorage.setItem('starlight_muted', this.muted ? '1' : '0');
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    _playTone({ type = 'sine', startFreq, endFreq, duration = 0.12, gain = 0.12 }) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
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

    shoot() {
      this._playTone({ type: 'triangle', startFreq: 680, endFreq: 220, duration: 0.08, gain: 0.08 });
    }

    hit() {
      this._playTone({ type: 'sawtooth', startFreq: 200, endFreq: 70, duration: 0.14, gain: 0.12 });
    }

    explosion() {
      this._playTone({ type: 'sawtooth', startFreq: 140, endFreq: 35, duration: 0.25, gain: 0.15 });
    }

    powerup() {
      this._playTone({ type: 'sine', startFreq: 440, endFreq: 880, duration: 0.18, gain: 0.12 });
    }

    dash() {
      this._playTone({ type: 'sine', startFreq: 320, endFreq: 760, duration: 0.1, gain: 0.09 });
    }
  }

  GameLib.SoundEngine = SoundEngine;
})(window);
