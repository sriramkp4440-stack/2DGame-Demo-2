/**
 * Starlight Defender — Main Game Loop & Mechanics
 */
(function (global) {
  'use strict';

  const { InputManager, SoundEngine, EffectsManager } = global.GameLib;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // DOM Elements
  const hud = document.getElementById('hud');
  const hudScore = document.getElementById('hud-score');
  const hudWave = document.getElementById('hud-wave');
  const hudLives = document.getElementById('hud-lives');
  const btnMute = document.getElementById('btn-mute');
  const btnPause = document.getElementById('btn-pause');
  const btnTouchDash = document.getElementById('btn-touch-dash');

  const screenStart = document.getElementById('screen-start');
  const screenPause = document.getElementById('screen-pause');
  const screenGameOver = document.getElementById('screen-gameover');

  const startBest = document.getElementById('start-best');
  const finalScore = document.getElementById('final-score');
  const finalWave = document.getElementById('final-wave');
  const finalBest = document.getElementById('final-best');

  const btnStart = document.getElementById('btn-start');
  const btnResume = document.getElementById('btn-resume');
  const btnRestartPause = document.getElementById('btn-restart-pause');
  const btnRestart = document.getElementById('btn-restart');

  // Core Engine Instances
  const input = new InputManager(canvas);
  const sound = new SoundEngine();
  let width = window.innerWidth;
  let height = window.innerHeight;
  const effects = new EffectsManager(width, height);

  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  // Game State
  let state = 'START'; // START | PLAYING | PAUSED | GAMEOVER
  let score = 0;
  let wave = 1;
  let bestScore = Number(localStorage.getItem('starlight_best') || 0);
  let lastTime = 0;
  let spawnTimer = 0;
  let waveTimer = 0;

  const player = {
    x: 0,
    y: 0,
    radius: 16,
    speed: 340,
    lives: 3,
    invuln: 0,
    fireCooldown: 0,
    dashCooldown: 0,
    dashTime: 0,
    spreadTime: 0,
    shield: false,
  };

  let bullets = [];
  let enemies = [];
  let powerups = [];

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    effects.resize(width, height);

    if (player.x === 0 && player.y === 0) {
      player.x = width * 0.5;
      player.y = height * 0.8;
    } else {
      player.x = Math.max(24, Math.min(width - 24, player.x));
      player.y = Math.max(24, Math.min(height - 24, player.y));
    }
  }

  function updateMuteIcon() {
    btnMute.textContent = sound.muted ? '🔇' : '🔊';
  }

  function resetGame() {
    score = 0;
    wave = 1;
    spawnTimer = 0.6;
    waveTimer = 0;
    bullets = [];
    enemies = [];
    powerups = [];

    player.x = width * 0.5;
    player.y = height * 0.8;
    player.lives = 3;
    player.invuln = 1.2;
    player.fireCooldown = 0;
    player.dashCooldown = 0;
    player.dashTime = 0;
    player.spreadTime = 0;
    player.shield = false;

    updateHUD();
  }

  function updateHUD() {
    hudScore.textContent = score.toLocaleString();
    hudWave.textContent = wave;
    hudLives.textContent = player.lives;
    startBest.textContent = bestScore.toLocaleString();
  }

  function setState(nextState) {
    state = nextState;
    screenStart.classList.toggle('hidden', state !== 'START');
    screenPause.classList.toggle('hidden', state !== 'PAUSED');
    screenGameOver.classList.toggle('hidden', state !== 'GAMEOVER');
    hud.classList.toggle('hidden', state === 'START');
    btnTouchDash.classList.toggle('hidden', !(state === 'PLAYING' && isTouchDevice));
  }

  function startGame() {
    sound.unlock();
    resetGame();
    setState('PLAYING');
  }

  function togglePause() {
    if (state === 'PLAYING') {
      setState('PAUSED');
    } else if (state === 'PAUSED') {
      setState('PLAYING');
      lastTime = performance.now();
    }
  }

  function triggerGameOver() {
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem('starlight_best', String(bestScore));
    }
    finalScore.textContent = score.toLocaleString();
    finalWave.textContent = wave;
    finalBest.textContent = bestScore.toLocaleString();
    setState('GAMEOVER');
  }

  function spawnEnemy() {
    const roll = Math.random();
    const speedScale = 1 + (wave - 1) * 0.1;

    if (roll < 0.55) {
      // Asteroid
      const radius = 16 + Math.random() * 16;
      const sides = 6 + Math.floor(Math.random() * 3);
      const offsets = Array.from({ length: sides }, () => 0.75 + Math.random() * 0.4);
      enemies.push({
        type: 'asteroid',
        x: radius + Math.random() * (width - radius * 2),
        y: -radius - 10,
        vx: (Math.random() - 0.5) * 60,
        vy: (110 + Math.random() * 80) * speedScale,
        radius,
        hp: radius > 26 ? 2 : 1,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 2.4,
        offsets,
        points: 20,
        color: '#94a3b8',
      });
    } else if (roll < 0.88) {
      // Scout Drone
      enemies.push({
        type: 'drone',
        x: 24 + Math.random() * (width - 48),
        y: -24,
        vx: 0,
        vy: (145 + Math.random() * 55) * speedScale,
        radius: 15,
        hp: 1,
        phase: Math.random() * Math.PI * 2,
        points: 35,
        color: '#f43f5e',
      });
    } else {
      // Heavy Cruiser
      enemies.push({
        type: 'cruiser',
        x: 32 + Math.random() * (width - 64),
        y: -36,
        vx: 0,
        vy: (75 + Math.random() * 25) * speedScale,
        radius: 24,
        hp: 4 + Math.floor(wave / 3),
        points: 80,
        color: '#a855f7',
      });
    }
  }

  function maybeSpawnPowerup(x, y) {
    if (Math.random() > 0.16) return;
    const types = ['SPREAD', 'SHIELD', 'REPAIR'];
    const kind = types[Math.floor(Math.random() * types.length)];
    powerups.push({
      x,
      y,
      vy: 95,
      radius: 13,
      kind,
    });
  }

  function fireBullets() {
    sound.shoot();
    if (player.spreadTime > 0) {
      const angles = [-0.22, 0, 0.22];
      for (const a of angles) {
        bullets.push({
          x: player.x,
          y: player.y - player.radius,
          vx: Math.sin(a) * 560,
          vy: -Math.cos(a) * 560,
          radius: 4,
        });
      }
      player.fireCooldown = 0.14;
    } else {
      bullets.push({
        x: player.x,
        y: player.y - player.radius,
        vx: 0,
        vy: -580,
        radius: 4,
      });
      player.fireCooldown = 0.17;
    }
  }

  function damagePlayer() {
    if (player.invuln > 0 || player.dashTime > 0) return;

    if (player.shield) {
      player.shield = false;
      player.invuln = 1.0;
      sound.hit();
      effects.spawnBurst(player.x, player.y, '#38bdf8', 18, 220);
      effects.shake(7, 0.18);
      return;
    }

    player.lives -= 1;
    player.invuln = 1.4;
    sound.explosion();
    effects.spawnBurst(player.x, player.y, '#f43f5e', 24, 240);
    effects.shake(12, 0.28);
    updateHUD();

    if (player.lives <= 0) {
      triggerGameOver();
    }
  }

  function update(dt) {
    effects.update(dt);

    if (input.consumePausePressed()) {
      if (state === 'PLAYING' || state === 'PAUSED') {
        togglePause();
      }
    }

    if (state !== 'PLAYING') return;

    // Timers
    waveTimer += dt;
    if (waveTimer >= 16) {
      waveTimer = 0;
      wave += 1;
      effects.spawnPopup(width * 0.5, height * 0.35, `WAVE ${wave}`, '#38bdf8');
      updateHUD();
    }

    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
    if (player.fireCooldown > 0) player.fireCooldown = Math.max(0, player.fireCooldown - dt);
    if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    if (player.dashTime > 0) player.dashTime = Math.max(0, player.dashTime - dt);
    if (player.spreadTime > 0) player.spreadTime = Math.max(0, player.spreadTime - dt);

    // Dash
    if (input.isDashing() && player.dashCooldown <= 0) {
      player.dashTime = 0.18;
      player.dashCooldown = 1.4;
      sound.dash();
      effects.spawnBurst(player.x, player.y, '#38bdf8', 10, 140);
    }

    // Movement
    const move = input.getMovementVector();
    const currentSpeed = player.dashTime > 0 ? player.speed * 2.3 : player.speed;
    player.x += move.x * currentSpeed * dt;
    player.y += move.y * currentSpeed * dt;

    // If desktop mouse is held without keyboard, gently steer toward pointer
    if (move.source === 'none' && input.pointer.down && !input.pointer.isTouch) {
      const dx = input.pointer.x - player.x;
      const dy = input.pointer.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const step = Math.min(dist, currentSpeed * dt);
        player.x += (dx / dist) * step;
        player.y += (dy / dist) * step;
      }
    }

    player.x = Math.max(player.radius + 8, Math.min(width - player.radius - 8, player.x));
    player.y = Math.max(player.radius + 8, Math.min(height - player.radius - 8, player.y));

    // Fire
    if (input.isFiring() && player.fireCooldown <= 0) {
      fireBullets();
    }

    // Spawn enemies
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnEnemy();
      spawnTimer = Math.max(0.26, 1.05 - wave * 0.07);
    }

    // Update bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -20 || b.x < -20 || b.x > width + 20) {
        bullets.splice(i, 1);
      }
    }

    // Update enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.type === 'drone') {
        e.phase += dt * 4;
        e.x += Math.sin(e.phase) * 110 * dt;
      } else {
        e.x += e.vx * dt;
      }
      e.y += e.vy * dt;
      if (e.angle !== undefined) e.angle += e.spin * dt;

      if (e.y > height + e.radius + 20) {
        enemies.splice(i, 1);
        continue;
      }

      // Bullet collisions
      let destroyed = false;
      for (let j = bullets.length - 1; j >= 0; j--) {
        const b = bullets[j];
        if (Math.hypot(e.x - b.x, e.y - b.y) < e.radius + b.radius) {
          bullets.splice(j, 1);
          e.hp -= 1;
          effects.spawnBurst(b.x, b.y, e.color, 5, 110);
          if (e.hp <= 0) {
            score += e.points;
            sound.explosion();
            effects.spawnBurst(e.x, e.y, e.color, 16, 200);
            effects.spawnPopup(e.x, e.y, `+${e.points}`, '#facc15');
            maybeSpawnPowerup(e.x, e.y);
            enemies.splice(i, 1);
            updateHUD();
            destroyed = true;
            break;
          } else {
            sound.hit();
          }
        }
      }

      if (destroyed) continue;

      // Player collision
      if (Math.hypot(e.x - player.x, e.y - player.y) < e.radius + player.radius - 3) {
        effects.spawnBurst(e.x, e.y, e.color, 14, 180);
        enemies.splice(i, 1);
        damagePlayer();
      }
    }

    // Update powerups
    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      p.y += p.vy * dt;
      if (p.y > height + 30) {
        powerups.splice(i, 1);
        continue;
      }
      if (Math.hypot(p.x - player.x, p.y - player.y) < p.radius + player.radius + 4) {
        sound.powerup();
        if (p.kind === 'SPREAD') {
          player.spreadTime = 9;
          effects.spawnPopup(p.x, p.y, 'SPREAD SHOT', '#facc15');
        } else if (p.kind === 'SHIELD') {
          player.shield = true;
          effects.spawnPopup(p.x, p.y, 'SHIELD UP', '#38bdf8');
        } else if (p.kind === 'REPAIR') {
          player.lives = Math.min(5, player.lives + 1);
          updateHUD();
          effects.spawnPopup(p.x, p.y, '+1 HP', '#4ade80');
        }
        effects.spawnBurst(p.x, p.y, '#4ade80', 12, 160);
        powerups.splice(i, 1);
      }
    }
  }

  function render() {
    ctx.clearRect(0, 0, width, height);

    ctx.save();
    effects.applyShake(ctx);
    effects.renderBackground(ctx);

    if (state !== 'START') {
      // Powerups
      for (const p of powerups) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = p.kind === 'SPREAD' ? '#facc15' : p.kind === 'SHIELD' ? '#38bdf8' : '#4ade80';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#070b14';
        ctx.font = '800 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.kind[0], 0, 1);
        ctx.restore();
      }

      // Bullets
      ctx.fillStyle = '#38bdf8';
      for (const b of bullets) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Enemies
      for (const e of enemies) {
        ctx.save();
        ctx.translate(e.x, e.y);
        if (e.type === 'asteroid') {
          ctx.rotate(e.angle);
          ctx.strokeStyle = '#cbd5e1';
          ctx.fillStyle = '#475569';
          ctx.lineWidth = 2;
          ctx.beginPath();
          const sides = e.offsets.length;
          for (let i = 0; i < sides; i++) {
            const ang = (i / sides) * Math.PI * 2;
            const r = e.radius * e.offsets[i];
            const px = Math.cos(ang) * r;
            const py = Math.sin(ang) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (e.type === 'drone') {
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.moveTo(0, e.radius);
          ctx.lineTo(-e.radius, -e.radius * 0.7);
          ctx.lineTo(0, -e.radius * 0.25);
          ctx.lineTo(e.radius, -e.radius * 0.7);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = '#a855f7';
          ctx.strokeStyle = '#e9d5ff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-e.radius, -e.radius * 0.75, e.radius * 2, e.radius * 1.5, 8);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Player Ship
      if (!(player.invuln > 0 && Math.floor(player.invuln * 16) % 2 === 0)) {
        ctx.save();
        ctx.translate(player.x, player.y);

        // Thruster glow
        ctx.fillStyle = player.dashTime > 0 ? '#facc15' : '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(-6, player.radius * 0.75);
        ctx.lineTo(0, player.radius + (player.dashTime > 0 ? 18 : 10));
        ctx.lineTo(6, player.radius * 0.75);
        ctx.closePath();
        ctx.fill();

        // Ship hull
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -player.radius);
        ctx.lineTo(player.radius * 0.85, player.radius * 0.85);
        ctx.lineTo(0, player.radius * 0.45);
        ctx.lineTo(-player.radius * 0.85, player.radius * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Shield ring
        if (player.shield) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, player.radius + 8, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.restore();
      }

      // Virtual Touch Stick Visual
      if (input.virtualStick.active) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(input.virtualStick.startX, input.virtualStick.startY, 48, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.beginPath();
        ctx.arc(input.virtualStick.x, input.virtualStick.y, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    effects.renderForeground(ctx);
    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Event Wiring
  window.addEventListener('resize', resizeCanvas);
  btnStart.addEventListener('click', startGame);
  btnRestart.addEventListener('click', startGame);
  btnRestartPause.addEventListener('click', startGame);
  btnResume.addEventListener('click', togglePause);
  btnPause.addEventListener('click', togglePause);
  btnMute.addEventListener('click', () => {
    sound.unlock();
    sound.toggleMute();
    updateMuteIcon();
  });

  btnTouchDash.addEventListener('touchstart', (e) => {
    e.preventDefault();
    input.actions.dash = true;
  }, { passive: false });
  btnTouchDash.addEventListener('touchend', () => {
    input.actions.dash = false;
  });

  // Init
  resizeCanvas();
  updateMuteIcon();
  updateHUD();
  setState('START');
  lastTime = performance.now();
  requestAnimationFrame(loop);
})(window);
