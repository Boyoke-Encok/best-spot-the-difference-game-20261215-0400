// differences.js — the rules of the hunt: what counts as a find, what a
// mistake costs, how hints pick their target, and how a finished scene
// earns its stars. Pure logic, no drawing and no DOM.

export const WRONG_TIME_PENALTY = 5;   // seconds shaved off per mistake
export const WRONG_SCORE_PENALTY = 50;
export const HINT_SCORE_COST = 75;
export const FIND_BASE_SCORE = 100;
export const COMBO_WINDOW_MS = 6000;   // find again this fast to grow the combo
export const COMBO_STEP_BONUS = 25;
export const COMBO_MAX = 8;

/** The unfound difference nearest to a tap, or null when the tap missed. */
export function differenceAt(diffs, foundIds, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const diff of diffs) {
    if (foundIds.has(diff.id)) continue;
    const dist = Math.hypot(diff.x - x, diff.y - y);
    if (dist <= diff.r && dist < bestDist) {
      best = diff;
      bestDist = dist;
    }
  }
  return best;
}

/** True when the tap landed on a difference that is already ringed. */
export function alreadyFoundAt(diffs, foundIds, x, y) {
  return diffs.some(
    (diff) => foundIds.has(diff.id) && Math.hypot(diff.x - x, diff.y - y) <= diff.r,
  );
}

export function remainingCount(diffs, foundIds) {
  return diffs.length - foundIds.size;
}

export function isSceneComplete(diffs, foundIds) {
  return foundIds.size >= diffs.length;
}

/**
 * Score for one find. Quick successive finds build a combo multiplier;
 * a slow, careful hunt still pays the base rate.
 */
export function scoreForFind(combo) {
  return FIND_BASE_SCORE + (Math.min(combo, COMBO_MAX) - 1) * COMBO_STEP_BONUS;
}

export function nextCombo(combo, msSinceLastFind) {
  if (msSinceLastFind <= COMBO_WINDOW_MS) return Math.min(combo + 1, COMBO_MAX);
  return 1;
}

/**
 * A hint points at the unfound difference the player has been staring
 * past the longest — approximated by the one furthest from every ring
 * already placed, so hints spread the search instead of clustering.
 */
export function pickHintTarget(diffs, foundIds) {
  const unfound = diffs.filter((diff) => !foundIds.has(diff.id));
  if (unfound.length === 0) return null;
  const found = diffs.filter((diff) => foundIds.has(diff.id));
  if (found.length === 0) return unfound[0];
  let best = unfound[0];
  let bestScore = -Infinity;
  for (const diff of unfound) {
    const nearest = Math.min(...found.map((f) => Math.hypot(f.x - diff.x, f.y - diff.y)));
    if (nearest > bestScore) {
      bestScore = nearest;
      best = diff;
    }
  }
  return best;
}

/** Stars for a finished scene: clean and quick earns three. */
export function starsForResult({ mistakes, secondsLeft, secondsTotal }) {
  if (mistakes <= 1 && secondsLeft >= secondsTotal * 0.35) return 3;
  if (mistakes <= 3) return 2;
  return 1;
}

export function timeBonus(secondsLeft) {
  return Math.max(0, Math.round(secondsLeft)) * 5;
}

export function formatClock(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
