// Procedural Web Audio API sound effects for Forklift Sprint (G0262)
// Uses zero external audio files; unlocks automatically on user button click.

const Sound = (() => {
  let ctx = null;
  let muted = false;
  let lastWarningTime = 0;

  function ensureContext() {
    if (muted || typeof window === 'undefined') return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = 'sine', volume = 0.12, delay = 0) {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playPickup() {
    tone(320, 0.08, 'triangle', 0.14, 0);
    tone(480, 0.1, 'triangle', 0.12, 0.06);
  }

  function playDrop() {
    tone(260, 0.09, 'triangle', 0.11, 0);
  }

  function playDeliver() {
    tone(523.25, 0.1, 'sine', 0.14, 0);
    tone(659.25, 0.1, 'sine', 0.14, 0.08);
    tone(783.99, 0.18, 'sine', 0.16, 0.16);
  }

  function playError() {
    tone(180, 0.12, 'sawtooth', 0.1, 0);
    tone(140, 0.16, 'sawtooth', 0.1, 0.11);
  }

  function playCrash() {
    tone(110, 0.14, 'square', 0.13, 0);
    tone(75, 0.18, 'sawtooth', 0.11, 0.03);
  }

  function playSwitch() {
    tone(620, 0.07, 'square', 0.09, 0);
    tone(880, 0.11, 'triangle', 0.1, 0.06);
  }

  function playSpeedWarning() {
    const now = performance.now();
    if (now - lastWarningTime < 1400) return;
    lastWarningTime = now;
    tone(440, 0.07, 'triangle', 0.07, 0);
    tone(360, 0.09, 'triangle', 0.07, 0.08);
  }

  function playLowBattery() {
    const now = performance.now();
    if (now - lastWarningTime < 1800) return;
    lastWarningTime = now;
    tone(300, 0.08, 'square', 0.06, 0);
  }

  function playWin() {
    tone(523.25, 0.12, 'triangle', 0.14, 0);
    tone(659.25, 0.12, 'triangle', 0.14, 0.1);
    tone(783.99, 0.12, 'triangle', 0.14, 0.2);
    tone(1046.5, 0.28, 'triangle', 0.16, 0.3);
  }

  function playLose() {
    tone(330, 0.16, 'sawtooth', 0.1, 0);
    tone(261.6, 0.18, 'sawtooth', 0.1, 0.15);
    tone(196, 0.3, 'sawtooth', 0.11, 0.32);
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return {
    playPickup,
    playDrop,
    playDeliver,
    playError,
    playCrash,
    playSwitch,
    playSpeedWarning,
    playLowBattery,
    playWin,
    playLose,
    toggleMute,
    isMuted
  };
})();
