// HTML5 Canvas 2D renderer for Forklift Sprint (G0262)

const Renderer = (() => {
  function render(ctx, level, forklift, effects, timeSec, tutorialTarget) {
    ctx.save();

    // Screen micro-shake on hard collision
    if (effects.shake > 0) {
      const mag = effects.shake * 28;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    drawFloor(ctx);
    drawZones(ctx, level.zones, timeSec);
    drawChargePads(ctx, level.chargePads, forklift.onChargePad, timeSec);
    drawSwitchCables(ctx, level.switches, level.gates, timeSec);
    drawCheckpoints(ctx, level.checkpoints, forklift, timeSec);
    drawSwitches(ctx, level.switches, level.gates, timeSec);
    drawTutorialMarker(ctx, level, timeSec);
    drawWallsAndShelves(ctx, level.walls);
    drawGates(ctx, level.gates, timeSec);
    drawCrates(ctx, level.crates, forklift, timeSec);
    drawForklift(ctx, forklift);
    drawCarriedCrate(ctx, forklift.carrying);
    drawTutorialGuideArrow(ctx, forklift, tutorialTarget, timeSec);
    drawParticles(ctx, effects.particles);
    drawFloatingTexts(ctx, effects.texts);

    ctx.restore();
  }

  function drawFloor(ctx) {
    ctx.fillStyle = COLORS.floor;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.strokeStyle = COLORS.floorGrid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 40; x < CANVAS_WIDTH; x += 40) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_HEIGHT);
    }
    for (let y = 40; y < CANVAS_HEIGHT; y += 40) {
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
    }
    ctx.stroke();

    // Subtle industrial warehouse pathway centerlines
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.14)';
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 14]);
    ctx.beginPath();
    ctx.moveTo(40, 490);
    ctx.lineTo(920, 490);
    ctx.moveTo(40, 290);
    ctx.lineTo(920, 290);
    ctx.moveTo(40, 100);
    ctx.lineTo(920, 100);
    ctx.stroke();
    ctx.restore();
  }

  function drawZones(ctx, zones, timeSec) {
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      ctx.save();
      if (z.type === 'BOOST') {
        ctx.fillStyle = COLORS.boostZone;
        ctx.fillRect(z.x, z.y, z.w, z.h);
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(z.x, z.y, z.w, z.h);

        // Animated chevrons
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.75)';
        ctx.lineWidth = 2.5;
        const offset = (timeSec * 45) % 24;
        for (let cx = z.x + 12 + offset; cx < z.x + z.w - 10; cx += 24) {
          const midY = z.y + z.h / 2;
          ctx.beginPath();
          ctx.moveTo(cx - 6, midY - 9);
          ctx.lineTo(cx + 3, midY);
          ctx.lineTo(cx - 6, midY + 9);
          ctx.stroke();
        }

        ctx.fillStyle = '#6ee7b7';
        ctx.font = 'bold 10px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(z.label, z.x + z.w / 2, z.y + 12);
      } else if (z.type === 'OIL') {
        ctx.fillStyle = COLORS.oilZone;
        ctx.beginPath();
        ctx.roundRect(z.x, z.y, z.w, z.h, 14);
        ctx.fill();
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#fca5a5';
        ctx.font = 'bold 10px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(z.label, z.x + z.w / 2, z.y + z.h / 2 + 4);
      }
      ctx.restore();
    }
  }

  function drawChargePads(ctx, pads, active, timeSec) {
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      ctx.save();
      const pulse = active ? 0.35 + Math.sin(timeSec * 8) * 0.12 : 0.22;
      ctx.fillStyle = `rgba(34, 197, 94, ${pulse})`;
      ctx.fillRect(p.x, p.y, p.w, p.h);

      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(p.x, p.y, p.w, p.h);
      ctx.setLineDash([]);

      // Lightning bolt icon
      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2 - 4;
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.moveTo(cx + 3, cy - 12);
      ctx.lineTo(cx - 7, cy + 2);
      ctx.lineTo(cx, cy + 2);
      ctx.lineTo(cx - 3, cy + 12);
      ctx.lineTo(cx + 7, cy - 2);
      ctx.lineTo(cx, cy - 2);
      ctx.closePath();
      ctx.fill();

      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RECHARGE', cx, p.y + p.h - 8);
      ctx.restore();
    }
  }

  function drawSwitchCables(ctx, switches, gates, timeSec) {
    for (let i = 0; i < switches.length; i++) {
      const sw = switches[i];
      const gate = gates.find((g) => g.id === sw.gateId);
      if (!gate) continue;

      ctx.save();
      ctx.strokeStyle = gate.open ? sw.color : 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = gate.open ? 3 : 2;
      ctx.setLineDash([8, 6]);
      if (gate.open) {
        ctx.lineDashOffset = -timeSec * 28;
      }
      ctx.beginPath();
      ctx.moveTo(sw.x, sw.y);
      ctx.lineTo(gate.x + gate.w / 2, gate.y + gate.h / 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawCheckpoints(ctx, checkpoints, forklift, timeSec) {
    let nextOrder = Infinity;
    for (let i = 0; i < checkpoints.length; i++) {
      if (!checkpoints[i].completed && checkpoints[i].order < nextOrder) {
        nextOrder = checkpoints[i].order;
      }
    }

    for (let i = 0; i < checkpoints.length; i++) {
      const cp = checkpoints[i];
      const isNext = !cp.completed && cp.order === nextOrder;
      const isTargetMatch =
        isNext &&
        forklift.deliverableCheckpoint === cp &&
        forklift.carrying &&
        forklift.carrying.targetId === cp.id;

      ctx.save();
      const alpha = cp.completed ? 0.25 : isTargetMatch ? 0.34 : isNext ? 0.18 : 0.1;
      ctx.fillStyle = hexToRgba(cp.color, alpha);
      ctx.fillRect(cp.x, cp.y, cp.w, cp.h);

      // Wooden pallet bay slats inside checkpoint
      ctx.strokeStyle = 'rgba(180, 130, 70, 0.22)';
      ctx.lineWidth = 3;
      for (let py = cp.y + 24; py < cp.y + cp.h - 14; py += 14) {
        ctx.beginPath();
        ctx.moveTo(cp.x + 12, py);
        ctx.lineTo(cp.x + cp.w - 12, py);
        ctx.stroke();
      }

      ctx.strokeStyle = isTargetMatch ? '#34d399' : cp.color;
      ctx.lineWidth = isTargetMatch ? 3.5 : isNext ? 2.5 : 1.5;
      ctx.setLineDash(cp.completed ? [] : [7, 5]);
      ctx.strokeRect(cp.x, cp.y, cp.w, cp.h);
      ctx.setLineDash([]);

      // Order & Zone Label
      ctx.fillStyle = cp.completed ? '#34d399' : cp.color;
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`#${cp.order} ${cp.label}`, cp.x + cp.w / 2, cp.y + 15);

      if (cp.completed) {
        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 11px Segoe UI, sans-serif';
        ctx.fillText('DONE ✓', cp.x + cp.w / 2, cp.y + cp.h - 8);
      } else if (isTargetMatch) {
        const bob = Math.sin(timeSec * 7) * 2;
        ctx.fillStyle = '#ecfdf5';
        ctx.font = 'bold 11px Segoe UI, sans-serif';
        ctx.fillText('PRESS SPACE', cp.x + cp.w / 2, cp.y + cp.h - 10 + bob);
      } else if (isNext) {
        const pulseAlpha = 0.65 + Math.sin(timeSec * 5) * 0.35;
        ctx.fillStyle = hexToRgba('#fde68a', pulseAlpha);
        ctx.font = 'bold 10px Segoe UI, sans-serif';
        ctx.fillText('NEXT STOP', cp.x + cp.w / 2, cp.y + cp.h - 8);
      }
      ctx.restore();
    }
  }

  function drawSwitches(ctx, switches, gates, timeSec) {
    for (let i = 0; i < switches.length; i++) {
      const sw = switches[i];
      const gate = gates.find((g) => g.id === sw.gateId);
      const isOpen = gate ? gate.open : false;

      ctx.save();
      // Outer pad
      ctx.fillStyle = hexToRgba(sw.color, isOpen ? 0.38 : 0.16);
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Timed arc indicator
      if (sw.mode === 'TIMED' && gate && gate.open && gate.timer > 0) {
        const frac = gate.timer / sw.duration;
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        ctx.stroke();
      } else if (!isOpen) {
        const pulseR = sw.r + 3 + Math.sin(timeSec * 4) * 2;
        ctx.strokeStyle = hexToRgba(sw.color, 0.35);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, pulseR, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(sw.label, sw.x, sw.y + 4);

      ctx.fillStyle = sw.color;
      ctx.font = 'bold 9px Segoe UI, sans-serif';
      ctx.fillText(sw.mode === 'TIMED' ? `${sw.duration}s GATE` : 'SWITCH', sw.x, sw.y + sw.r + 13);
      ctx.restore();
    }
  }

  function drawWallsAndShelves(ctx, walls) {
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      ctx.save();
      if (w.kind === 'shelf') {
        ctx.fillStyle = COLORS.shelf;
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeStyle = COLORS.shelfBorder;
        ctx.lineWidth = 2;
        ctx.strokeRect(w.x, w.y, w.w, w.h);

        // Storage rack slats
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.lineWidth = 2;
        if (w.w > w.h) {
          for (let sx = w.x + 28; sx < w.x + w.w - 10; sx += 36) {
            ctx.beginPath();
            ctx.moveTo(sx, w.y + 3);
            ctx.lineTo(sx, w.y + w.h - 3);
            ctx.stroke();
          }
        } else {
          for (let sy = w.y + 28; sy < w.y + w.h - 10; sy += 36) {
            ctx.beginPath();
            ctx.moveTo(w.x + 3, sy);
            ctx.lineTo(w.x + w.w - 3, sy);
            ctx.stroke();
          }
        }
      } else {
        ctx.fillStyle = COLORS.wall;
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeStyle = COLORS.wallTop;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(w.x, w.y, w.w, w.h);
      }
      ctx.restore();
    }
  }

  function drawGates(ctx, gates, timeSec) {
    for (let i = 0; i < gates.length; i++) {
      const g = gates[i];
      ctx.save();
      if (g.open) {
        // Open doorway track
        ctx.fillStyle = hexToRgba(g.color, 0.12);
        ctx.fillRect(g.x, g.y, g.w, g.h);
        ctx.strokeStyle = hexToRgba(g.color, 0.5);
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(g.x, g.y, g.w, g.h);
        ctx.setLineDash([]);

        if (g.timer > 0) {
          const blink = g.timer < 3 && Math.floor(timeSec * 8) % 2 === 0;
          ctx.fillStyle = blink ? '#ef4444' : '#fde68a';
          ctx.font = 'bold 11px Segoe UI, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${g.timer.toFixed(1)}s`, g.x + g.w / 2, g.y + g.h / 2 + 4);
        }
      } else {
        // Locked solid security gate
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(g.x, g.y, g.w, g.h);
        ctx.strokeStyle = g.color;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(g.x, g.y, g.w, g.h);

        ctx.fillStyle = g.color;
        ctx.font = 'bold 11px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (g.h > g.w) {
          ctx.translate(g.x + g.w / 2, g.y + g.h / 2);
          ctx.rotate(-Math.PI / 2);
          ctx.fillText(`${g.label} LOCKED`, 0, 0);
        } else {
          ctx.fillText(`${g.label} LOCKED`, g.x + g.w / 2, g.y + g.h / 2);
        }
      }
      ctx.restore();
    }
  }

  function drawCrateShape(ctx, crate) {
    const cx = crate.x + crate.w / 2;
    const cy = crate.y + crate.h / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(crate.angle || 0);

    const hw = crate.w / 2;
    const hh = crate.h / 2;

    // Wooden pallet underneath crate
    ctx.fillStyle = '#b48246';
    ctx.fillRect(-hw - 3, -hh - 3, crate.w + 6, 3);
    ctx.fillRect(-hw - 3, hh, crate.w + 6, 3);

    // Crate body
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-hw, -hh, crate.w, crate.h);

    // Colored top/trim
    ctx.strokeStyle = crate.color;
    ctx.lineWidth = 3;
    ctx.strokeRect(-hw, -hh, crate.w, crate.h);

    // Diagonal brace
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-hw + 3, -hh + 3);
    ctx.lineTo(hw - 3, hh - 3);
    ctx.stroke();

    // Label badge
    ctx.fillStyle = crate.color;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(crate.label, 0, 1);

    ctx.restore();
  }

  function drawCrates(ctx, crates, forklift, timeSec) {
    for (let i = 0; i < crates.length; i++) {
      const c = crates[i];
      if (c.state === 'CARRIED') continue;

      drawCrateShape(ctx, c);

      if (forklift.nearbyCrate === c && c.state === 'WAITING') {
        const cx = c.x + c.w / 2;
        const cy = c.y + c.h / 2;
        ctx.save();
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 22 + Math.sin(timeSec * 8) * 2, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.fillRect(cx - 34, cy - 36, 68, 16);
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 10px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SPACE: LIFT', cx, cy - 24);
        ctx.restore();
      }
    }
  }

  function drawCarriedCrate(ctx, crate) {
    if (!crate) return;
    drawCrateShape(ctx, crate);
  }

  function drawForklift(ctx, forklift) {
    ctx.save();
    ctx.translate(forklift.x, forklift.y);
    ctx.rotate(forklift.angle);

    // Subtle headlight cone
    const grad = ctx.createLinearGradient(14, 0, 72, 0);
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
    grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(14, -8);
    ctx.lineTo(72, -24);
    ctx.lineTo(72, 24);
    ctx.lineTo(14, 8);
    ctx.closePath();
    ctx.fill();

    // Front steel fork prongs
    ctx.fillStyle = COLORS.forkProngs;
    ctx.fillRect(14, -9, 19, 3.5);
    ctx.fillRect(14, 5.5, 19, 3.5);
    // Fork carriage bar
    ctx.fillStyle = '#64748b';
    ctx.fillRect(13, -12, 4, 24);

    // Tires
    ctx.fillStyle = '#090d14';
    ctx.fillRect(-15, -16, 10, 4);
    ctx.fillRect(-15, 12, 10, 4);
    ctx.fillRect(4, -16, 10, 4);
    ctx.fillRect(4, 12, 10, 4);

    // Main chassis
    ctx.fillStyle = COLORS.forkliftBody;
    ctx.beginPath();
    ctx.roundRect(-16, -13, 30, 26, 5);
    ctx.fill();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Rear counterweight stripe
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-16, -11, 5, 22);

    // Roll-cage cab roof
    ctx.fillStyle = COLORS.forkliftCab;
    ctx.beginPath();
    ctx.roundRect(-7, -9, 15, 18, 3);
    ctx.fill();

    // Safety beacon light
    ctx.fillStyle = forklift.speedMode === 'SPRINT' ? '#38bdf8' : '#fbbf24';
    ctx.beginPath();
    ctx.arc(-2, 0, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawTutorialMarker(ctx, level, timeSec) {
    if (!level.isTutorial || !level.tutorialMarkers) return;

    let marker = null;
    if (level.tutorialStep === 0) marker = level.tutorialMarkers.driveZone;
    if (level.tutorialStep === 1) marker = level.tutorialMarkers.sprintZone;
    if (!marker) return;

    ctx.save();
    const r = marker.r + Math.sin(timeSec * 5) * 4;
    ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
    ctx.beginPath();
    ctx.arc(marker.x, marker.y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#6ee7b7';
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(marker.label, marker.x, marker.y + 4);
    ctx.restore();
  }

  function drawTutorialGuideArrow(ctx, forklift, target, timeSec) {
    if (!target) return;
    const dx = target.x - forklift.x;
    const dy = target.y - forklift.y;
    const d = Math.hypot(dx, dy);
    if (d < 55) return;

    const a = Math.atan2(dy, dx);
    const orbit = 38 + Math.sin(timeSec * 6) * 3;
    const ax = forklift.x + Math.cos(a) * orbit;
    const ay = forklift.y + Math.sin(a) * orbit;

    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(a);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-5, -6);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawParticles(ctx, particles) {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawFloatingTexts(ctx, texts) {
    for (let i = 0; i < texts.length; i++) {
      const t = texts[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, t.life / t.maxLife));
      ctx.font = 'bold 13px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(t.text, t.x + 1, t.y + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  return {
    render
  };
})();
