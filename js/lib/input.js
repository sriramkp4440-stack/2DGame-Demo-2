/**
 * Unified multi-device input library (Keyboard, Mouse, Touch).
 * Exposes window.GameLib.Input
 */
(function (global) {
  'use strict';

  const GameLib = (global.GameLib = global.GameLib || {});

  class InputManager {
    constructor(canvas) {
      this.canvas = canvas;
      this.keys = new Set();
      this.pointer = {
        active: false,
        x: 0,
        y: 0,
        dx: 0,
        dy: 0,
        isTouch: false,
        down: false,
      };
      this.virtualStick = {
        active: false,
        id: null,
        startX: 0,
        startY: 0,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
      };
      this.actions = {
        fire: false,
        dash: false,
        pausePressed: false,
      };

      this._bindEvents();
    }

    _bindEvents() {
      // Keyboard
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
          e.preventDefault();
        }
        const code = e.code;
        if (code === 'KeyP' || code === 'Escape') {
          if (!this.keys.has(code)) {
            this.actions.pausePressed = true;
          }
        }
        this.keys.add(code);
      }, { passive: false });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
      });

      window.addEventListener('blur', () => {
        this.keys.clear();
        this.pointer.down = false;
        this.virtualStick.active = false;
      });

      // Pointer (Mouse & Touch unified where helpful, plus touch-specific for multi-touch)
      const updatePointerPos = (clientX, clientY) => {
        const rect = this.canvas.getBoundingClientRect();
        const nx = clientX - rect.left;
        const ny = clientY - rect.top;
        this.pointer.dx = nx - this.pointer.x;
        this.pointer.dy = ny - this.pointer.y;
        this.pointer.x = nx;
        this.pointer.y = ny;
      };

      this.canvas.addEventListener('mousedown', (e) => {
        this.pointer.isTouch = false;
        this.pointer.down = true;
        this.pointer.active = true;
        updatePointerPos(e.clientX, e.clientY);
      });

      window.addEventListener('mousemove', (e) => {
        if (this.pointer.isTouch) return;
        updatePointerPos(e.clientX, e.clientY);
      });

      window.addEventListener('mouseup', () => {
        if (!this.pointer.isTouch) {
          this.pointer.down = false;
        }
      });

      // Touch controls: drag anywhere on canvas to steer + auto-fire while touching
      this.canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        this.pointer.isTouch = true;
        this.pointer.down = true;
        this.pointer.active = true;

        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (!this.virtualStick.active) {
            const rect = this.canvas.getBoundingClientRect();
            this.virtualStick.active = true;
            this.virtualStick.id = t.identifier;
            this.virtualStick.startX = t.clientX - rect.left;
            this.virtualStick.startY = t.clientY - rect.top;
            this.virtualStick.x = this.virtualStick.startX;
            this.virtualStick.y = this.virtualStick.startY;
            this.virtualStick.vx = 0;
            this.virtualStick.vy = 0;
            updatePointerPos(t.clientX, t.clientY);
          }
        }
      }, { passive: false });

      this.canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (this.virtualStick.active && t.identifier === this.virtualStick.id) {
            const x = t.clientX - rect.left;
            const y = t.clientY - rect.top;
            const maxR = 48;
            const dx = x - this.virtualStick.startX;
            const dy = y - this.virtualStick.startY;
            const dist = Math.hypot(dx, dy);
            if (dist > 0) {
              const clamped = Math.min(dist, maxR);
              this.virtualStick.vx = (dx / dist) * (clamped / maxR);
              this.virtualStick.vy = (dy / dist) * (clamped / maxR);
              this.virtualStick.x = this.virtualStick.startX + (dx / dist) * clamped;
              this.virtualStick.y = this.virtualStick.startY + (dy / dist) * clamped;
            }
            updatePointerPos(t.clientX, t.clientY);
          }
        }
      }, { passive: false });

      const endTouch = (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (this.virtualStick.active && t.identifier === this.virtualStick.id) {
            this.virtualStick.active = false;
            this.virtualStick.id = null;
            this.virtualStick.vx = 0;
            this.virtualStick.vy = 0;
          }
        }
        if (e.touches.length === 0) {
          this.pointer.down = false;
        }
      };

      this.canvas.addEventListener('touchend', endTouch);
      this.canvas.addEventListener('touchcancel', endTouch);
    }

    getMovementVector() {
      let vx = 0;
      let vy = 0;

      if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) vx -= 1;
      if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) vx += 1;
      if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) vy -= 1;
      if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) vy += 1;

      if (vx !== 0 || vy !== 0) {
        const len = Math.hypot(vx, vy);
        return { x: vx / len, y: vy / len, source: 'keyboard' };
      }

      if (this.virtualStick.active) {
        return {
          x: this.virtualStick.vx,
          y: this.virtualStick.vy,
          source: 'touch',
        };
      }

      return { x: 0, y: 0, source: 'none' };
    }

    isFiring() {
      return (
        this.keys.has('Space') ||
        this.keys.has('KeyJ') ||
        this.pointer.down
      );
    }

    isDashing() {
      return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyK') || this.actions.dash;
    }

    consumePausePressed() {
      const pressed = this.actions.pausePressed;
      this.actions.pausePressed = false;
      return pressed;
    }
  }

  GameLib.InputManager = InputManager;
})(window);
