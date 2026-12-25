export const BASE_POINTS = 100;
export const VIEW_RADIUS = 70;
export const MOVE_SPEED = 100;
export const CURVE_SECONDS = 60;
export const HINT_PENALTY = 0.4;
export const MAX_HINTS = 2;
export const MULTIPLIER_FLOOR = 0.5;

export function curveMultiplier(elapsedSeconds) {
  const t = Math.min(1, Math.max(0, elapsedSeconds / CURVE_SECONDS));
  const remain = 1 - t;
  return MULTIPLIER_FLOOR + 1.5 * remain * remain;
}

export function hintFloor(hintsUsed) {
  return Math.max(0, MULTIPLIER_FLOOR - HINT_PENALTY * hintsUsed);
}

export function navigationMultiplier(elapsedSeconds, hintsUsed) {
  const raw = curveMultiplier(elapsedSeconds) - HINT_PENALTY * hintsUsed;
  return Math.max(hintFloor(hintsUsed), raw);
}

export function attemptScore(previewMultiplier, navMultiplier) {
  return BASE_POINTS * previewMultiplier * navMultiplier;
}
