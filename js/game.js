// Main game controller for Forklift Sprint (G0262)

(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // HUD elements
  const hudLevel = document.getElementById('hud-level');
  const hudCheckpoints = document.getElementById('hud-checkpoints');
  const hudCargo = document.getElementById('hud-cargo');
  const hudTimerBox = document.getElementById('hud-timer-box');
  const hudTimer = document.getElementById('hud-timer');
  const hudScore = document.getElementById('hud-score');
  const hudStatus = document.getElementById('hud-status');
  const hudSpeedNum = document.getElementById('hud-speed-num');
  const hudSpeedMode = document.getElementById('hud-speed-mode');
  const hudSpeedBar = document.getElementById('hud-speed-bar');
  const hudBatteryText = document.getElementById('hud-battery-text');
  const hudBatteryBar = document.getElementById('hud-battery-bar');
  const btnHudSound = document.getElementById('btn-hud-sound');

  // Tutorial banner
  const tutorialBanner = document.getElementById('tutorial-banner');
  const tutorialStepTag = document.getElementById('tutorial-step-tag');
  const tutorialText = document.getElementById('tutorial-text');

  // Overlays
  const overlayStart = document.getElementById('overlay-start');
  const overlayLevelComplete = document.getElementById('overlay-level-complete');
  const overlayVictory = document.getElementById('overlay-victory');
  const overlayGameover = document.getElementById('overlay-gameover');

  const l1Stats = document.getElementById('l1-stats');
  const victoryStars = document.getElementById('victory-stars');
  const victoryStats = document.getElementById('victory-stats');
  const gameoverTitle = document.getElementById('gameover-title');
  const gameoverReason = document.getElementById('gameover-reason');
  const gameoverStats = document.getElementById('gameover-stats');

  // Game runtime state
  let currentLevelIndex = 0;
  let state = GAME_STATES.MENU;
  let level = createLevelState(0);
  let forklift = Entities.createForklift(level.spawn);
  let effects = { particles: [], texts: [], shake: 0 };

  const gameState = {
    score: 0,
    levelStartScore: 0,
    crashes: 0,
    elapsedTime: 0
  };

  let lastTimestamp = 0;

  function showOverlay(targetOverlay) {
    overlayStart.classList.add('hidden');
    overlayLevelComplete.classList.add('hidden');
    overlayVictory.classList.add('hidden');
    overlayGameover.classList.add('hidden');
    if (targetOverlay) {
      targetOverlay.classList.remove('hidden');
    }
  }

  function startLevel(index, resetScore) {
    currentLevelIndex = index;
    if (resetScore) {
      gameState.score = 0;
      gameState.levelStartScore = 0;
    } else {
      gameState.score = gameState.levelStartScore;
    }

    gameState.crashes = 0;
    level = createLevelState(index);
    forklift = Entities.createForklift(level.spawn);
    effects = { particles: [], texts: [], shake: 0 };
    Input.clearAll();

    state = GAME_STATES.PLAYING;
    showOverlay(null);
    updateBanner();
    syncHUD();
  }

  function advanceToLevel2() {
    gameState.levelStartScore = gameState.score;
    startLevel(1, false);
  }

  function formatTime(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function updateBanner() {
    if (state !== GAME_STATES.PLAYING) {
      tutorialStepTag.textContent = state === GAME_STATES.MENU ? 'READY' : 'SHIFT OVER';
      tutorialText.textContent =
        state === GAME_STATES.MENU
          ? 'Select Level 1 (Guided Tutorial) or Jump to Level 2 to start.'
          : 'Use the buttons on screen or press R to restart.';
      return;
    }

    tutorialBanner.classList.remove('hidden');

    if (level.isTutorial) {
      const step = level.tutorialStep;
      tutorialStepTag.textContent = `STEP ${Math.min(step + 1, 5)}/5`;
      if (step === 0) {
        tutorialText.textContent = 'Drive with W/A/S/D or Arrow Keys into the green Practice Zone.';
      } else if (step === 1) {
        tutorialText.textContent = 'Hold SHIFT while driving across the Express strip to Sprint to the target!';
      } else if (step === 2) {
        tutorialText.textContent = 'Line up with Crate A (Amber) and press SPACE to lift it onto your forks.';
      } else if (step === 3) {
        tutorialText.textContent = 'Carry Crate A around the shelves to ZONE A and press SPACE to deliver!';
      } else {
        tutorialText.textContent = 'Final task: Grab Crate B (Cyan) and deliver it to ZONE B before time runs out!';
      }
      return;
    }

    // Level 2 helpful tactical banner
    tutorialStepTag.textContent = 'DEPOT';
    const g1 = level.gates.find((g) => g.id === 'G1');
    const g3 = level.gates.find((g) => g.id === 'G3');
    const g2 = level.gates.find((g) => g.id === 'G2');
    const crateC = level.crates.find((c) => c.id === 'C');

    if (g1 && !g1.open) {
      tutorialText.textContent = 'Drive to Switch S1 (bottom-right) to unlock Gate G1, then grab Crate A.';
    } else if (g3 && !g3.open) {
      tutorialText.textContent = 'Use Switch S3 in the top-left bay to open Gate G3. Recharge on the green pad anytime!';
    } else if (crateC && crateC.state !== 'DELIVERED' && g2 && !g2.open) {
      tutorialText.textContent = 'Hit timed Switch S2 (11s) and SPRINT through Gate G2 with Crate C to Zone C!';
    } else if (g2 && g2.open && g2.timer > 0) {
      tutorialText.textContent = `Gate G2 open for ${g2.timer.toFixed(1)}s — SPRINT south to Zone C!`;
    } else {
      tutorialText.textContent = 'Deliver all crates to matching zones while managing battery & shift time!';
    }
  }

  function updateTutorialProgress() {
    if (!level.isTutorial) return;

    const crateA = level.crates.find((c) => c.id === 'A');
    const step = level.tutorialStep;

    if (step === 0) {
      const m = level.tutorialMarkers.driveZone;
      if (Physics.dist(forklift.x, forklift.y, m.x, m.y) <= m.r + 6) {
        level.tutorialStep = 1;
        gameState.score += SCORING.tutorialStepBonus;
        Entities.spawnFloatingText(effects, m.x, m.y - 20, '+25 NICE DRIVING!', '#34d399');
      }
    } else if (step === 1) {
      const m = level.tutorialMarkers.sprintZone;
      if (Physics.dist(forklift.x, forklift.y, m.x, m.y) <= m.r + 6) {
        level.tutorialStep = 2;
        gameState.score += SCORING.tutorialStepBonus;
        Entities.spawnFloatingText(effects, m.x, m.y - 20, '+25 SPRINT MASTERED!', '#34d399');
      }
    } else if (step === 2) {
      if (crateA && crateA.state === 'CARRIED') {
        level.tutorialStep = 3;
      }
    } else if (step === 3) {
      if (crateA && crateA.state === 'DELIVERED') {
        level.tutorialStep = 4;
      } else if (crateA && crateA.state === 'WAITING') {
        // Dropped before delivering
        level.tutorialStep = 2;
      }
    }
  }

  function getTutorialTarget() {
    if (!level.isTutorial) return null;

    if (level.tutorialStep === 0) return level.tutorialMarkers.driveZone;
    if (level.tutorialStep === 1) return level.tutorialMarkers.sprintZone;

    const crateA = level.crates.find((c) => c.id === 'A');
    const zoneA = level.checkpoints.find((cp) => cp.id === 'zone-a');
    const crateB = level.crates.find((c) => c.id === 'B');
    const zoneB = level.checkpoints.find((cp) => cp.id === 'zone-b');

    if (level.tutorialStep === 2 && crateA) {
      return { x: crateA.x + crateA.w / 2, y: crateA.y + crateA.h / 2 };
    }
    if (level.tutorialStep === 3 && zoneA) {
      return { x: zoneA.x + zoneA.w / 2, y: zoneA.y + zoneA.h / 2 };
    }
    if (level.tutorialStep === 4) {
      if (forklift.carrying && forklift.carrying.id === 'B' && zoneB) {
        return { x: zoneB.x + zoneB.w / 2, y: zoneB.y + zoneB.h / 2 };
      }
      if (crateB && crateB.state === 'WAITING') {
        return { x: crateB.x + crateB.w / 2, y: crateB.y + crateB.h / 2 };
      }
    }
    return null;
  }

  function checkWinOrLoss() {
    const deliveredCount = level.crates.filter((c) => c.state === 'DELIVERED').length;

    if (deliveredCount === level.crates.length) {
      const timeBonus = Math.round(level.timeRemaining) * SCORING.timeBonusPerSec;
      const batteryBonus = level.useBattery
        ? Math.round(level.battery) * SCORING.batteryBonusPerPct
        : 0;
      gameState.score += timeBonus + batteryBonus;

      if (currentLevelIndex === 0) {
        state = GAME_STATES.LEVEL_COMPLETE;
        if (typeof Sound !== 'undefined') Sound.playWin();
        l1Stats.innerHTML = buildStatBoxes([
          ['Time Remaining', formatTime(level.timeRemaining)],
          ['Time Bonus', `+${timeBonus}`],
          ['Crashes', String(gameState.crashes)],
          ['Total Score', String(gameState.score)]
        ]);
        showOverlay(overlayLevelComplete);
      } else {
        state = GAME_STATES.VICTORY;
        if (typeof Sound !== 'undefined') Sound.playWin();
        const stars = gameState.score >= 850 ? '★★★' : gameState.score >= 600 ? '★★☆' : '★☆☆';
        victoryStars.textContent = stars;
        victoryStats.innerHTML = buildStatBoxes([
          ['Time Remaining', formatTime(level.timeRemaining)],
          ['Battery Left', `${Math.round(level.battery)}%`],
          ['Crashes', String(gameState.crashes)],
          ['Final Score', String(gameState.score)]
        ]);
        showOverlay(overlayVictory);
      }
      updateBanner();
      syncHUD();
      return;
    }

    if (level.timeRemaining <= 0) {
      triggerGameOver(
        'Time Ran Out!',
        'The warehouse shift clock hit 00:00 before all cargo reached its checkpoints.'
      );
      return;
    }

    if (level.useBattery && level.battery <= 0) {
      triggerGameOver(
        'Battery Depleted!',
        'Your forklift ran out of power. Manage Sprint boosts and use the green Recharge Pad!'
      );
    }
  }

  function triggerGameOver(title, reason) {
    state = GAME_STATES.GAME_OVER;
    if (typeof Sound !== 'undefined') Sound.playLose();
    const deliveredCount = level.crates.filter((c) => c.state === 'DELIVERED').length;
    gameoverTitle.textContent = title;
    gameoverReason.textContent = reason;
    gameoverStats.innerHTML = buildStatBoxes([
      ['Level', level.name],
      ['Delivered', `${deliveredCount} / ${level.crates.length}`],
      ['Crashes', String(gameState.crashes)],
      ['Score', String(gameState.score)]
    ]);
    showOverlay(overlayGameover);
    updateBanner();
    syncHUD();
  }

  function buildStatBoxes(items) {
    return items
      .map(
        ([label, val]) =>
          `<div class="stat-box"><span class="label">${label}</span><span class="val">${val}</span></div>`
      )
      .join('');
  }

  function syncHUD() {
    const completedCps = level.checkpoints.filter((cp) => cp.completed).length;
    hudLevel.textContent = level.name;
    hudCheckpoints.textContent = `${completedCps} / ${level.checkpoints.length}`;
    hudCargo.textContent = forklift.carrying ? `CRATE ${forklift.carrying.label}` : 'NONE';
    hudCargo.style.color = forklift.carrying ? forklift.carrying.color : '#eef3f9';
    hudTimer.textContent = formatTime(level.timeRemaining);
    hudScore.textContent = String(gameState.score);

    if (state === GAME_STATES.MENU) {
      hudStatus.textContent = 'MENU';
    } else if (state === GAME_STATES.GAME_OVER) {
      hudStatus.textContent = 'FAILED';
    } else if (state === GAME_STATES.LEVEL_COMPLETE || state === GAME_STATES.VICTORY) {
      hudStatus.textContent = 'CLEARED';
    } else {
      hudStatus.textContent = forklift.statusText;
    }

    hudTimerBox.classList.remove('warning', 'critical');
    if (level.timeRemaining <= 10) {
      hudTimerBox.classList.add('critical');
    } else if (level.timeRemaining <= 30) {
      hudTimerBox.classList.add('warning');
    }

    // Speed meter (numeric km/h scale + bar)
    const absSpeed = Math.abs(forklift.speed);
    const kmh = Math.round(absSpeed * 0.1);
    const speedPct = Math.min(
      100,
      Math.round((absSpeed / (FORKLIFT_CONFIG.baseMaxSpeed * 1.5)) * 100)
    );
    hudSpeedNum.textContent = `${kmh} km/h`;
    hudSpeedBar.style.width = `${speedPct}%`;
    hudSpeedMode.textContent = forklift.speedMode;

    // Battery meter
    if (level.useBattery) {
      const pct = Math.round(level.battery);
      hudBatteryText.textContent = `${pct}%`;
      hudBatteryBar.style.width = `${pct}%`;
      if (pct > 50) {
        hudBatteryBar.style.backgroundColor = '#10b981';
        hudBatteryText.style.color = '#10b981';
      } else if (pct > 25) {
        hudBatteryBar.style.backgroundColor = '#f59e0b';
        hudBatteryText.style.color = '#f59e0b';
      } else {
        hudBatteryBar.style.backgroundColor = '#ef4444';
        hudBatteryText.style.color = '#ef4444';
      }
    } else {
      hudBatteryText.textContent = 'UNLIM';
      hudBatteryText.style.color = '#38bdf8';
      hudBatteryBar.style.width = '100%';
      hudBatteryBar.style.backgroundColor = '#38bdf8';
    }
  }

  function update(dt) {
    gameState.elapsedTime += dt;

    if (Input.wasRestartPressed()) {
      if (state === GAME_STATES.PLAYING || state === GAME_STATES.GAME_OVER) {
        startLevel(currentLevelIndex, currentLevelIndex === 0);
        return;
      }
    }

    if (state !== GAME_STATES.PLAYING) {
      return;
    }

    level.timeRemaining = Math.max(0, level.timeRemaining - dt);

    Entities.updateForklift(forklift, level, dt, gameState, effects);

    if (Input.wasActionPressed()) {
      Entities.handleCargoAction(forklift, level, gameState, effects);
    }

    Entities.updateSwitchesAndGates(forklift, level, dt, effects);
    Entities.updateEffects(effects, dt);
    updateTutorialProgress();
    updateBanner();
    syncHUD();
    checkWinOrLoss();
  }

  function loop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;

    update(dt);
    Renderer.render(
      ctx,
      level,
      forklift,
      effects,
      gameState.elapsedTime,
      getTutorialTarget()
    );
    Input.endFrame();

    requestAnimationFrame(loop);
  }

  // Button event wiring
  document.getElementById('btn-start-l1').addEventListener('click', () => startLevel(0, true));
  document.getElementById('btn-start-l2').addEventListener('click', () => startLevel(1, true));
  document.getElementById('btn-next-level').addEventListener('click', advanceToLevel2);
  document.getElementById('btn-replay-l1').addEventListener('click', () => startLevel(0, true));
  document.getElementById('btn-play-again').addEventListener('click', () => startLevel(0, true));
  document.getElementById('btn-replay-l2-win').addEventListener('click', () => startLevel(1, false));
  document.getElementById('btn-retry-level').addEventListener('click', () =>
    startLevel(currentLevelIndex, currentLevelIndex === 0)
  );
  document.getElementById('btn-restart-all').addEventListener('click', () => startLevel(0, true));
  document.getElementById('btn-hud-sound').addEventListener('click', () => {
    const isMuted = Sound.toggleMute();
    btnHudSound.textContent = isMuted ? '🔇' : '🔊';
  });
  document.getElementById('btn-hud-restart').addEventListener('click', () => {
    if (state === GAME_STATES.MENU) return;
    startLevel(currentLevelIndex, currentLevelIndex === 0);
  });

  // Boot
  Input.init();
  syncHUD();
  requestAnimationFrame(loop);
})();
