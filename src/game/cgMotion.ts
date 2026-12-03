export interface CgPanLayout {
  cgW: number;
  cgH: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  durationMs: number;
}

/**
 * Computes CG pan geometry for full-screen Galgame ending cutscenes:
 * - Scales CG slightly above cover size (no black borders at any time).
 * - Starts at fade-in with CG top-right corner aligned to viewport top-right (startX = W - cgW, startY = 0).
 * - Pans slowly from bottom-left toward top-right (dx > 0, dy < 0) at a gentle angle.
 * - Stops the instant any opposite CG edge coincides with a viewport edge (endX === 0 or endY === H - cgH).
 */
export function computeCgPanLayout(params: {
  viewportW: number;
  viewportH: number;
  naturalW: number;
  naturalH: number;
  overscan?: number;
  speedPxPerSec?: number;
}): CgPanLayout {
  const W = Math.max(1, params.viewportW);
  const H = Math.max(1, params.viewportH);
  const natW = Math.max(1, params.naturalW);
  const natH = Math.max(1, params.naturalH);
  const overscan = params.overscan ?? 1.12;
  const speed = params.speedPxPerSec ?? 11;

  const coverScale = Math.max(W / natW, H / natH);
  const scale = coverScale * overscan;
  const cgW = Math.ceil(natW * scale);
  const cgH = Math.ceil(natH * scale);

  // Fade-in starts with CG top-right aligned to viewport top-right:
  // right edge: startX + cgW = W  => startX = W - cgW (<= 0)
  // top edge:   startY = 0
  const startX = W - cgW;
  const startY = 0;

  // Available travel in bottom-left -> top-right direction (+X, -Y)
  // without ever exposing black edges:
  // left edge reaches 0 => maxDx = 0 - startX = cgW - W
  // bottom edge reaches H => maxDy = -(0 - (H - cgH)) = cgH - H
  const availX = Math.max(1, cgW - W);
  const availY = Math.max(1, cgH - H);

  // Gentle diagonal slope (~26° to ~38°), clamped so aspect differences never create absurd angles
  const rawRatio = availY / availX;
  const clampedRatio = Math.min(0.78, Math.max(0.45, rawRatio));

  // Move along (1, -clampedRatio) until hitting either x = 0 or y = H - cgH
  const tByX = availX;
  const tByY = availY / clampedRatio;
  const stepX = Math.min(tByX, tByY);
  const dx = stepX;
  const dy = -stepX * clampedRatio;

  const endX = Math.min(0, startX + dx);
  const endY = Math.max(H - cgH, startY + dy);

  const dist = Math.hypot(endX - startX, endY - startY);
  const durationMs = Math.max(4000, Math.round((dist / speed) * 1000));

  return {
    cgW,
    cgH,
    startX,
    startY,
    endX,
    endY,
    durationMs,
  };
}
