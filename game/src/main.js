// main.js — Twin Tides game flow: scene loading, the hunt itself
// (marks, combos, mistakes, hints, the tide clock), win and time-up,
// saved stars, and the deterministic ?shot= poses used for screenshots.
// Painting is scenes.js, compositing render.js, rules differences.js.

import { SCENES } from './scenes.js';
import {
  differenceAt, alreadyFoundAt, isSceneComplete, scoreForFind, nextCombo,
  pickHintTarget, starsForResult, timeBonus,
  WRONG_TIME_PENALTY, WRONG_SCORE_PENALTY, HINT_SCORE_COST, COMBO_WINDOW_MS,
} from './differences.js';
import { createSceneCanvas, drawPanel } from './render.js';
import { attachInput } from './input.js';
import { createHud } from './hud.js';
import * as sound from './audio.js';

const leftCanvas = document.getElementById('panel-left');
const rightCanvas = document.getElementById('panel-right');
const hud = createHud();
const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');

const STORAGE_KEY = 'twin-tides-v1';
function loadProgress() {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY)) || { stars: {}, best: {} };
  } catch {
    return { stars: {}, best: {} };
  }
}
function saveProgress() {
  if (shotMode) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch { /* private mode: play on without saving */ }
}
const progress = loadProgress();
progress.stars = progress.stars || {};
progress.best = progress.best || {};

const state = {
  phase: 'picker', // picker | playing | paused | won | timeup
  sceneIndex: 0,
  scene: SCENES[0],
  leftImage: null,
  rightImage: null,
  foundAt: new Map(),
  score: 0,
  combo: 1,
  lastFindAt: 0,
  mistakes: 0,
  hintsLeft: 3,
  hint: null,
  secondsLeft: SCENES[0].time,
  lastTickSecond: -1,
  loupeOn: true,
  soundOn: progress.sound !== false,
  hover: null, // { point, side }
  crosshair: { x: 300, y: 280, visible: false },
  wrongMarks: [],
  particles: [],
  floaters: [],
  frozen: false, // screenshot poses hold the clock still
  winBonus: 0,
};
sound.setMuted(!state.soundOn);

function loadScene(index) {
  state.sceneIndex = index;
  state.scene = SCENES[index];
  state.leftImage = createSceneCanvas(state.scene, new Set());
  state.rightImage = createSceneCanvas(
    state.scene,
    new Set(state.scene.diffs.map((diff) => diff.id)),
  );
  state.foundAt = new Map();
  state.score = 0;
  state.combo = 1;
  state.lastFindAt = 0;
  state.mistakes = 0;
  state.hintsLeft = state.scene.hints;
  state.hint = null;
  state.secondsLeft = state.scene.time;
  state.lastTickSecond = -1;
  state.wrongMarks = [];
  state.particles = [];
  state.floaters = [];
  state.winBonus = 0;
}

function startScene(index) {
  loadScene(index);
  state.phase = 'playing';
  hud.hideOverlay();
  hud.showToast(`${state.scene.icon} ${state.scene.name} — ${state.scene.blurb}`, 2600);
  sound.playClick();
}

function showPicker() {
  state.phase = 'picker';
  hud.showScenePicker(SCENES, progress, (index) => startScene(index));
}

const SPARKLE_COLOURS = ['#ffd93d', '#ff8fa3', '#2ec4b6', '#ffffff', '#ffb703'];
function burstSparkles(x, y, now) {
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2 + (i % 3) * 0.2;
    const speed = 70 + (i % 5) * 34;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 46,
      size: 7 + (i % 4) * 3,
      colour: SPARKLE_COLOURS[i % SPARKLE_COLOURS.length],
      born: now,
    });
  }
}

function markSpot(point, now) {
  if (state.phase !== 'playing') return;
  const diff = differenceAt(state.scene.diffs, new Set(state.foundAt.keys()), point.x, point.y);
  if (diff) {
    state.combo = nextCombo(state.combo, now - state.lastFindAt);
    state.lastFindAt = now;
    const gained = scoreForFind(state.combo);
    state.score += gained;
    state.foundAt.set(diff.id, now);
    if (state.hint && state.hint.diff.id === diff.id) state.hint = null;
    burstSparkles(diff.x, diff.y, now);
    state.floaters.push({ x: diff.x, y: diff.y, text: `+${gained}`, colour: '#ffd93d', born: now });
    sound.playFind(state.combo);
    hud.showToast(
      state.combo >= 3 ? `🔥 ×${state.combo} combo — ${diff.label}` : `✓ ${diff.label}`,
    );
    if (isSceneComplete(state.scene.diffs, new Set(state.foundAt.keys()))) {
      winScene(now);
    }
    return;
  }
  if (alreadyFoundAt(state.scene.diffs, new Set(state.foundAt.keys()), point.x, point.y)) {
    hud.showToast('Already ringed — keep looking 👀', 1200);
    return;
  }
  state.mistakes += 1;
  state.combo = 1;
  state.secondsLeft = Math.max(0, state.secondsLeft - WRONG_TIME_PENALTY);
  state.score = Math.max(0, state.score - WRONG_SCORE_PENALTY);
  state.wrongMarks.push({ x: point.x, y: point.y, born: now });
  state.floaters.push({
    x: point.x, y: point.y,
    text: `−${WRONG_TIME_PENALTY}s`, colour: '#ff8fa3', born: now,
  });
  sound.playWrong();
  hud.showToast(`Not a difference — the tide takes ${WRONG_TIME_PENALTY} seconds`, 1500);
  if (state.secondsLeft <= 0) timeUp();
}

function useHint(now) {
  if (state.phase !== 'playing' || state.hintsLeft <= 0) return;
  const target = pickHintTarget(state.scene.diffs, new Set(state.foundAt.keys()));
  if (!target) return;
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - HINT_SCORE_COST);
  state.hint = { diff: target, startedAt: now, until: now + 3000 };
  sound.playHint();
  hud.showToast(`💡 Something hides in the glowing ring (−${HINT_SCORE_COST})`, 1700);
}

function winScene(now) {
  state.phase = 'won';
  state.winBonus = timeBonus(state.secondsLeft);
  state.score += state.winBonus;
  const stars = starsForResult({
    mistakes: state.mistakes,
    secondsLeft: state.secondsLeft,
    secondsTotal: state.scene.time,
  });
  if (!shotMode) {
    progress.stars[state.scene.id] = Math.max(progress.stars[state.scene.id] || 0, stars);
    progress.best[state.scene.id] = Math.max(progress.best[state.scene.id] || 0, state.score);
    saveProgress();
  }
  sound.playWin();
  const isLast = state.sceneIndex === SCENES.length - 1;
  window.setTimeout(() => {
    hud.showWin({
      scene: state.scene,
      stars,
      score: state.score,
      bonus: state.winBonus,
      mistakes: state.mistakes,
      secondsLeft: state.secondsLeft,
      isLast,
      onNext: () => startScene(isLast ? 0 : state.sceneIndex + 1),
      onReplay: () => startScene(state.sceneIndex),
      onScenes: showPicker,
    });
  }, state.frozen ? 60 : 950);
}

function timeUp() {
  if (state.phase !== 'playing') return;
  state.phase = 'timeup';
  sound.playTimeUp();
  hud.showTimeUp({
    scene: state.scene,
    found: state.foundAt.size,
    onRetry: () => startScene(state.sceneIndex),
    onScenes: showPicker,
  });
}

function togglePause() {
  if (state.phase === 'playing') {
    state.phase = 'paused';
    hud.showPause({
      onResume: togglePause,
      onRestart: () => startScene(state.sceneIndex),
      onScenes: showPicker,
    });
  } else if (state.phase === 'paused') {
    state.phase = 'playing';
    hud.hideOverlay();
  }
}

const input = attachInput({
  leftCanvas,
  rightCanvas,
  handlers: {
    onMark: (point) => markSpot(point, performance.now()),
    onHover: (point, side) => { state.hover = { point, side }; },
    onHoverEnd: () => { state.hover = null; },
    onCrosshair: (crosshair) => { state.crosshair = crosshair; },
    onKey: (action) => {
      if (action === 'hint') useHint(performance.now());
      else if (action === 'loupe') state.loupeOn = !state.loupeOn;
      else if (action === 'pause') togglePause();
      else if (action === 'restart' && state.phase !== 'picker') startScene(state.sceneIndex);
      else if (action === 'next' && state.phase === 'won') {
        startScene(state.sceneIndex === SCENES.length - 1 ? 0 : state.sceneIndex + 1);
      }
    },
  },
});

document.getElementById('btn-hint').addEventListener('click', () => useHint(performance.now()));
document.getElementById('btn-loupe').addEventListener('click', () => { state.loupeOn = !state.loupeOn; });
document.getElementById('btn-sound').addEventListener('click', () => {
  state.soundOn = !state.soundOn;
  sound.setMuted(!state.soundOn);
  progress.sound = state.soundOn;
  saveProgress();
  if (state.soundOn) sound.playClick();
});
document.getElementById('btn-pause').addEventListener('click', togglePause);
document.getElementById('btn-restart').addEventListener('click', () => {
  if (state.phase !== 'picker') startScene(state.sceneIndex);
});
document.getElementById('btn-levels').addEventListener('click', showPicker);

/* ---------------- screenshot poses (?shot=...) ----------------
   Real game states, posed: some differences already ringed, the clock
   held mid-countdown, so screenshots show an honest hunt in progress. */

function poseShot(name) {
  const now = performance.now();
  state.frozen = true;
  document.body.classList.add('shot');
  const preFind = (ids) => {
    ids.forEach((id, i) => state.foundAt.set(id, now - 2400 + i * 260));
  };
  if (name === 'cover') {
    loadScene(1); // Market Noon, four ringed, three still hiding
    state.phase = 'playing';
    preFind(['awning-colour', 'clock-time', 'flower-colour', 'price-sign']);
    state.score = 640;
    state.combo = 3;
    state.mistakes = 1;
    state.hintsLeft = 2;
    state.secondsLeft = 94;
    state.loupeOn = false;
    hud.showToast('✓ The middle flowers turned to sunflowers', 60000);
  } else if (name === 'station') {
    loadScene(3); // Night Station, five ringed, six to go
    state.phase = 'playing';
    preFind(['moon-crescent', 'platform-number', 'signal-colour', 'window-dark', 'station-cat-gone']);
    state.score = 720;
    state.combo = 2;
    state.mistakes = 2;
    state.secondsLeft = 131;
    state.loupeOn = false;
    hud.showToast('✓ The signal changed to green', 60000);
  } else if (name === 'hint') {
    loadScene(2); // Botanic Garden, hint glowing, loupe raised
    state.phase = 'playing';
    preFind(['apples-gold', 'butterfly-colour', 'sunflower-sleepy']);
    state.score = 410;
    state.combo = 1;
    state.mistakes = 0;
    state.hintsLeft = 2;
    state.secondsLeft = 121;
    const target = state.scene.diffs.find((diff) => diff.id === 'fountain-stream');
    state.hint = { diff: target, startedAt: now - 420, until: now + 60000 };
    state.hover = { point: { x: 390, y: 366 }, side: 'right' };
    hud.showToast('💡 Something hides in the glowing ring (−75)', 60000);
  } else if (name === 'win') {
    loadScene(4); // Festival Dusk, every difference ringed
    state.phase = 'playing';
    preFind(state.scene.diffs.map((diff) => diff.id));
    state.score = 2000;
    state.mistakes = 1;
    state.secondsLeft = 96;
    state.loupeOn = false;
    winScene(now);
  } else if (name === 'harbor') {
    loadScene(0);
    state.phase = 'playing';
    preFind(['sun-shades', 'sail-colour']);
    state.score = 225;
    state.combo = 2;
    state.secondsLeft = 88;
    state.loupeOn = false;
    hud.showToast('✓ The big sail changed colour', 60000);
  } else {
    loadScene(0);
    showPicker();
  }
}

/* ---------------- the frame loop ---------------- */

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;

  if (state.phase === 'playing' && !state.frozen) {
    state.secondsLeft = Math.max(0, state.secondsLeft - dt);
    const whole = Math.ceil(state.secondsLeft);
    if (whole <= 10 && whole > 0 && whole !== state.lastTickSecond) {
      state.lastTickSecond = whole;
      sound.playTick();
    }
    if (state.combo > 1 && now - state.lastFindAt > COMBO_WINDOW_MS) state.combo = 1;
    if (state.secondsLeft <= 0) timeUp();
  }
  if (state.hint && !state.frozen && now > state.hint.until) state.hint = null;
  state.wrongMarks = state.wrongMarks.filter((mark) => now - mark.born < 1000);
  state.particles = state.particles.filter((p) => now - p.born < 900);
  state.floaters = state.floaters.filter((f) => now - f.born < 1300);

  const shared = {
    diffs: state.scene.diffs,
    foundAt: state.foundAt,
    hint: state.hint,
    wrongMarks: state.wrongMarks,
    particles: state.particles,
    floaters: state.floaters,
    crosshair: state.crosshair,
    now,
  };
  drawPanel(leftCanvas, {
    ...shared,
    sceneCanvas: state.leftImage,
    loupe: {
      visible: state.loupeOn && state.hover?.side === 'left' && state.phase === 'playing',
      ...(state.hover?.point || { x: 0, y: 0 }),
    },
  });
  drawPanel(rightCanvas, {
    ...shared,
    sceneCanvas: state.rightImage,
    loupe: {
      visible: state.loupeOn && state.hover?.side === 'right' && state.phase === 'playing',
      ...(state.hover?.point || { x: 0, y: 0 }),
    },
  });
  hud.update(state);
  requestAnimationFrame(frame);
}

if (shotMode) poseShot(shotMode);
else {
  loadScene(0);
  showPicker();
}
requestAnimationFrame(frame);

// A small handle for headless checks and curious players in devtools.
window.__twinTides = {
  state: () => ({
    phase: state.phase,
    scene: state.scene.id,
    found: state.foundAt.size,
    total: state.scene.diffs.length,
    remaining: state.scene.diffs.length - state.foundAt.size,
    score: state.score,
    mistakes: state.mistakes,
    secondsLeft: Math.round(state.secondsLeft),
  }),
  mark: (x, y) => markSpot({ x, y }, performance.now()),
  start: (index) => startScene(index),
};
