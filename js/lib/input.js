/**
 * Cross-device Input Manager for aiming & power-charging (Keyboard, Mouse, Touch).
 * Exposes window.GameLib.InputManager
 */
(function (global) {
  'use strict';

  const GameLib = (global.GameLib = global.GameLib || {});

  class InputManager {
    constructor(canvas) {
      this.canvas = canvas;
      this.keys = new Set();
      this.pointer = {
        x: 0,
        y: 0,
        down: false,
        isTouch: false,
        justMoved: false,
      };
      this.chargePressed = false;
      this.pausePressed = false;
      this.onAimSelect = null;

      this._bindEvents();
    }

    _bindEvents() {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
          e.preventDefault();
        }
        const isInteractiveTarget = e.target instanceof Element &&
          e.target.closest('button, a, input, select, textarea, [contenteditable="true"]');
        if (e.code === 'KeyP' || e.code === 'Escape' || (e.code === 'Enter' && !isInteractiveTarget)) {
          if (!this.keys.has(e.code)) this.pausePressed = true;
          if (e.code === 'Enter') e.preventDefault();
        }
        if (e.code === 'Space') {
          this.chargePressed = true;
        }
        this.keys.add(e.code);
      }, { passive: false });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
        if (e.code === 'Space') {
          this.chargePressed = false;
        }
      });

      window.addEventListener('blur', () => {
        this.keys.clear();
        this.pointer.down = false;
        this.chargePressed = false;
      });

      const updatePos = (clientX, clientY) => {
        const rect = this.canvas.getBoundingClientRect();
        this.pointer.x = clientX - rect.left;
        this.pointer.y = clientY - rect.top;
        this.pointer.justMoved = true;
      };

      this.canvas.addEventListener('mousedown', (e) => {
        this.pointer.isTouch = false;
        this.pointer.down = true;
        updatePos(e.clientX, e.clientY);
        if (this.onAimSelect) this.onAimSelect(this.pointer.x, this.pointer.y);
      });

      window.addEventListener('mousemove', (e) => {
        if (this.pointer.isTouch || !this.pointer.down) return;
        updatePos(e.clientX, e.clientY);
        if (this.onAimSelect) this.onAimSelect(this.pointer.x, this.pointer.y);
      });

      window.addEventListener('mouseup', () => {
        this.pointer.down = false;
      });

      this.canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        this.pointer.isTouch = true;
        this.pointer.down = true;
        if (e.changedTouches.length > 0) {
          const t = e.changedTouches[0];
          updatePos(t.clientX, t.clientY);
          if (this.onAimSelect) this.onAimSelect(this.pointer.x, this.pointer.y);
        }
      }, { passive: false });

      this.canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
        if (e.changedTouches.length > 0) {
          const t = e.changedTouches[0];
          updatePos(t.clientX, t.clientY);
          if (this.onAimSelect) this.onAimSelect(this.pointer.x, this.pointer.y);
        }
      }, { passive: false });

      this.canvas.addEventListener('touchend', () => {
        this.pointer.down = false;
      });
    }

    getAimDelta() {
      let dx = 0;
      let dy = 0;
      if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) dx -= 1;
      if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) dx += 1;
      if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) dy -= 1;
      if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) dy += 1;
      return { dx, dy };
    }

    consumePausePressed() {
      const p = this.pausePressed;
      this.pausePressed = false;
      return p;
    }
  }

  GameLib.InputManager = InputManager;
})(window);
