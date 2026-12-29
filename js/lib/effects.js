/**
 * Visual effects library: particles, starfield parallax, floating text, screen shake.
 * Exposes window.GameLib.EffectsManager
 */
(function (global) {
  'use strict';

  const GameLib = (global.GameLib = global.GameLib || {});

  class EffectsManager {
    constructor(width, height) {
      this.width = width;
      this.height = height;
      this.particles = [];
      this.popups = [];
      this.stars = [];
      this.shakeTime = 0;
      this.shakeIntensity = 0;
      this._initStars();
    }

    resize(width, height) {
      this.width = width;
      this.height = height;
      this._initStars();
    }

    _initStars() {
      const count = Math.min(120, Math.max(45, Math.floor((this.width * this.height) / 9000)));
      this.stars = [];
      for (let i = 0; i < count; i++) {
        this.stars.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          size: Math.random() * 2 + 0.6,
          speed: 20 + Math.random() * 75,
          alpha: 0.3 + Math.random() * 0.7,
        });
      }
    }

    spawnBurst(x, y, color = '#38bdf8', count = 14, speed = 180) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const vel = (0.3 + Math.random() * 0.7) * speed;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * vel,
          vy: Math.sin(angle) * vel,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
          size: 2 + Math.random() * 3.5,
          color,
        });
      }
    }

    spawnPopup(x, y, text, color = '#facc15') {
      this.popups.push({
        x,
        y,
        text,
        color,
        life: 0.85,
        maxLife: 0.85,
      });
    }

    shake(intensity = 8, duration = 0.2) {
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
      this.shakeTime = Math.max(this.shakeTime, duration);
    }

    update(dt) {
      for (const s of this.stars) {
        s.y += s.speed * dt;
        if (s.y > this.height + 4) {
          s.y = -4;
          s.x = Math.random() * this.width;
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }

      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.y -= 36 * dt;
        pop.life -= dt;
        if (pop.life <= 0) {
          this.popups.splice(i, 1);
        }
      }

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        if (this.shakeTime === 0) this.shakeIntensity = 0;
      }
    }

    applyShake(ctx) {
      if (this.shakeTime > 0) {
        const dx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
        const dy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
        ctx.translate(dx, dy);
      }
    }

    renderBackground(ctx) {
      for (const s of this.stars) {
        ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    renderForeground(ctx) {
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.font = '700 14px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      for (const pop of this.popups) {
        const alpha = Math.max(0, pop.life / pop.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;
    }
  }

  GameLib.EffectsManager = EffectsManager;
})(window);
