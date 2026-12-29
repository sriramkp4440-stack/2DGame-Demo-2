/**
 * Penalty Pro — Sports G0202 Core (Progressive Difficulty)
 * Choose shot direction and power to beat a good goalkeeper across all devices.
 */
(function (global) {
  'use strict';

  const { InputManager, SoundEngine, EffectsManager } = global.GameLib;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // DOM Elements
  const hud = document.getElementById('hud');
  const hudLevel = document.getElementById('hud-level');
  const hudKick = document.getElementById('hud-kick');
  const hudDots = document.getElementById('hud-dots');
  const hudGoals = document.getElementById('hud-goals');
  const hudScore = document.getElementById('hud-score');
  const hudTime = document.getElementById('hud-time');
  const hudTimer = document.getElementById('hud-timer');
  const btnMute = document.getElementById('btn-mute');
  const btnPause = document.getElementById('btn-pause');
  const btnExit = document.getElementById('btn-exit');

  const shootBar = document.getElementById('shoot-bar');
  const powerFill = document.getElementById('power-fill');
  const powerPct = document.getElementById('power-pct');
  const btnShoot = document.getElementById('btn-shoot');

  const screenStart = document.getElementById('screen-start');
  const screenPause = document.getElementById('screen-pause');
  const screenGameOver = document.getElementById('screen-gameover');

  const startBest = document.getElementById('start-best');
  const resultBadge = document.getElementById('result-badge');
  const resultTitle = document.getElementById('result-title');
  const finalGoals = document.getElementById('final-goals');
  const finalScore = document.getElementById('final-score');
  const finalBest = document.getElementById('final-best');

  const btnStart = document.getElementById('btn-start');
  const btnLevels = document.getElementById('btn-levels');
  const btnLevelsBack = document.getElementById('btn-levels-back');
  const btnHowto = document.getElementById('btn-howto');
  const btnHowtoBack = document.getElementById('btn-howto-back');
  const btnMenuSound = document.getElementById('btn-menu-sound');
  const btnMenuExit = document.getElementById('btn-menu-exit');
  const btnResume = document.getElementById('btn-resume');
  const btnRestartPause = document.getElementById('btn-restart-pause');
  const btnPauseMenu = document.getElementById('btn-pause-menu');
  const pausesRemaining = document.getElementById('pauses-remaining');
  const chancesRemaining = document.getElementById('chances-remaining');
  const btnExitToMenu = document.getElementById('btn-exit-to-menu');
  const btnExitGame = document.getElementById('btn-exit-game');
  const btnExitCancel = document.getElementById('btn-exit-cancel');
  const btnExitedReturn = document.getElementById('btn-exited-return');
  const btnNextLevel = document.getElementById('btn-next-level');
  const btnRestart = document.getElementById('btn-restart');
  const btnGameoverLevels = document.getElementById('btn-gameover-levels');
  const btnGameoverMenu = document.getElementById('btn-gameover-menu');

  const screenLoading = document.getElementById('screen-loading');
  const screenLevels = document.getElementById('screen-levels');
  const levelGrid = document.getElementById('level-grid');
  const screenHowto = document.getElementById('screen-howto');
  const screenExit = document.getElementById('screen-exit');
  const screenExited = document.getElementById('screen-exited');
  const loaderFill = document.getElementById('loader-fill');
  const loaderPct = document.getElementById('loader-pct');
  const loaderStatus = document.getElementById('loader-status');
  const loaderTrack = screenLoading.querySelector('.loader-track');

  const input = new InputManager(canvas);
  const sound = new SoundEngine();

  let width = window.innerWidth;
  let height = window.innerHeight;
  const effects = new EffectsManager(width, height);

  // 10-Level Gradual Difficulty Progression
  const LEVELS = [
    { level: 1, name: 'Warmup', targetGoals: 2, reaction: 0.24, readChance: 0.43, diveSpeed: 2.6, reach: 0.21 },
    { level: 2, name: 'Rookie', targetGoals: 2, reaction: 0.22, readChance: 0.48, diveSpeed: 2.8, reach: 0.22 },
    { level: 3, name: 'Amateur', targetGoals: 3, reaction: 0.20, readChance: 0.53, diveSpeed: 3.0, reach: 0.23 },
    { level: 4, name: 'Club', targetGoals: 3, reaction: 0.18, readChance: 0.57, diveSpeed: 3.2, reach: 0.24 },
    { level: 5, name: 'Semi-Pro', targetGoals: 3, reaction: 0.16, readChance: 0.61, diveSpeed: 3.4, reach: 0.25 },
    { level: 6, name: 'Pro', targetGoals: 3, reaction: 0.14, readChance: 0.65, diveSpeed: 3.7, reach: 0.26 },
    { level: 7, name: 'National', targetGoals: 4, reaction: 0.12, readChance: 0.69, diveSpeed: 4.0, reach: 0.27 },
    { level: 8, name: 'Continental', targetGoals: 4, reaction: 0.10, readChance: 0.73, diveSpeed: 4.3, reach: 0.28 },
    { level: 9, name: 'World Class', targetGoals: 4, reaction: 0.08, readChance: 0.77, diveSpeed: 4.6, reach: 0.29 },
    { level: 10, name: 'Legend', targetGoals: 4, reaction: 0.07, readChance: 0.81, diveSpeed: 4.9, reach: 0.30 },
  ];

  // Match State
  const TOTAL_KICKS = 5;
  const LEVEL_TIME_LIMIT = 3 * 60;
  const MAX_PAUSES_PER_LEVEL = 3;
  const MAX_FAILED_ATTEMPTS = 2;
  const pausesUsedByLevel = Array(LEVELS.length + 1).fill(0);
  const failedAttemptsByLevel = Array(LEVELS.length + 1).fill(0);
  let state = 'LOADING'; // LOADING | START | LEVELS | HOWTO | AIMING | CHARGING | FLYING | RESULT | PAUSED | GAMEOVER
  let loadProgress = 0;
  let unlockedLevel = Math.max(1, Math.min(10, Number(localStorage.getItem('penalty_unlocked') || 1)));
  let currentLevel = unlockedLevel;
  let kickIndex = 1;
  let kickResults = [];
  let goals = 0;
  let goalStreak = 0;
  let score = 0;
  let timeRemaining = LEVEL_TIME_LIMIT;
  let bestScore = Number(localStorage.getItem('penalty_best') || 0);
  let levelStars = JSON.parse(localStorage.getItem('penalty_stars') || '{}');
  let lastTime = 0;
  let resultTimer = 0;
  let netRipple = 0;
  let strikerKickTime = 0;
  let strikerCelebrateTime = 0;
  let windNx = 0; // Gentle lateral wind on Levels 6-10

  // Normalized aim inside goalmouth: nx in [-1.05, 1.05], ny in [0.05, 1.08] (0=ground, 1=crossbar)
  const aim = { nx: 0.45, ny: 0.55 };

  // Power meter
  let power = 0;
  let powerDir = 1;
  let buttonCharging = false;

  // Ball state
  const ball = {
    x: 0,
    y: 0,
    z: 0, // 0 at penalty spot -> 1 at goal line
    startX: 0,
    startY: 0,
    targetX: 0,
    targetY: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spin: 0,
    trail: [],
    active: false,
    resolved: false,
    rebound: false,
  };

  // Goalkeeper (Progressive Difficulty AI)
  const keeper = {
    nx: 0, // -1 to 1 across goal width
    ny: 0.36, // height factor
    targetNx: 0,
    targetNy: 0.36,
    reactionTimer: 0,
    diving: false,
    diveDir: 0, // -1 left, 0 center, 1 right
    reach: 0.24, // normalized reach radius
    saveCelebration: 0,
  };

  function getLayout() {
    const isCompact = width < 540;
    const goalW = Math.min(width * (isCompact ? 0.84 : 0.62), 520);
    const goalH = Math.min(goalW * 0.44, height * 0.26);
    const goalX = (width - goalW) * 0.5;
    const goalY = Math.max(78, height * 0.2);
    const spotX = width * 0.5;
    const spotY = Math.min(height - (isCompact ? 155 : 130), height * 0.72);
    return { goalX, goalY, goalW, goalH, spotX, spotY };
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    effects.resize(width, height);
    if (!ball.active) {
      const { spotX, spotY } = getLayout();
      ball.x = spotX;
      ball.y = spotY;
    }
  }

  function updateMuteIcon() {
    btnMute.textContent = sound.muted ? '🔇' : '🔊';
    if (btnMenuSound) {
      btnMenuSound.textContent = sound.muted ? 'Sound: OFF' : 'Sound: ON';
    }
  }

  function getLevelConfig() {
    return LEVELS[currentLevel - 1] || LEVELS[0];
  }

  function haptic(pattern) {
    if (navigator.vibrate) {
      try {
        navigator.vibrate(pattern);
      } catch (_) {
        // Ignore if blocked
      }
    }
  }

  function updateHUD() {
    const cfg = getLevelConfig();
    hudLevel.textContent = `${cfg.level}`;
    hudKick.textContent = `${Math.min(kickIndex, TOTAL_KICKS)} / ${TOTAL_KICKS}`;
    if (hudDots) {
      hudDots.innerHTML = '';
      for (let i = 0; i < TOTAL_KICKS; i++) {
        const dot = document.createElement('span');
        const res = kickResults[i];
        dot.className = `kick-dot${res ? ` ${res}` : ''}`;
        hudDots.appendChild(dot);
      }
    }
    hudGoals.textContent = `${goals} / ${cfg.targetGoals}`;
    hudScore.textContent = score.toLocaleString();
    const timeSeconds = Math.max(0, Math.ceil(timeRemaining));
    hudTime.textContent = `${String(Math.floor(timeSeconds / 60)).padStart(2, '0')}:${String(timeSeconds % 60).padStart(2, '0')}`;
    hudTimer.classList.toggle('urgent', timeSeconds <= 30);
    startBest.textContent = bestScore.toLocaleString();
    btnStart.textContent = `Play Level ${unlockedLevel}`;
  }

  function renderLevelGrid() {
    levelGrid.innerHTML = '';
    for (const cfg of LEVELS) {
      const unlocked = cfg.level <= unlockedLevel;
      const cleared = cfg.level < unlockedLevel;
      const stars = Number(levelStars[cfg.level] || 0);
      const starStr = stars > 0 ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `level-btn${cleared ? ' cleared' : ''}`;
      btn.disabled = !unlocked;
      btn.innerHTML = `
        <span class="level-top">
          <span>LVL ${cfg.level}</span>
          <span>${unlocked ? (stars > 0 ? starStr : '▶') : '🔒'}</span>
        </span>
        <span class="level-name">${cfg.name}</span>
        <span class="level-req">Goal: ${cfg.targetGoals}/5</span>
      `;
      btn.addEventListener('click', () => startMatch(cfg.level));
      levelGrid.appendChild(btn);
    }
  }

  function updatePowerUI() {
    const pct = Math.round(power * 100);
    powerFill.style.width = `${pct}%`;
    powerPct.textContent = `${pct}%`;
  }

  function updatePauseUI() {
    const pausesLeft = Math.max(0, MAX_PAUSES_PER_LEVEL - pausesUsedByLevel[currentLevel]);
    const chancesLeft = Math.max(0, MAX_FAILED_ATTEMPTS - failedAttemptsByLevel[currentLevel]);
    pausesRemaining.textContent = `Pauses left this level: ${pausesLeft} / ${MAX_PAUSES_PER_LEVEL}`;
    chancesRemaining.textContent = `Chances left this level: ${chancesLeft} / ${MAX_FAILED_ATTEMPTS}`;
    btnPause.disabled = pausesLeft === 0 && state !== 'PAUSED';
    btnPause.title = pausesLeft > 0
      ? `Pause (${pausesLeft} left this level; Enter / P / Esc)`
      : 'Pause limit reached for this level';
    btnPause.setAttribute(
      'aria-label',
      pausesLeft > 0 ? `Pause Game, ${pausesLeft} pauses left this level` : 'Pause limit reached for this level'
    );
  }

  function setOverlayState(nextState) {
    state = nextState;
    screenLoading.classList.toggle('hidden', state !== 'LOADING');
    screenStart.classList.toggle('hidden', state !== 'START');
    screenLevels.classList.toggle('hidden', state !== 'LEVELS');
    screenHowto.classList.toggle('hidden', state !== 'HOWTO');
    screenPause.classList.toggle('hidden', state !== 'PAUSED');
    screenExit.classList.toggle('hidden', state !== 'EXIT');
    screenExited.classList.toggle('hidden', state !== 'EXITED');
    screenGameOver.classList.toggle('hidden', state !== 'GAMEOVER');
    const inMatch =
      state !== 'LOADING' &&
      state !== 'START' &&
      state !== 'LEVELS' &&
      state !== 'HOWTO' &&
      state !== 'EXITED' &&
      state !== 'GAMEOVER';
    hud.classList.toggle('hidden', !inMatch);
    shootBar.classList.toggle('hidden', !inMatch);
    btnShoot.disabled = !(state === 'AIMING' || state === 'CHARGING');
    updatePauseUI();
  }

  function resetRound() {
    const { spotX, spotY } = getLayout();
    ball.x = spotX;
    ball.y = spotY;
    ball.z = 0;
    ball.active = false;
    ball.resolved = false;
    ball.rebound = false;
    ball.trail = [];

    keeper.nx = 0;
    keeper.ny = 0.36;
    keeper.targetNx = 0;
    keeper.targetNy = 0.36;
    keeper.diving = false;
    keeper.diveDir = 0;
    keeper.reactionTimer = 0;
    keeper.saveCelebration = 0;
    strikerKickTime = 0;
    strikerCelebrateTime = 0;
    windNx = currentLevel >= 6 ? (Math.random() - 0.5) * 0.24 * ((currentLevel - 4) / 6) : 0;

    power = 0;
    powerDir = 1;
    buttonCharging = false;
    btnShoot.classList.remove('charging');
    updatePowerUI();
    updateHUD();
    setOverlayState('AIMING');
    sound.whistle();
  }

  function startMatch(levelNum) {
    sound.unlock();
    currentLevel = Math.max(1, Math.min(10, Number(levelNum) || unlockedLevel));
    kickIndex = 1;
    kickResults = [];
    goals = 0;
    goalStreak = 0;
    score = 0;
    timeRemaining = LEVEL_TIME_LIMIT;
    resetRound();
  }

  function togglePause() {
    if (state === 'AIMING' || state === 'CHARGING' || state === 'FLYING' || state === 'RESULT') {
      pausesUsedByLevel[currentLevel] += 1;
      if (pausesUsedByLevel[currentLevel] >= MAX_PAUSES_PER_LEVEL) {
        pausesUsedByLevel[currentLevel] = 0;
        startMatch(currentLevel);
        effects.spawnPopup(width * 0.5, height * 0.4, '3 PAUSES! LEVEL RESTARTED', '#f43f5e');
        return;
      }
      stateBeforePause = state;
      setOverlayState('PAUSED');
    } else if (state === 'PAUSED') {
      setOverlayState(stateBeforePause || 'AIMING');
      lastTime = performance.now();
    }
  }
  let stateBeforePause = 'AIMING';
  let stateBeforeExit = 'PAUSED';

  function openExitPrompt() {
    buttonCharging = false;
    btnShoot.classList.remove('charging');
    stateBeforeExit = state;
    setOverlayState('EXIT');
  }

  function cancelExitPrompt() {
    setOverlayState(stateBeforeExit || 'START');
    lastTime = performance.now();
  }

  function exitToMenu() {
    buttonCharging = false;
    btnShoot.classList.remove('charging');
    setOverlayState('START');
  }

  function exitGameCompletely() {
    buttonCharging = false;
    btnShoot.classList.remove('charging');
    setOverlayState('EXITED');
    try {
      window.close();
    } catch (_) {
      // Browser may block window.close(); #screen-exited remains visible
    }
  }

  function finishMatch(timeExpired = false) {
    const cfg = getLevelConfig();
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem('penalty_best', String(bestScore));
    }
    const passed = goals >= cfg.targetGoals;
    let progressReset = false;
    if (passed && currentLevel >= unlockedLevel && currentLevel < LEVELS.length) {
      unlockedLevel = currentLevel + 1;
      localStorage.setItem('penalty_unlocked', String(unlockedLevel));
    }
    if (passed) {
      failedAttemptsByLevel[cfg.level] = 0;
      pausesUsedByLevel[cfg.level] = 0;
      const earnedStars = goals >= 5 ? 3 : goals >= cfg.targetGoals + 1 ? 2 : 1;
      if (earnedStars > (levelStars[cfg.level] || 0)) {
        levelStars[cfg.level] = earnedStars;
        localStorage.setItem('penalty_stars', JSON.stringify(levelStars));
      }
    } else {
      failedAttemptsByLevel[cfg.level] += 1;
      if (failedAttemptsByLevel[cfg.level] >= MAX_FAILED_ATTEMPTS) {
        unlockedLevel = 1;
        localStorage.setItem('penalty_unlocked', '1');
        failedAttemptsByLevel.fill(0);
        pausesUsedByLevel.fill(0);
        currentLevel = 1;
        progressReset = true;
      }
    }
    updateHUD();

    if (progressReset) {
      resultBadge.textContent = 'TWO CHANCES USED';
    } else if (timeExpired && !passed) {
      resultBadge.textContent = `TIME UP — LEVEL ${cfg.level} FAILED`;
    } else if (!passed && failedAttemptsByLevel[cfg.level] === 1) {
      resultBadge.textContent = `LEVEL ${cfg.level} FAILED — 1 CHANCE LEFT`;
    } else {
      resultBadge.textContent = passed
        ? `LEVEL ${cfg.level} CLEARED`
        : `LEVEL ${cfg.level} FAILED`;
    }
    resultBadge.className = passed && !progressReset ? 'badge' : 'badge danger';
    if (progressReset) {
      resultTitle.textContent = 'Progress reset. Restart from Level 1.';
    } else if (passed) {
      resultTitle.textContent = cfg.level === LEVELS.length
        ? 'Champion! All 10 Levels Cleared!'
        : `${cfg.name} Complete!`;
    } else if (failedAttemptsByLevel[cfg.level] === 1) {
      resultTitle.textContent = timeExpired
        ? "Time's up. One chance left; another failure resets progress to Level 1."
        : 'Warning: one chance left. Another failure resets progress to Level 1.';
    } else {
      resultTitle.textContent = timeExpired
        ? `Time's up! Needed ${cfg.targetGoals} goals`
        : `Needed ${cfg.targetGoals} Goals`;
    }
    finalGoals.textContent = `${goals} / ${TOTAL_KICKS}`;
    finalScore.textContent = score.toLocaleString();
    finalBest.textContent = bestScore.toLocaleString();

    btnNextLevel.classList.toggle('hidden', !(passed && currentLevel < LEVELS.length));
    btnRestart.textContent = progressReset
      ? 'Start Level 1'
      : passed
        ? 'Replay Level'
        : `Retry Level (${MAX_FAILED_ATTEMPTS - failedAttemptsByLevel[cfg.level]} Chance Left)`;
    setOverlayState('GAMEOVER');
  }

  // Aim selection via pointer/touch on goal area
  input.onAimSelect = (px, py) => {
    if (state !== 'AIMING') return;
    const { goalX, goalY, goalW, goalH } = getLayout();
    // Allow aiming in and slightly around the goalmouth
    if (py < goalY + goalH + 60) {
      const nx = ((px - goalX) / goalW) * 2 - 1;
      const ny = 1 - (py - goalY) / goalH;
      aim.nx = Math.max(-1.05, Math.min(1.05, nx));
      aim.ny = Math.max(0.06, Math.min(1.08, ny));
    }
  };

  function launchShot() {
    const { goalX, goalY, goalW, goalH, spotX, spotY } = getLayout();
    const shotPower = Math.max(0.15, power);

    // Over-power (> 0.86) adds upward lift & slight inaccuracy
    let finalNx = aim.nx;
    let finalNy = aim.ny;
    if (shotPower > 0.86) {
      const excess = (shotPower - 0.86) / 0.14;
      finalNy += excess * 0.28;
      finalNx += (Math.random() - 0.5) * excess * 0.22;
    }
    finalNx += windNx;

    const targetX = goalX + ((finalNx + 1) * 0.5) * goalW;
    const targetY = goalY + (1 - finalNy) * goalH;

    ball.startX = spotX;
    ball.startY = spotY;
    ball.x = spotX;
    ball.y = spotY;
    ball.z = 0;
    ball.targetX = targetX;
    ball.targetY = targetY;
    ball.targetNx = finalNx;
    ball.targetNy = finalNy;
    ball.shotPower = shotPower;
    // Flight duration: faster for higher power
    ball.flightSpeed = 1.35 + shotPower * 1.45; // z units per sec
    ball.active = true;
    ball.resolved = false;
    ball.rebound = false;

    // Level-scaled Keeper AI (Levels 1-10)
    const cfg = getLevelConfig();
    keeper.reach = cfg.reach;
    keeper.reactionTimer = cfg.reaction + (1 - shotPower) * 0.05;
    const readsCorrectly = Math.random() < cfg.readChance;
    if (readsCorrectly) {
      keeper.targetNx = Math.max(-0.82, Math.min(0.82, finalNx * 0.92));
      keeper.targetNy = Math.max(0.22, Math.min(0.85, finalNy));
    } else {
      const wrongSide = finalNx >= 0 ? -1 : 1;
      keeper.targetNx = wrongSide * (0.45 + Math.random() * 0.35);
      keeper.targetNy = 0.3 + Math.random() * 0.45;
    }

    sound.kick();
    haptic(18);
    strikerKickTime = 0.45;
    effects.spawnBurst(spotX, spotY + 6, '#a7f3d0', 8, 90);
    setOverlayState('FLYING');
  }

  function resolveShot() {
    ball.resolved = true;
    const nx = ball.targetNx;
    const ny = ball.targetNy;
    const { goalX, goalY, goalW, goalH } = getLayout();

    // 1. Check wide or over crossbar
    const hitPost = (Math.abs(Math.abs(nx) - 1.0) < 0.055 && ny <= 1.04) ||
                    (Math.abs(ny - 1.0) < 0.06 && Math.abs(nx) <= 1.04);

    if (hitPost) {
      goalStreak = 0;
      kickResults.push('miss');
      updateHUD();
      sound.post();
      haptic([35, 30, 35]);
      effects.shake(9, 0.22);
      effects.spawnBurst(ball.x, ball.y, '#f8fafc', 14, 180);
      effects.spawnPopup(ball.x, ball.y - 16, 'POST!', '#facc15');
      ball.rebound = true;
      ball.vx = (nx > 0 ? -1 : 1) * 140;
      ball.vy = 160;
      state = 'RESULT';
      resultTimer = 1.3;
      return;
    }

    if (Math.abs(nx) > 1.02 || ny > 1.03) {
      goalStreak = 0;
      kickResults.push('miss');
      updateHUD();
      sound.miss();
      effects.spawnPopup(ball.x, Math.max(goalY, ball.y - 12), 'WIDE / OVER!', '#f43f5e');
      state = 'RESULT';
      resultTimer = 1.25;
      return;
    }

    // 2. Check Keeper Save
    const distToKeeper = Math.hypot((nx - keeper.nx) * 1.15, (ny - keeper.ny) * 0.9);
    const effectiveReach = keeper.reach + (ball.shotPower < 0.4 ? 0.08 : 0);

    if (distToKeeper < effectiveReach) {
      goalStreak = 0;
      kickResults.push('miss');
      updateHUD();
      sound.save();
      haptic(40);
      keeper.saveCelebration = 1.0;
      effects.shake(7, 0.16);
      effects.spawnBurst(ball.x, ball.y, '#38bdf8', 16, 170);
      effects.spawnPopup(ball.x, ball.y - 18, 'SAVED!', '#38bdf8');
      ball.rebound = true;
      ball.vx = (nx - keeper.nx) * 240;
      ball.vy = 170;
      state = 'RESULT';
      resultTimer = 1.3;
      return;
    }

    // 3. GOAL!
    goals += 1;
    goalStreak += 1;
    kickResults.push('goal');
    strikerCelebrateTime = 1.2;
    const isTopBin = Math.abs(nx) > 0.65 && ny > 0.65;
    const isSweetPower = ball.shotPower >= 0.55 && ball.shotPower <= 0.85;
    const streakMult = goalStreak >= 3 ? 2 : goalStreak === 2 ? 1.5 : 1;
    const basePts = 100 + (isTopBin ? 50 : 0) + (isSweetPower ? 30 : 0);
    const pts = Math.round(basePts * streakMult);
    score += pts;
    netRipple = 1.0;

    sound.goal();
    haptic([25, 40, 45]);
    effects.shake(8, 0.2);
    effects.spawnBurst(ball.x, ball.y, '#10b981', 22, 220);
    effects.spawnBurst(ball.x, ball.y, '#facc15', 14, 180);
    const streakTag = goalStreak >= 2 ? ` (${goalStreak}x STREAK!)` : '';
    effects.spawnPopup(
      ball.x,
      ball.y - 20,
      (isTopBin ? `TOP BINS! +${pts}` : `GOAL! +${pts}`) + streakTag,
      '#facc15'
    );
    updateHUD();
    state = 'RESULT';
    resultTimer = 1.45;
  }

  function update(dt) {
    effects.update(dt);
    if (netRipple > 0) netRipple = Math.max(0, netRipple - dt * 1.8);
    if (keeper.saveCelebration > 0) keeper.saveCelebration = Math.max(0, keeper.saveCelebration - dt);
    if (strikerKickTime > 0) strikerKickTime = Math.max(0, strikerKickTime - dt);
    if (strikerCelebrateTime > 0) strikerCelebrateTime = Math.max(0, strikerCelebrateTime - dt);

    if (input.consumePausePressed()) {
      if (state === 'EXIT') {
        cancelExitPrompt();
      } else if (
        state !== 'LOADING' &&
        state !== 'START' &&
        state !== 'LEVELS' &&
        state !== 'HOWTO' &&
        state !== 'EXITED' &&
        state !== 'GAMEOVER'
      ) {
        togglePause();
      }
    }

    // Medium-slow loading (~3.1s)
    if (state === 'LOADING') {
      loadProgress = Math.min(100, loadProgress + dt * 32);
      const pct = Math.round(loadProgress);
      loaderFill.style.width = `${pct}%`;
      loaderPct.textContent = `${pct}%`;
      loaderTrack.setAttribute('aria-valuenow', String(pct));

      if (pct < 35) {
        loaderStatus.textContent = 'Preparing pitch & stadium...';
      } else if (pct < 75) {
        loaderStatus.textContent = 'Warming up goalkeeper...';
      } else if (pct < 100) {
        loaderStatus.textContent = 'Setting penalty spot...';
      } else {
        loaderStatus.textContent = 'Ready!';
        setOverlayState('START');
      }
      return;
    }

    if (
      state === 'PAUSED' ||
      state === 'EXIT' ||
      state === 'EXITED' ||
      state === 'START' ||
      state === 'LEVELS' ||
      state === 'HOWTO' ||
      state === 'GAMEOVER'
    ) {
      return;
    }

    const previousTimeSecond = Math.ceil(timeRemaining);
    timeRemaining = Math.max(0, timeRemaining - dt);
    if (Math.ceil(timeRemaining) !== previousTimeSecond) updateHUD();
    if (timeRemaining === 0) {
      finishMatch(true);
      return;
    }

    // Keyboard aiming
    if (state === 'AIMING') {
      const { dx, dy } = input.getAimDelta();
      if (dx !== 0 || dy !== 0) {
        aim.nx = Math.max(-1.05, Math.min(1.05, aim.nx + dx * 1.4 * dt));
        aim.ny = Math.max(0.06, Math.min(1.08, aim.ny - dy * 1.4 * dt));
      }

      // Subtle keeper idle sway
      keeper.nx = Math.sin(performance.now() * 0.003) * 0.08;

      // Start charging?
      if (input.chargePressed || buttonCharging) {
        state = 'CHARGING';
        power = 0.05;
        powerDir = 1;
        btnShoot.classList.add('charging');
      }
    } else if (state === 'CHARGING') {
      power += powerDir * 1.25 * dt;
      if (power >= 1) {
        power = 1;
        powerDir = -1;
      } else if (power <= 0.1) {
        power = 0.1;
        powerDir = 1;
      }
      updatePowerUI();

      if (!input.chargePressed && !buttonCharging) {
        btnShoot.classList.remove('charging');
        launchShot();
      }
    } else if (state === 'FLYING') {
      ball.z += ball.flightSpeed * dt;
      const t = Math.min(1, ball.z);
      // Slight arc in y
      const arc = Math.sin(t * Math.PI) * (34 * (1 - ball.shotPower * 0.35));
      ball.x = ball.startX + (ball.targetX - ball.startX) * t;
      ball.y = ball.startY + (ball.targetY - ball.startY) * t - arc;
      ball.spin += dt * 16;
      ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
      if (ball.trail.length > 9) ball.trail.shift();

      // Keeper reaction & dive
      if (keeper.reactionTimer > 0) {
        keeper.reactionTimer -= dt;
      } else {
        keeper.diving = true;
        const diveSpeed = getLevelConfig().diveSpeed;
        keeper.nx += (keeper.targetNx - keeper.nx) * Math.min(1, diveSpeed * dt);
        keeper.ny += (keeper.targetNy - keeper.ny) * Math.min(1, diveSpeed * dt);
      }

      if (ball.z >= 1 && !ball.resolved) {
        resolveShot();
      }
    } else if (state === 'RESULT') {
      if (ball.rebound) {
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        ball.vy += 320 * dt;
      }
      resultTimer -= dt;
      if (resultTimer <= 0) {
        kickIndex += 1;
        if (kickIndex > TOTAL_KICKS) {
          finishMatch();
        } else {
          resetRound();
        }
      }
    }
  }

  function drawPitchAndGoal(layout) {
    const { goalX, goalY, goalW, goalH, spotX, spotY } = layout;

    // Night sky / stadium stands
    const skyGrad = ctx.createLinearGradient(0, 0, 0, goalY + goalH);
    skyGrad.addColorStop(0, '#020617');
    skyGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, goalY + goalH);

    // Stadium floodlights glow + beams
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.beginPath();
    ctx.arc(width * 0.18, 28, 72, 0, Math.PI * 2);
    ctx.arc(width * 0.82, 28, 72, 0, Math.PI * 2);
    ctx.fill();

    // Animated crowd silhouettes & ad-boards behind goal
    const turfTop = goalY + goalH - 6;
    const nowSec = performance.now() * 0.0025;
    const crowdStep = 18;
    for (let cx = 10; cx < width; cx += crowdStep) {
      const bounce = Math.sin(nowSec + cx * 0.09) * (netRipple > 0 ? 5 : 1.5);
      ctx.fillStyle = (cx / crowdStep) % 3 === 0 ? 'rgba(56, 189, 248, 0.22)' : 'rgba(148, 163, 184, 0.18)';
      ctx.beginPath();
      ctx.arc(cx, turfTop - 22 + bounce, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 5, turfTop - 16 + bounce, 10, 10);
    }

    // Stadium perimeter ad-boards
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, turfTop - 10, width, 10);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.45)';
    ctx.fillRect(0, turfTop - 10, width, 2);

    // Turf with mowed grass stripes
    const turfGrad = ctx.createLinearGradient(0, turfTop, 0, height);
    turfGrad.addColorStop(0, '#047857');
    turfGrad.addColorStop(1, '#064e3b');
    ctx.fillStyle = turfGrad;
    ctx.fillRect(0, turfTop, width, height - turfTop);

    const stripeCount = 7;
    const stripeH = (height - turfTop) / stripeCount;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
    for (let s = 0; s < stripeCount; s += 2) {
      ctx.fillRect(0, turfTop + s * stripeH, width, stripeH);
    }

    // 18-yard & 6-yard penalty box lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 2;
    const boxW = goalW * 1.7;
    const boxH = (spotY - turfTop) * 0.88;
    ctx.strokeRect((width - boxW) * 0.5, turfTop, boxW, boxH);

    const sixW = goalW * 1.18;
    const sixH = boxH * 0.34;
    ctx.strokeRect((width - sixW) * 0.5, turfTop, sixW, sixH);

    // Penalty arc (D)
    ctx.beginPath();
    ctx.arc(spotX, spotY + 6, Math.min(goalW * 0.36, 90), 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();

    // Subtle wind indicator on Levels 6-10
    if (Math.abs(windNx) > 0.01 && (state === 'AIMING' || state === 'CHARGING' || state === 'FLYING')) {
      const arrow = windNx > 0 ? '→' : '←';
      const strength = Math.round(Math.abs(windNx) * 100);
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.beginPath();
      ctx.roundRect(width * 0.5 - 52, goalY - 30, 104, 22, 999);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`WIND ${arrow} ${strength}%`, width * 0.5, goalY - 19);
      ctx.restore();
    }
    const spotGlow = ctx.createRadialGradient(spotX, spotY + 6, 4, spotX, spotY + 6, 75);
    spotGlow.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    spotGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = spotGlow;
    ctx.beginPath();
    ctx.arc(spotX, spotY + 6, 75, 0, Math.PI * 2);
    ctx.fill();

    // Waving corner flags near touchline
    const flagWave = Math.sin(performance.now() * 0.005) * 4;
    for (const fx of [18, width - 18]) {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx, turfTop + 18);
      ctx.lineTo(fx, turfTop - 10);
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(fx, turfTop - 10);
      ctx.lineTo(fx + (fx < width * 0.5 ? 12 : -12), turfTop - 5 + flagWave * 0.4);
      ctx.lineTo(fx, turfTop);
      ctx.closePath();
      ctx.fill();
    }

    // Penalty spot
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.ellipse(spotX, spotY + 6, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3D Goal Net & Back Stanchions
    const ripple = Math.sin(performance.now() * 0.03) * 6 * netRipple;
    const depth = Math.min(26, goalH * 0.22);
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
    ctx.beginPath();
    ctx.moveTo(goalX, goalY + goalH);
    ctx.lineTo(goalX + depth * 0.6, goalY + goalH - depth * 0.4);
    ctx.lineTo(goalX + goalW - depth * 0.6, goalY + goalH - depth * 0.4);
    ctx.lineTo(goalX + goalW, goalY + goalH);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.fillRect(goalX, goalY, goalW, goalH);

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.24)';
    ctx.lineWidth = 1;
    const cols = 16;
    const rows = 7;
    for (let i = 1; i < cols; i++) {
      const gx = goalX + (goalW * i) / cols;
      ctx.beginPath();
      ctx.moveTo(gx, goalY);
      ctx.lineTo(gx + ripple * 0.45, goalY + goalH);
      ctx.stroke();
    }
    for (let j = 1; j < rows; j++) {
      const gy = goalY + (goalH * j) / rows;
      ctx.beginPath();
      ctx.moveTo(goalX, gy);
      ctx.lineTo(goalX + goalW, gy + ripple * 0.28);
      ctx.stroke();
    }
    ctx.restore();

    // Goalposts & Crossbar with metallic shading
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.lineWidth = 9;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(goalX, goalY + goalH);
    ctx.lineTo(goalX, goalY);
    ctx.lineTo(goalX + goalW, goalY);
    ctx.lineTo(goalX + goalW, goalY + goalH);
    ctx.stroke();

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(goalX, goalY + goalH);
    ctx.lineTo(goalX, goalY);
    ctx.lineTo(goalX + goalW, goalY);
    ctx.lineTo(goalX + goalW, goalY + goalH);
    ctx.stroke();
  }

  function drawKeeper(layout) {
    const { goalX, goalY, goalW, goalH } = layout;
    const kx = goalX + ((keeper.nx + 1) * 0.5) * goalW;
    const ky = goalY + (1 - keeper.ny) * goalH;
    const scale = Math.max(0.75, goalW / 440);

    ctx.save();
    ctx.translate(kx, ky);
    ctx.scale(scale, scale);

    // Shadow on turf
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, (goalY + goalH - ky) / scale, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dive tilt or save celebration hop
    const diveVec = keeper.targetNx - keeper.nx;
    const tilt = keeper.diving ? Math.max(-1.15, Math.min(1.15, diveVec * 1.1)) : 0;
    const saveHop = keeper.saveCelebration > 0 ? Math.abs(Math.sin(keeper.saveCelebration * 12)) * 6 : 0;
    ctx.translate(0, -saveHop);
    ctx.rotate(tilt);

    const legSpread = keeper.diving ? 11 : 8;

    // Legs, socks, and boots
    ctx.strokeStyle = '#b87550';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, 15);
    ctx.lineTo(-legSpread, 30);
    ctx.moveTo(7, 15);
    ctx.lineTo(legSpread, 30);
    ctx.stroke();

    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-legSpread, 25);
    ctx.lineTo(-legSpread, 35);
    ctx.moveTo(legSpread, 25);
    ctx.lineTo(legSpread, 35);
    ctx.stroke();

    ctx.strokeStyle = '#fed7aa';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-legSpread - 2, 31);
    ctx.lineTo(-legSpread + 2, 31);
    ctx.moveTo(legSpread - 2, 31);
    ctx.lineTo(legSpread + 2, 31);
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(-legSpread - 1, 37, 7, 3.5, -0.12, 0, Math.PI * 2);
    ctx.ellipse(legSpread + 1, 37, 7, 3.5, 0.12, 0, Math.PI * 2);
    ctx.fill();

    // Shorts and goalkeeper shirt
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-13, 5, 26, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(-10, 7, 20, 2);

    const shirt = ctx.createLinearGradient(-14, -20, 14, 8);
    shirt.addColorStop(0, '#fb923c');
    shirt.addColorStop(0.5, '#f97316');
    shirt.addColorStop(1, '#c2410c');
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.moveTo(-10, -21);
    ctx.quadraticCurveTo(-14, -21, -16, -15);
    ctx.lineTo(-13, 7);
    ctx.quadraticCurveTo(0, 12, 13, 7);
    ctx.lineTo(16, -15);
    ctx.quadraticCurveTo(14, -21, 10, -21);
    ctx.lineTo(6, -23);
    ctx.lineTo(-6, -23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-13, 4, 26, 3);
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(-4, -22, 8, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(-9, -17, 2, 16);
    ctx.fillStyle = '#fff7ed';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('1', 0, -3);

    // Neck, face, and hair
    ctx.fillStyle = '#b87550';
    ctx.fillRect(-3.5, -27, 7, 7);
    ctx.fillStyle = '#d99a70';
    ctx.beginPath();
    ctx.ellipse(0, -32, 8, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8f563d';
    ctx.beginPath();
    ctx.arc(0, -35, 8.2, Math.PI, 0);
    ctx.lineTo(7.5, -32);
    ctx.quadraticCurveTo(4, -35, 0, -34);
    ctx.quadraticCurveTo(-4, -35, -7.5, -32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3f2a24';
    ctx.beginPath();
    ctx.arc(-2.8, -31, 0.8, 0, Math.PI * 2);
    ctx.arc(2.8, -31, 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#70432f';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-2, -27.5);
    ctx.quadraticCurveTo(0, -26.5, 2, -27.5);
    ctx.stroke();

    // Sleeves and forearms
    const leftElbowX = keeper.diving ? -25 : -20;
    const leftElbowY = keeper.diving ? -18 : -10;
    const rightElbowX = keeper.diving ? 25 : 20;
    const rightElbowY = keeper.diving ? -18 : -10;
    const gloveX = keeper.diving ? 37 : 29;
    const gloveY = keeper.diving ? -33 : -17;

    ctx.strokeStyle = '#c2410c';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, -17);
    ctx.lineTo(leftElbowX, leftElbowY);
    ctx.lineTo(-gloveX + 5, gloveY + 2);
    ctx.moveTo(11, -17);
    ctx.lineTo(rightElbowX, rightElbowY);
    ctx.lineTo(gloveX - 5, gloveY + 2);
    ctx.stroke();

    ctx.strokeStyle = '#d99a70';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(leftElbowX, leftElbowY);
    ctx.lineTo(-gloveX + 5, gloveY + 2);
    ctx.moveTo(rightElbowX, rightElbowY);
    ctx.lineTo(gloveX - 5, gloveY + 2);
    ctx.stroke();

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * gloveX, gloveY);
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 6, side * -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-3, -2);
      ctx.lineTo(2, 2);
      ctx.moveTo(-3, 1);
      ctx.lineTo(2, 4);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawStriker(layout) {
    if (state === 'LOADING' || state === 'START' || state === 'LEVELS' || state === 'HOWTO') return;
    const { spotX, spotY, goalW } = layout;
    const scale = Math.max(0.85, Math.min(1.25, goalW / 360));

    // Striker stands behind & slightly left of the ball, steps in on kick
    const kickProgress = strikerKickTime > 0 ? 1 - strikerKickTime / 0.45 : 0;
    const stepX = strikerKickTime > 0 ? Math.min(1, kickProgress * 2.2) * 14 : 0;
    const stepY = strikerKickTime > 0 ? Math.min(1, kickProgress * 2.2) * -10 : 0;
    const chargeLean = state === 'CHARGING' ? -0.14 : 0;
    const cheerHop = strikerCelebrateTime > 0 ? Math.abs(Math.sin(strikerCelebrateTime * 10)) * 10 : 0;

    const sx = spotX - 30 * scale + stepX;
    const sy = spotY + 12 * scale + stepY - cheerHop;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(scale, scale);

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 38, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(chargeLean);

    // Planted left leg + kicking right leg
    const swing = strikerKickTime > 0 ? Math.sin(kickProgress * Math.PI) * 18 : 0;
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(-9, 34);
    ctx.moveTo(6, 12);
    ctx.lineTo(10 + swing, 34 - swing * 0.6);
    ctx.stroke();

    // Team socks (red/white)
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-8, 24);
    ctx.lineTo(-9, 34);
    ctx.moveTo(8 + swing * 0.6, 24 - swing * 0.3);
    ctx.lineTo(10 + swing, 34 - swing * 0.6);
    ctx.stroke();

    // Cleats
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(-9, 36, 6, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(10 + swing, 36 - swing * 0.6, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shorts (White)
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-13, 2, 26, 14, 4);
    ctx.fill();

    // Striker Jersey (Crimson Red + White Collar + #10)
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(-14, -24, 28, 28, 7);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-5, -24, 10, 4);
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('10', 0, -7);

    // Arms for balance
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(-13, -18);
    ctx.lineTo(-24, -4);
    ctx.moveTo(13, -18);
    ctx.lineTo(24, -8 - swing * 0.3);
    ctx.stroke();

    // Head & Hair (viewed slightly from behind-angle)
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -33, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.arc(0, -34, 9.8, 0.8 * Math.PI, 0.2 * Math.PI);
    ctx.fill();

    ctx.restore();
  }

  function drawAimReticle(layout) {
    if (state !== 'AIMING' && state !== 'CHARGING') return;
    const { goalX, goalY, goalW, goalH, spotX, spotY } = layout;
    const ax = goalX + ((aim.nx + 1) * 0.5) * goalW;
    const ay = goalY + (1 - aim.ny) * goalH;

    // Dotted trajectory line
    ctx.save();
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(spotX, spotY);
    ctx.lineTo(ax, ay);
    ctx.stroke();
    ctx.setLineDash([]);

    // Reticle
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ax, ay, 15, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(ax, ay, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBall(layout) {
    const { spotY, goalY, goalH } = layout;
    const scale = 1 - Math.min(0.58, ball.z * 0.55);
    const r = 16 * scale;

    // Flight motion trail
    if (state === 'FLYING' && ball.trail.length > 1) {
      for (let i = 0; i < ball.trail.length; i++) {
        const pt = ball.trail[i];
        const ratio = (i + 1) / ball.trail.length;
        const tr = 14 * (1 - Math.min(0.58, pt.z * 0.55)) * ratio;
        ctx.fillStyle = `rgba(250, 204, 21, ${0.18 * ratio})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, tr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Ground shadow (softens as ball rises)
    const shadowY = spotY + (goalY + goalH - spotY) * Math.min(1, ball.z) + 6;
    const heightAboveGround = Math.max(0, shadowY - ball.y);
    const shadowScale = Math.max(0.45, 1 - heightAboveGround / 180);
    ctx.fillStyle = `rgba(0, 0, 0, ${0.38 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(ball.x, shadowY, r * 1.1 * shadowScale, r * 0.42 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3D-shaded Soccer Ball
    ctx.save();
    ctx.translate(ball.x, ball.y);

    const ballGrad = ctx.createRadialGradient(-r * 0.32, -r * 0.32, r * 0.12, 0, 0, r);
    ballGrad.addColorStop(0, '#ffffff');
    ballGrad.addColorStop(0.7, '#e2e8f0');
    ballGrad.addColorStop(1, '#94a3b8');

    ctx.fillStyle = ballGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Rotating Telstar-style panels & seams
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();

    ctx.rotate(ball.spin);
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = Math.max(1, r * 0.08);

    // Center pentagon
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * r * 0.36;
      const py = Math.sin(a) * r * 0.36;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Seam lines & outer edge pentagons
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const sx = Math.cos(a) * r * 0.36;
      const sy = Math.sin(a) * r * 0.36;
      const ex = Math.cos(a) * r * 0.92;
      const ey = Math.sin(a) * r * 0.92;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ex, ey, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, width, height);
    const layout = getLayout();

    ctx.save();
    effects.applyShake(ctx);
    drawPitchAndGoal(layout);
    drawKeeper(layout);
    drawAimReticle(layout);
    drawBall(layout);
    drawStriker(layout);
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
  btnStart.addEventListener('click', () => startMatch(unlockedLevel));
  btnLevels.addEventListener('click', () => {
    renderLevelGrid();
    setOverlayState('LEVELS');
  });
  btnLevelsBack.addEventListener('click', () => setOverlayState('START'));
  btnHowto.addEventListener('click', () => setOverlayState('HOWTO'));
  btnHowtoBack.addEventListener('click', () => setOverlayState('START'));
  btnMenuSound.addEventListener('click', () => {
    sound.unlock();
    sound.toggleMute();
    updateMuteIcon();
  });
  btnMenuExit.addEventListener('click', exitGameCompletely);
  btnNextLevel.addEventListener('click', () => startMatch(currentLevel + 1));
  btnRestart.addEventListener('click', () => startMatch(currentLevel));
  btnRestartPause.addEventListener('click', () => startMatch(currentLevel));
  btnPauseMenu.addEventListener('click', openExitPrompt);
  btnExitToMenu.addEventListener('click', exitToMenu);
  btnExitGame.addEventListener('click', exitGameCompletely);
  btnExitCancel.addEventListener('click', cancelExitPrompt);
  btnExitedReturn.addEventListener('click', exitToMenu);
  btnGameoverLevels.addEventListener('click', () => {
    renderLevelGrid();
    setOverlayState('LEVELS');
  });
  btnGameoverMenu.addEventListener('click', exitToMenu);
  btnResume.addEventListener('click', togglePause);
  btnPause.addEventListener('click', togglePause);
  btnExit.addEventListener('click', openExitPrompt);

  btnMute.addEventListener('click', () => {
    sound.unlock();
    sound.toggleMute();
    updateMuteIcon();
  });

  // Shoot Button (Mouse + Touch)
  const startCharge = (e) => {
    e.preventDefault();
    sound.unlock();
    if (state === 'AIMING') buttonCharging = true;
  };
  const endCharge = (e) => {
    e.preventDefault();
    buttonCharging = false;
  };

  btnShoot.addEventListener('mousedown', startCharge);
  window.addEventListener('mouseup', () => { buttonCharging = false; });
  btnShoot.addEventListener('touchstart', startCharge, { passive: false });
  btnShoot.addEventListener('touchend', endCharge, { passive: false });
  btnShoot.addEventListener('touchcancel', endCharge, { passive: false });

  // Init
  resizeCanvas();
  updateMuteIcon();
  updateHUD();
  setOverlayState('LOADING');
  lastTime = performance.now();
  requestAnimationFrame(loop);
})(window);
