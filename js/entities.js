// Forklift, cargo, switches, gates, and visual FX update logic

const Entities = (() => {
  function createForklift(spawn) {
    return {
      x: spawn.x,
      y: spawn.y,
      angle: spawn.angle,
      speed: 0,
      maxCurrentSpeed: FORKLIFT_CONFIG.baseMaxSpeed,
      speedMode: 'IDLE',
      statusText: 'DRIVING',
      carrying: null,
      crashCooldown: 0,
      onZone: null,
      onChargePad: false,
      nearbyCrate: null,
      deliverableCheckpoint: null
    };
  }

  function getNextCheckpoint(level) {
    let next = null;
    for (let i = 0; i < level.checkpoints.length; i++) {
      const cp = level.checkpoints[i];
      if (!cp.completed && (!next || cp.order < next.order)) {
        next = cp;
      }
    }
    return next;
  }

  function getForkTip(forklift) {
    return {
      x: forklift.x + Math.cos(forklift.angle) * 26,
      y: forklift.y + Math.sin(forklift.angle) * 26
    };
  }

  function getCarriedCrateCenter(forklift) {
    return {
      x: forklift.x + Math.cos(forklift.angle) * FORKLIFT_CONFIG.forkOffset,
      y: forklift.y + Math.sin(forklift.angle) * FORKLIFT_CONFIG.forkOffset
    };
  }

  function getSolidRects(level) {
    const solids = [...level.walls];
    for (let i = 0; i < level.gates.length; i++) {
      if (!level.gates[i].open) {
        solids.push(level.gates[i]);
      }
    }
    return solids;
  }

  function isForkliftOverlappingRect(forklift, rect) {
    if (Physics.circleRectOverlap(forklift.x, forklift.y, FORKLIFT_CONFIG.radius + 2, rect)) {
      return true;
    }
    if (forklift.carrying) {
      const c = getCarriedCrateCenter(forklift);
      if (Physics.circleRectOverlap(c.x, c.y, FORKLIFT_CONFIG.cargoRadius + 2, rect)) {
        return true;
      }
    }
    return false;
  }

  function spawnParticles(effects, x, y, color, count, speed = 90) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.35 + Math.random() * 0.65) * speed;
      effects.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 2.5 + Math.random() * 3,
        color
      });
    }
  }

  function spawnFloatingText(effects, x, y, text, color = '#f8fafc') {
    effects.texts.push({
      x,
      y,
      text,
      color,
      life: 1.25,
      maxLife: 1.25
    });
  }

  function updateForklift(forklift, level, dt, gameState, effects) {
    if (forklift.crashCooldown > 0) {
      forklift.crashCooldown = Math.max(0, forklift.crashCooldown - dt);
    }

    // Detect floor zones (Oil / Express Boost)
    forklift.onZone = null;
    for (let i = 0; i < level.zones.length; i++) {
      if (Physics.pointInRect(forklift.x, forklift.y, level.zones[i])) {
        forklift.onZone = level.zones[i].type;
        break;
      }
    }

    // Detect Recharge Pad
    forklift.onChargePad = false;
    for (let i = 0; i < level.chargePads.length; i++) {
      if (Physics.pointInRect(forklift.x, forklift.y, level.chargePads[i])) {
        forklift.onChargePad = true;
        break;
      }
    }

    // Determine effective speed cap & speed mode label
    const canSprint = Input.isSprint() && (!level.useBattery || level.battery > 0.5);
    let maxSpeed = FORKLIFT_CONFIG.baseMaxSpeed;
    let mode = 'CRUISE';

    if (forklift.carrying) {
      maxSpeed *= FORKLIFT_CONFIG.loadedFactor;
      mode = 'LOADED';
    }
    if (canSprint && (Input.isForward() || Input.isBackward())) {
      maxSpeed *= FORKLIFT_CONFIG.sprintFactor;
      mode = 'SPRINT';
    }
    if (forklift.onZone === 'OIL') {
      maxSpeed *= FORKLIFT_CONFIG.oilSlowFactor;
      mode = 'OIL SLOW';
      if (Math.abs(forklift.speed) > 40 && typeof Sound !== 'undefined') {
        Sound.playSpeedWarning();
      }
    } else if (forklift.onZone === 'BOOST') {
      maxSpeed *= FORKLIFT_CONFIG.boostZoneFactor;
      mode = 'EXPRESS';
    }

    forklift.maxCurrentSpeed = maxSpeed;

    // Turning
    let turnDir = 0;
    if (Input.isLeft()) turnDir -= 1;
    if (Input.isRight()) turnDir += 1;
    const turnScale = forklift.carrying ? FORKLIFT_CONFIG.loadedTurnFactor : 1;
    forklift.angle += turnDir * FORKLIFT_CONFIG.turnSpeed * turnScale * dt;

    // Acceleration / Braking / Friction
    const forward = Input.isForward();
    const backward = Input.isBackward();

    if (forward && !backward) {
      const accelBoost = canSprint ? 1.35 : 1;
      forklift.speed += FORKLIFT_CONFIG.accel * accelBoost * dt;
    } else if (backward && !forward) {
      forklift.speed -= FORKLIFT_CONFIG.reverseAccel * dt;
    } else {
      // Smooth exponential drag toward 0
      forklift.speed *= Math.max(0, 1 - FORKLIFT_CONFIG.friction * dt);
      if (Math.abs(forklift.speed) < 3) forklift.speed = 0;
    }

    const maxRev = maxSpeed * FORKLIFT_CONFIG.reverseFactor;
    forklift.speed = Physics.clamp(forklift.speed, -maxRev, maxSpeed);

    if (Math.abs(forklift.speed) < 5) {
      forklift.speedMode = forklift.onChargePad ? 'CHARGING' : 'IDLE';
    } else {
      forklift.speedMode = mode;
    }

    // Battery resource update (Level 2)
    if (level.useBattery) {
      if (forklift.onChargePad) {
        level.battery = Math.min(
          RESOURCE_CONFIG.maxBattery,
          level.battery + RESOURCE_CONFIG.rechargePerSec * dt
        );
      } else {
        const isMoving = Math.abs(forklift.speed) > 10;
        let drain = RESOURCE_CONFIG.idleDrainPerSec;
        if (isMoving) {
          drain = canSprint
            ? RESOURCE_CONFIG.sprintDrainPerSec
            : RESOURCE_CONFIG.driveDrainPerSec;
        }
        level.battery = Math.max(0, level.battery - drain * dt);
        if (level.battery > 0 && level.battery <= 20 && typeof Sound !== 'undefined') {
          Sound.playLowBattery();
        }
      }
    }

    // Update HUD status text
    if (forklift.onChargePad) {
      forklift.statusText = 'RECHARGING';
    } else if (forklift.onZone === 'OIL') {
      forklift.statusText = 'OIL HAZARD';
    } else if (forklift.carrying) {
      forklift.statusText = `CARRYING ${forklift.carrying.label}`;
    } else if (canSprint && Math.abs(forklift.speed) > 20) {
      forklift.statusText = 'SPRINTING';
    } else {
      forklift.statusText = Math.abs(forklift.speed) > 8 ? 'DRIVING' : 'STANDBY';
    }

    // Sprint / Boost exhaust trail particles
    if (Math.abs(forklift.speed) > 160 && (canSprint || forklift.onZone === 'BOOST')) {
      if (Math.random() < 0.45) {
        const rearX = forklift.x - Math.cos(forklift.angle) * 18;
        const rearY = forklift.y - Math.sin(forklift.angle) * 18;
        spawnParticles(
          effects,
          rearX,
          rearY,
          forklift.onZone === 'BOOST' ? '#10b981' : '#38bdf8',
          1,
          35
        );
      }
    }

    // Axis-separated movement + collision resolution for smooth wall sliding
    const solidRects = getSolidRects(level);
    const vx = Math.cos(forklift.angle) * forklift.speed;
    const vy = Math.sin(forklift.angle) * forklift.speed;
    const impactSpeed = Math.abs(forklift.speed);

    let collided = false;

    // Move X
    forklift.x += vx * dt;
    const resX = Physics.resolveCircleAgainstRects(
      forklift.x,
      forklift.y,
      FORKLIFT_CONFIG.radius,
      solidRects
    );
    forklift.x = resX.x;
    forklift.y = resX.y;
    if (resX.collided) collided = true;

    // Move Y
    forklift.y += vy * dt;
    const resY = Physics.resolveCircleAgainstRects(
      forklift.x,
      forklift.y,
      FORKLIFT_CONFIG.radius,
      solidRects
    );
    forklift.x = resY.x;
    forklift.y = resY.y;
    if (resY.collided) collided = true;

    // Also keep carried cargo out of solid walls/gates
    if (forklift.carrying) {
      const cargoPos = getCarriedCrateCenter(forklift);
      const cargoRes = Physics.resolveCircleAgainstRects(
        cargoPos.x,
        cargoPos.y,
        FORKLIFT_CONFIG.cargoRadius,
        solidRects
      );
      if (cargoRes.collided) {
        forklift.x += cargoRes.x - cargoPos.x;
        forklift.y += cargoRes.y - cargoPos.y;
        const bodyFix = Physics.resolveCircleAgainstRects(
          forklift.x,
          forklift.y,
          FORKLIFT_CONFIG.radius,
          solidRects
        );
        forklift.x = bodyFix.x;
        forklift.y = bodyFix.y;
        collided = true;
      }

      // Sync carried crate position
      const finalCargo = getCarriedCrateCenter(forklift);
      forklift.carrying.x = finalCargo.x - forklift.carrying.w / 2;
      forklift.carrying.y = finalCargo.y - forklift.carrying.h / 2;
      forklift.carrying.angle = forklift.angle;
    }

    // Handle hard collision penalty & visual feedback
    if (collided) {
      forklift.speed *= 0.45;
      if (impactSpeed > 85 && forklift.crashCooldown <= 0) {
        forklift.crashCooldown = SCORING.crashCooldown;
        gameState.crashes += 1;
        gameState.score = Math.max(0, gameState.score - SCORING.crashPenalty);
        effects.shake = 0.18;
        forklift.statusText = 'COLLISION!';
        if (typeof Sound !== 'undefined') Sound.playCrash();

        if (level.useBattery) {
          level.battery = Math.max(0, level.battery - RESOURCE_CONFIG.crashBatteryPenalty);
          spawnFloatingText(effects, forklift.x, forklift.y - 24, '-15 pts  -4% BATT', '#ef4444');
        } else {
          spawnFloatingText(effects, forklift.x, forklift.y - 24, '-15 pts CRASH!', '#ef4444');
        }
        spawnParticles(effects, forklift.x, forklift.y, '#fbbf24', 8, 120);
      }
    }

    // Detect nearby waiting crate or deliverable checkpoint for prompts
    forklift.nearbyCrate = null;
    forklift.deliverableCheckpoint = null;

    if (!forklift.carrying) {
      const tip = getForkTip(forklift);
      let bestDist = FORKLIFT_CONFIG.pickupRange;
      for (let i = 0; i < level.crates.length; i++) {
        const c = level.crates[i];
        if (c.state !== 'WAITING') continue;
        const cx = c.x + c.w / 2;
        const cy = c.y + c.h / 2;
        const d = Physics.dist(tip.x, tip.y, cx, cy);
        if (d < bestDist) {
          bestDist = d;
          forklift.nearbyCrate = c;
        }
      }
    } else {
      const pos = getCarriedCrateCenter(forklift);
      for (let i = 0; i < level.checkpoints.length; i++) {
        const cp = level.checkpoints[i];
        const padded = { x: cp.x - 8, y: cp.y - 8, w: cp.w + 16, h: cp.h + 16 };
        if (Physics.pointInRect(pos.x, pos.y, padded)) {
          forklift.deliverableCheckpoint = cp;
          break;
        }
      }
    }
  }

  function handleCargoAction(forklift, level, gameState, effects) {
    if (!forklift.carrying) {
      if (forklift.nearbyCrate) {
        forklift.carrying = forklift.nearbyCrate;
        forklift.carrying.state = 'CARRIED';
        if (typeof Sound !== 'undefined') Sound.playPickup();
        spawnParticles(
          effects,
          forklift.carrying.x + forklift.carrying.w / 2,
          forklift.carrying.y + forklift.carrying.h / 2,
          forklift.carrying.color,
          8,
          75
        );
        spawnFloatingText(
          effects,
          forklift.x,
          forklift.y - 28,
          `Lifted Crate ${forklift.carrying.label}`,
          '#fde68a'
        );
      }
      return;
    }

    // Carrying a crate: try delivering to checkpoint or dropping cleanly on floor
    const crate = forklift.carrying;
    const cp = forklift.deliverableCheckpoint;
    const nextCp = getNextCheckpoint(level);

    if (cp) {
      if (cp.id !== crate.targetId) {
        const targetZone = level.checkpoints.find((z) => z.id === crate.targetId);
        if (typeof Sound !== 'undefined') Sound.playError();
        spawnFloatingText(
          effects,
          forklift.x,
          forklift.y - 30,
          `Wrong Zone! Take to ${targetZone ? targetZone.label : 'Target'}`,
          '#f87171'
        );
        return;
      }

      if (nextCp && cp.id !== nextCp.id) {
        if (typeof Sound !== 'undefined') Sound.playError();
        spawnFloatingText(
          effects,
          forklift.x,
          forklift.y - 30,
          `Order Error! Complete ${nextCp.label} first!`,
          '#fbbf24'
        );
        return;
      }

      if (!cp.completed) {
        crate.state = 'DELIVERED';
        crate.angle = 0;
        crate.x = cp.x + (cp.w - crate.w) / 2;
        crate.y = cp.y + (cp.h - crate.h) / 2;
        cp.completed = true;
        forklift.carrying = null;

        if (typeof Sound !== 'undefined') Sound.playDeliver();
        gameState.score += SCORING.crateDeliver;
        spawnParticles(effects, cp.x + cp.w / 2, cp.y + cp.h / 2, cp.color, 18, 130);
        spawnFloatingText(
          effects,
          cp.x + cp.w / 2,
          cp.y - 10,
          `+${SCORING.crateDeliver} CHECKPOINT ${cp.order} OK!`,
          '#34d399'
        );
        return;
      }
    }

    // Drop on floor if not colliding with walls/gates
    const pos = getCarriedCrateCenter(forklift);
    const solidRects = getSolidRects(level);
    const blocked = solidRects.some((r) =>
      Physics.circleRectOverlap(pos.x, pos.y, FORKLIFT_CONFIG.cargoRadius, r)
    );

    if (blocked) {
      if (typeof Sound !== 'undefined') Sound.playError();
      spawnFloatingText(effects, forklift.x, forklift.y - 28, 'Cannot drop inside wall!', '#f87171');
      return;
    }

    crate.state = 'WAITING';
    crate.angle = 0;
    forklift.carrying = null;
    if (typeof Sound !== 'undefined') Sound.playDrop();
    spawnFloatingText(effects, forklift.x, forklift.y - 26, `Dropped Crate ${crate.label}`, '#cbd5e1');
  }

  function updateSwitchesAndGates(forklift, level, dt, effects) {
    for (let i = 0; i < level.switches.length; i++) {
      const sw = level.switches[i];
      const inside = Physics.dist(forklift.x, forklift.y, sw.x, sw.y) <= sw.r + 12;

      if (inside && !sw.playerInside) {
        const gate = level.gates.find((g) => g.id === sw.gateId);
        if (gate) {
          if (sw.mode === 'TOGGLE') {
            if (gate.open && isForkliftOverlappingRect(forklift, gate)) {
              spawnFloatingText(effects, sw.x, sw.y - 26, 'Clear gate doorway first!', '#fbbf24');
            } else {
              gate.open = !gate.open;
              sw.active = gate.open;
              if (typeof Sound !== 'undefined') Sound.playSwitch();
              spawnParticles(effects, sw.x, sw.y, sw.color, 10, 90);
              spawnFloatingText(
                effects,
                gate.x + gate.w / 2,
                gate.y - 10,
                `Gate ${gate.label} ${gate.open ? 'OPEN' : 'LOCKED'}`,
                sw.color
              );
            }
          } else if (sw.mode === 'TIMED') {
            gate.open = true;
            gate.timer = sw.duration;
            sw.active = true;
            if (typeof Sound !== 'undefined') Sound.playSwitch();
            spawnParticles(effects, sw.x, sw.y, sw.color, 12, 100);
            spawnFloatingText(
              effects,
              sw.x,
              sw.y - 28,
              `Gate ${gate.label} OPEN (${sw.duration}s)!`,
              '#fb923c'
            );
          }
        }
      }
      sw.playerInside = inside;
    }

    // Update timed gates
    for (let i = 0; i < level.gates.length; i++) {
      const gate = level.gates[i];
      if (gate.open && gate.timer > 0) {
        gate.timer -= dt;
        if (gate.timer <= 0) {
          // Safety hold: never crush the forklift inside a closing gate
          if (isForkliftOverlappingRect(forklift, gate)) {
            gate.timer = 0.25;
          } else {
            gate.open = false;
            gate.timer = 0;
            const linkedSwitch = level.switches.find((s) => s.gateId === gate.id);
            if (linkedSwitch) linkedSwitch.active = false;
            spawnFloatingText(
              effects,
              gate.x + gate.w / 2,
              gate.y - 10,
              `Gate ${gate.label} CLOSED`,
              '#f87171'
            );
          }
        }
      }
    }
  }

  function updateEffects(effects, dt) {
    if (effects.shake > 0) {
      effects.shake = Math.max(0, effects.shake - dt);
    }

    for (let i = effects.particles.length - 1; i >= 0; i--) {
      const p = effects.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) effects.particles.splice(i, 1);
    }

    for (let i = effects.texts.length - 1; i >= 0; i--) {
      const t = effects.texts[i];
      t.y -= 24 * dt;
      t.life -= dt;
      if (t.life <= 0) effects.texts.splice(i, 1);
    }
  }

  return {
    createForklift,
    getCarriedCrateCenter,
    getNextCheckpoint,
    spawnParticles,
    spawnFloatingText,
    updateForklift,
    handleCargoAction,
    updateSwitchesAndGates,
    updateEffects
  };
})();
