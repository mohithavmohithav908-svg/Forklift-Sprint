// 2D collision detection and wall-sliding resolution helpers

const Physics = (() => {
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function pointInRect(px, py, rect) {
    return (
      px >= rect.x &&
      px <= rect.x + rect.w &&
      py >= rect.y &&
      py <= rect.y + rect.h
    );
  }

  function circleRectOverlap(cx, cy, r, rect) {
    const closestX = clamp(cx, rect.x, rect.x + rect.w);
    const closestY = clamp(cy, rect.y, rect.y + rect.h);
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < r * r;
  }

  // Push a circle cleanly out of a single AABB rectangle
  function resolveCircleRect(cx, cy, r, rect) {
    const closestX = clamp(cx, rect.x, rect.x + rect.w);
    const closestY = clamp(cy, rect.y, rect.y + rect.h);
    let dx = cx - closestX;
    let dy = cy - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq >= r * r) {
      return { x: cx, y: cy, collided: false };
    }

    // Center is inside the rectangle: push out toward nearest edge
    if (distSq === 0) {
      const leftDist = cx - rect.x;
      const rightDist = rect.x + rect.w - cx;
      const topDist = cy - rect.y;
      const bottomDist = rect.y + rect.h - cy;
      const minDist = Math.min(leftDist, rightDist, topDist, bottomDist);

      if (minDist === leftDist) return { x: rect.x - r, y: cy, collided: true };
      if (minDist === rightDist) return { x: rect.x + rect.w + r, y: cy, collided: true };
      if (minDist === topDist) return { x: cx, y: rect.y - r, collided: true };
      return { x: cx, y: rect.y + rect.h + r, collided: true };
    }

    const d = Math.sqrt(distSq);
    const overlap = r - d;
    dx /= d;
    dy /= d;
    return {
      x: cx + dx * overlap,
      y: cy + dy * overlap,
      collided: true
    };
  }

  // Resolve a circle against an array of solid rectangles (2 passes for corners)
  function resolveCircleAgainstRects(cx, cy, r, rects) {
    let x = cx;
    let y = cy;
    let collided = false;

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < rects.length; i++) {
        const res = resolveCircleRect(x, y, r, rects[i]);
        if (res.collided) {
          x = res.x;
          y = res.y;
          collided = true;
        }
      }
    }

    return { x, y, collided };
  }

  return {
    clamp,
    dist,
    pointInRect,
    circleRectOverlap,
    resolveCircleRect,
    resolveCircleAgainstRects
  };
})();
