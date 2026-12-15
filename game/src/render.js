// render.js — compositing one panel each frame: the painted picture,
// rings around found differences, the hint pulse, mistake marks,
// sparkle bursts, floating score, the keyboard crosshair and the loupe.
// Scene painting itself lives in scenes.js; this file only frames it.

import { PICTURE_W, PICTURE_H } from './scenes.js';

export const PANEL_SCALE = 1.5; // backing-store pixels per picture pixel

/** Paint a scene once into an offscreen canvas (plain or with changes). */
export function createSceneCanvas(scene, changedIds) {
  const canvas = document.createElement('canvas');
  canvas.width = PICTURE_W * PANEL_SCALE;
  canvas.height = PICTURE_H * PANEL_SCALE;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(PANEL_SCALE, 0, 0, PANEL_SCALE, 0, 0);
  scene.paint(ctx, changedIds);
  return canvas;
}

function ringRadius(diff) {
  return Math.max(30, diff.r * 0.84);
}

/** A found difference: a bold coral ring with a white keyline and a tick. */
function drawFoundRing(ctx, diff, ageMs, now) {
  const settle = Math.min(ageMs / 380, 1);
  const overshoot = 1 + Math.sin(settle * Math.PI) * 0.22 * (1 - settle);
  const breathe = 1 + Math.sin(now / 620 + diff.x) * 0.018;
  const r = ringRadius(diff) * overshoot * breathe;
  ctx.save();
  ctx.beginPath();
  ctx.arc(diff.x, diff.y, r + 4.5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(diff.x, diff.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#ff4757';
  ctx.lineWidth = 6.5;
  ctx.stroke();
  // tick badge at the ring's shoulder
  const bx = diff.x + r * 0.72;
  const by = diff.y - r * 0.72;
  ctx.beginPath();
  ctx.arc(bx, by, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#2ed573';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx - 6, by + 0.5);
  ctx.lineTo(bx - 1.5, by + 5.5);
  ctx.lineTo(bx + 6.5, by - 5);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

/** The hint: two dashed rings closing in on the hiding place. */
function drawHintPulse(ctx, diff, ageMs) {
  const cycle = (ageMs % 1100) / 1100;
  ctx.save();
  const glowGrad = ctx.createRadialGradient(diff.x, diff.y, 6, diff.x, diff.y, 96);
  glowGrad.addColorStop(0, 'rgba(255,217,61,0.34)');
  glowGrad.addColorStop(1, 'rgba(255,217,61,0)');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(diff.x - 96, diff.y - 96, 192, 192);
  for (const phase of [0, 0.5]) {
    const t = (cycle + phase) % 1;
    const r = 98 - t * 52;
    ctx.beginPath();
    ctx.arc(diff.x, diff.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,183,3,${0.95 - t * 0.45})`;
    ctx.lineWidth = 6;
    ctx.setLineDash([16, 11]);
    ctx.lineDashOffset = -ageMs / 28;
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(diff.x, diff.y - 86, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#ffb703';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.fillStyle = '#5d3d00';
  ctx.font = '900 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', diff.x, diff.y - 85);
  ctx.restore();
}

/** A mistake: a red X that shakes and fades. */
function drawWrongMark(ctx, mark, ageMs) {
  const life = 950;
  if (ageMs > life) return;
  const fade = 1 - ageMs / life;
  const shake = Math.sin(ageMs / 26) * 5 * fade;
  ctx.save();
  ctx.globalAlpha = Math.min(1, fade * 1.6);
  ctx.translate(mark.x + shake, mark.y);
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,71,87,0.18)';
  ctx.fill();
  ctx.strokeStyle = '#ff4757';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-13, -13); ctx.lineTo(13, 13);
  ctx.moveTo(13, -13); ctx.lineTo(-13, 13);
  ctx.stroke();
  ctx.restore();
}

function drawSparkles(ctx, particles, now) {
  ctx.save();
  for (const p of particles) {
    const age = (now - p.born) / 1000;
    if (age < 0 || age > 0.85) continue;
    const x = p.x + p.vx * age;
    const y = p.y + p.vy * age + 130 * age * age;
    const r = p.size * (1 - age / 0.85);
    ctx.globalAlpha = 1 - age / 0.85;
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
  }
  ctx.restore();
}

function drawFloaters(ctx, floaters, now) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of floaters) {
    const age = (now - f.born) / 1000;
    if (age < 0 || age > 1.25) continue;
    const rise = age * 52;
    ctx.globalAlpha = age < 0.15 ? age / 0.15 : 1 - Math.max(0, age - 0.8) / 0.45;
    ctx.font = '900 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(34,48,74,0.85)';
    ctx.strokeText(f.text, f.x, f.y - 34 - rise);
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, f.x, f.y - 34 - rise);
  }
  ctx.restore();
}

function drawCrosshair(ctx, crosshair) {
  const { x, y } = crosshair;
  ctx.save();
  ctx.strokeStyle = 'rgba(34,48,74,0.9)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ffd93d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineCap = 'round';
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * 32, y + dy * 32);
    ctx.lineTo(x + dx * 44, y + dy * 44);
    ctx.strokeStyle = 'rgba(34,48,74,0.9)';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + dx * 32, y + dy * 32);
    ctx.lineTo(x + dx * 44, y + dy * 44);
    ctx.strokeStyle = '#ffd93d';
    ctx.lineWidth = 4.5;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#ff4757';
  ctx.fill();
  ctx.restore();
}

/** The loupe: a magnifying glass floating above the cursor point. */
function drawLoupe(ctx, sceneCanvas, loupe) {
  const R = 82;
  const zoom = 2.15;
  const cx = Math.max(R + 6, Math.min(PICTURE_W - R - 6, loupe.x + 64));
  const cy = Math.max(R + 6, Math.min(PICTURE_H - R - 6, loupe.y - 96));
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx + 5, cy + 8, R, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,20,40,0.35)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();
  const srcW = (R * 2 / zoom) * PANEL_SCALE;
  const srcH = (R * 2 / zoom) * PANEL_SCALE;
  ctx.drawImage(
    sceneCanvas,
    loupe.x * PANEL_SCALE - srcW / 2,
    loupe.y * PANEL_SCALE - srcH / 2,
    srcW, srcH,
    cx - R, cy - R, R * 2, R * 2,
  );
  // reticle at the exact point under the cursor
  const rx = cx + (loupe.x - loupe.x) * zoom;
  const ry = cy;
  ctx.strokeStyle = 'rgba(255,71,87,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(rx, ry, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(rx, ry, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#ff4757';
  ctx.fill();
  // glass shine
  ctx.beginPath();
  ctx.ellipse(cx - R * 0.38, cy - R * 0.45, R * 0.34, R * 0.16, -0.7, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fill();
  ctx.restore();
  // brass rim and handle
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.strokeStyle = '#c98a4b';
  ctx.lineWidth = 5;
  ctx.stroke();
  const hx = cx + R * 0.72;
  const hy = cy + R * 0.72;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx + 44, hy + 44);
  ctx.strokeStyle = '#6f4527';
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx + 44, hy + 44);
  ctx.strokeStyle = '#a9713f';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw one whole panel. `view.foundAt` maps difference id to the moment
 * it was found; everything animated derives from `view.now`.
 */
export function drawPanel(canvas, view) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(PANEL_SCALE, 0, 0, PANEL_SCALE, 0, 0);
  ctx.clearRect(0, 0, PICTURE_W, PICTURE_H);
  ctx.drawImage(view.sceneCanvas, 0, 0, PICTURE_W, PICTURE_H);

  if (view.hint) drawHintPulse(ctx, view.hint.diff, view.now - view.hint.startedAt);

  for (const diff of view.diffs) {
    const foundAt = view.foundAt.get(diff.id);
    if (foundAt !== undefined) drawFoundRing(ctx, diff, view.now - foundAt, view.now);
  }
  for (const mark of view.wrongMarks) drawWrongMark(ctx, mark, view.now - mark.born);
  drawSparkles(ctx, view.particles, view.now);
  drawFloaters(ctx, view.floaters, view.now);
  if (view.crosshair.visible) drawCrosshair(ctx, view.crosshair);
  if (view.loupe.visible) drawLoupe(ctx, view.sceneCanvas, view.loupe);
}
