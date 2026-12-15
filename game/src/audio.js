// audio.js — every sound Twin Tides makes, synthesised with WebAudio
// oscillators. No audio files: a find chimes up the scale as the combo
// grows, a mistake buzzes, the last ten seconds tick.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

/** One soft note with a quick decay, like a plucked string. */
function note(freq, { delay = 0, length = 0.22, type = 'sine', gain = 0.16 } = {}) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const start = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(0, start);
  amp.gain.linearRampToValueAtTime(gain, start + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(amp).connect(ac.destination);
  osc.start(start);
  osc.stop(start + length + 0.05);
}

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

/** A find: two notes climbing higher the longer the combo runs. */
export function playFind(combo) {
  const step = Math.min(Math.max(combo - 1, 0), PENTATONIC.length - 2);
  note(PENTATONIC[step], { type: 'triangle', gain: 0.2 });
  note(PENTATONIC[step + 1], { delay: 0.09, type: 'triangle', gain: 0.2, length: 0.32 });
  note(PENTATONIC[step + 1] * 2, { delay: 0.09, gain: 0.05, length: 0.2 });
}

export function playWrong() {
  note(196, { type: 'sawtooth', gain: 0.07, length: 0.18 });
  note(147, { delay: 0.07, type: 'sawtooth', gain: 0.07, length: 0.24 });
}

export function playHint() {
  note(1567.98, { gain: 0.1, length: 0.3 });
  note(2093.0, { delay: 0.12, gain: 0.09, length: 0.4 });
  note(2637.02, { delay: 0.24, gain: 0.06, length: 0.45 });
}

export function playTick() {
  note(1174.66, { type: 'square', gain: 0.035, length: 0.06 });
}

export function playClick() {
  note(739.99, { type: 'triangle', gain: 0.08, length: 0.09 });
}

export function playWin() {
  const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
  melody.forEach((freq, i) => {
    note(freq, { delay: i * 0.13, type: 'triangle', gain: 0.2, length: 0.42 });
    note(freq / 2, { delay: i * 0.13, type: 'sine', gain: 0.1, length: 0.42 });
  });
}

export function playTimeUp() {
  [392, 349.23, 311.13, 261.63].forEach((freq, i) => {
    note(freq, { delay: i * 0.18, type: 'triangle', gain: 0.16, length: 0.4 });
  });
}
