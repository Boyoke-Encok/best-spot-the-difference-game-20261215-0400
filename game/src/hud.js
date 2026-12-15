// hud.js — the DOM frame around the pictures: the big LEFT counter,
// score, combo, mistakes, clock, timer bar, found pips, toasts, and the
// overlay cards (scene picker, pause, scene complete, time up).

import { formatClock } from './differences.js';

const el = (id) => document.getElementById(id);

export function createHud() {
  const nodes = {
    levelName: el('level-name'),
    counter: el('counter'),
    counterNum: el('counter-num'),
    score: el('score'),
    combo: el('combo'),
    mistakes: el('mistakes'),
    clock: el('clock'),
    clockStat: el('clock').closest('.stat'),
    timerBar: el('timer-bar'),
    hintButton: el('btn-hint'),
    hintCount: el('hint-count'),
    loupeButton: el('btn-loupe'),
    soundButton: el('btn-sound'),
    pips: el('pips'),
    overlay: el('overlay'),
    overlayCard: el('overlay-card'),
    toast: el('toast'),
  };
  let toastTimer = null;
  let lastRemaining = null;

  function update(state) {
    nodes.levelName.textContent =
      `Scene ${state.sceneIndex + 1} · ${state.scene.name}`;
    const remaining = state.scene.diffs.length - state.foundAt.size;
    if (remaining !== lastRemaining) {
      nodes.counterNum.textContent = String(remaining);
      nodes.counter.classList.toggle('done', remaining === 0);
      if (lastRemaining !== null && remaining < lastRemaining) {
        nodes.counter.classList.remove('pop');
        void nodes.counter.offsetWidth; // restart the pop animation
        nodes.counter.classList.add('pop');
      }
      lastRemaining = remaining;
      nodes.pips.innerHTML = state.scene.diffs
        .map((diff) => `<span class="pip${state.foundAt.has(diff.id) ? ' found' : ''}">✓</span>`)
        .join('');
    }
    nodes.score.textContent = state.score.toLocaleString('en-US');
    nodes.combo.textContent = `×${state.combo}`;
    nodes.combo.style.color = state.combo >= 4 ? '#ff6b5e' : '';
    const marks = ['✕', '✕', '✕', '✕', '✕'];
    nodes.mistakes.textContent = state.mistakes === 0
      ? '· · ·'
      : marks.slice(0, Math.min(state.mistakes, 5)).join(' ') + (state.mistakes > 5 ? ` +${state.mistakes - 5}` : '');
    nodes.clock.textContent = formatClock(state.secondsLeft);
    const urgent = state.secondsLeft <= 15 && state.phase === 'playing';
    nodes.clockStat.classList.toggle('urgent', urgent);
    const fraction = Math.max(0, Math.min(1, state.secondsLeft / state.scene.time));
    nodes.timerBar.style.width = `${fraction * 100}%`;
    nodes.timerBar.classList.toggle('low', fraction < 0.22);
    nodes.hintCount.textContent = String(state.hintsLeft);
    nodes.hintButton.disabled = state.hintsLeft <= 0 || state.phase !== 'playing';
    nodes.loupeButton.setAttribute('aria-pressed', String(state.loupeOn));
    nodes.soundButton.textContent = state.soundOn ? '🔊' : '🔇';
    nodes.soundButton.setAttribute('aria-pressed', String(state.soundOn));
  }

  function showToast(text, ms = 1900) {
    nodes.toast.textContent = text;
    nodes.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => nodes.toast.classList.add('hidden'), ms);
  }

  function hideOverlay() {
    nodes.overlay.classList.add('hidden');
    nodes.overlayCard.innerHTML = '';
  }

  function showOverlay(html) {
    nodes.overlayCard.innerHTML = html;
    nodes.overlay.classList.remove('hidden');
  }

  function starRow(stars) {
    return [1, 2, 3]
      .map((i) => `<span class="${i <= stars ? '' : 'dim'}">★</span>`)
      .join('');
  }

  /** Scene picker with stars earned and scenes still locked. */
  function showScenePicker(scenes, progress, onPick) {
    const cards = scenes.map((scene, i) => {
      const locked = i > 0 && !progress.stars[scenes[i - 1].id] && !progress.stars[scene.id];
      const stars = progress.stars[scene.id] || 0;
      return `
        <button class="scene-card${locked ? ' locked' : ''}" data-scene="${i}" ${locked ? 'disabled' : ''}>
          <span class="icon">${locked ? '🔒' : scene.icon}</span>
          <span class="name">${scene.name}</span>
          <span class="meta">${scene.diffs.length} differences</span>
          <span class="card-stars">${starRow(stars)}</span>
        </button>`;
    }).join('');
    showOverlay(`
      <h2>🪢 Twin Tides</h2>
      <p class="sub">Two pictures, almost twins. Tap every spot where they differ —
      on either picture — before the tide clock runs out.</p>
      <div class="scene-grid">${cards}</div>
      <p class="sub">Click or tap to mark · arrows + Enter work too · H for a hint</p>
    `);
    nodes.overlayCard.querySelectorAll('.scene-card').forEach((card) => {
      card.addEventListener('click', () => onPick(Number(card.dataset.scene)));
    });
  }

  function showWin({ scene, stars, score, bonus, mistakes, secondsLeft, isLast, onNext, onReplay, onScenes }) {
    showOverlay(`
      <h2>${scene.icon} ${scene.name} — solved!</h2>
      <div class="stars">${starRow(stars)}</div>
      <div class="result-rows">
        Every one of the <b>${scene.diffs.length} differences</b> found<br>
        Time bonus <b>+${bonus}</b> · ${formatClock(secondsLeft)} to spare ·
        ${mistakes} mistake${mistakes === 1 ? '' : 's'}<br>
        Score <b>${score.toLocaleString('en-US')}</b>
      </div>
      ${isLast
        ? '<p class="sub">That was the last scene — you have sharp eyes, tide-watcher. 🏆</p>'
        : ''}
      <button class="big-btn" id="ov-next">${isLast ? 'Play again' : 'Next scene →'}</button>
      <button class="big-btn alt" id="ov-replay">Replay</button>
      <button class="big-btn alt" id="ov-scenes">Scenes</button>
    `);
    el('ov-next').addEventListener('click', onNext);
    el('ov-replay').addEventListener('click', onReplay);
    el('ov-scenes').addEventListener('click', onScenes);
  }

  function showTimeUp({ scene, found, onRetry, onScenes }) {
    showOverlay(`
      <h2>⏰ The tide came in…</h2>
      <p class="sub">You found ${found} of ${scene.diffs.length} differences in ${scene.name}.
      The rings you placed stay in your memory — go again?</p>
      <button class="big-btn" id="ov-retry">Try again</button>
      <button class="big-btn alt" id="ov-scenes">Scenes</button>
    `);
    el('ov-retry').addEventListener('click', onRetry);
    el('ov-scenes').addEventListener('click', onScenes);
  }

  function showPause({ onResume, onRestart, onScenes }) {
    showOverlay(`
      <h2>⏸ Paused</h2>
      <p class="sub">The twins are holding still for you.</p>
      <button class="big-btn" id="ov-resume">Keep hunting</button>
      <button class="big-btn alt" id="ov-restart">Restart scene</button>
      <button class="big-btn alt" id="ov-scenes">Scenes</button>
    `);
    el('ov-resume').addEventListener('click', onResume);
    el('ov-restart').addEventListener('click', onRestart);
    el('ov-scenes').addEventListener('click', onScenes);
  }

  return { update, showToast, hideOverlay, showScenePicker, showWin, showTimeUp, showPause };
}
