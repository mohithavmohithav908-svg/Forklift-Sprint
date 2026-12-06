// Keyboard input manager with continuous key state and single-press triggers

const Input = (() => {
  const held = new Set();
  const justPressed = new Set();

  const PREVENT_SCROLL_CODES = new Set([
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Space'
  ]);

  function init() {
    window.addEventListener('keydown', (e) => {
      if (PREVENT_SCROLL_CODES.has(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat && !held.has(e.code)) {
        justPressed.add(e.code);
      }
      held.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      held.delete(e.code);
    });

    window.addEventListener('blur', () => {
      held.clear();
      justPressed.clear();
    });
  }

  function isDown(code) {
    return held.has(code);
  }

  function isForward() {
    return held.has('KeyW') || held.has('ArrowUp');
  }

  function isBackward() {
    return held.has('KeyS') || held.has('ArrowDown');
  }

  function isLeft() {
    return held.has('KeyA') || held.has('ArrowLeft');
  }

  function isRight() {
    return held.has('KeyD') || held.has('ArrowRight');
  }

  function isSprint() {
    return held.has('ShiftLeft') || held.has('ShiftRight');
  }

  function wasActionPressed() {
    return justPressed.has('Space') || justPressed.has('KeyE');
  }

  function wasRestartPressed() {
    return justPressed.has('KeyR');
  }

  function endFrame() {
    justPressed.clear();
  }

  function clearAll() {
    held.clear();
    justPressed.clear();
  }

  return {
    init,
    isDown,
    isForward,
    isBackward,
    isLeft,
    isRight,
    isSprint,
    wasActionPressed,
    wasRestartPressed,
    endFrame,
    clearAll
  };
})();
