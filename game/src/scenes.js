// scenes.js — the five Twin Tides pictures, painted entirely with canvas
// shapes. Each scene is drawn twice: once plain (the Original) and once
// with a set of named changes applied (the Twin). A change is a small,
// fair, storybook alteration — a colour swapped, an object gone, a number
// repainted — never a single sneaky pixel. Every difference carries the
// spot a player must tap (x, y, radius in the 600x560 picture space) and
// a label the game can congratulate them with.

export const PICTURE_W = 600;
export const PICTURE_H = 560;

/* ---------------- little painting helpers ---------------- */

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
}

function circ(ctx, x, y, r, fill, stroke) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
}

function ell(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function poly(ctx, points, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke(); }
}

function seg(ctx, x1, y1, x2, y2, color, width = 3) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function arcStroke(ctx, x, y, r, from, to, color, width = 3) {
  ctx.beginPath();
  ctx.arc(x, y, r, from, to);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function txt(ctx, str, x, y, size, color, align = 'center', weight = 900) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function skyGradient(ctx, stops, bottom = PICTURE_H) {
  const g = ctx.createLinearGradient(0, 0, 0, bottom);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PICTURE_W, bottom);
}

function groundGradient(ctx, stops, top) {
  const g = ctx.createLinearGradient(0, top, 0, PICTURE_H);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, top, PICTURE_W, PICTURE_H - top);
}

function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function cloud(ctx, x, y, s, color) {
  ell(ctx, x, y, 46 * s, 20 * s, color);
  ell(ctx, x - 34 * s, y + 6 * s, 32 * s, 15 * s, color);
  ell(ctx, x + 36 * s, y + 6 * s, 34 * s, 16 * s, color);
  ell(ctx, x + 4 * s, y - 13 * s, 30 * s, 17 * s, color);
}

function bird(ctx, x, y, s, color) {
  arcStroke(ctx, x - 11 * s, y, 11 * s, Math.PI * 1.15, Math.PI * 1.95, color, 3.4 * s);
  arcStroke(ctx, x + 11 * s, y, 11 * s, Math.PI * 1.05, Math.PI * 1.85, color, 3.4 * s);
}

function sparkleStar(ctx, x, y, r, color) {
  poly(ctx, [
    [x, y - r], [x + r * 0.28, y - r * 0.28], [x + r, y], [x + r * 0.28, y + r * 0.28],
    [x, y + r], [x - r * 0.28, y + r * 0.28], [x - r, y], [x - r * 0.28, y - r * 0.28],
  ], color);
}

function stripedRoof(ctx, x, y, w, h, colorA, colorB, stripes = 7) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? colorB : colorA;
    ctx.fillRect(x + i * sw, y, sw + 1, h);
  }
  ctx.restore();
  rr(ctx, x, y, w, h, 6, null, 'rgba(34,48,74,0.35)');
}

function paperGrain(ctx, seed, dark = 'rgba(60,40,20,0.05)', light = 'rgba(255,255,255,0.06)') {
  const rnd = mulberry(seed);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rnd() > 0.5 ? dark : light;
    ctx.fillRect(rnd() * PICTURE_W, rnd() * PICTURE_H, 2.2, 2.2);
  }
  const v = ctx.createRadialGradient(300, 270, 240, 300, 280, 470);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(20,16,40,0.16)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, PICTURE_W, PICTURE_H);
}

function clockFace(ctx, x, y, r, hourAngle, minuteAngle, rim = '#22304a') {
  circ(ctx, x, y, r, '#fff8e7', rim);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    seg(ctx, x + Math.sin(a) * r * 0.8, y - Math.cos(a) * r * 0.8,
      x + Math.sin(a) * r * 0.92, y - Math.cos(a) * r * 0.92, rim, 3);
  }
  seg(ctx, x, y, x + Math.sin(hourAngle) * r * 0.55, y - Math.cos(hourAngle) * r * 0.55, rim, 5);
  seg(ctx, x, y, x + Math.sin(minuteAngle) * r * 0.8, y - Math.cos(minuteAngle) * r * 0.8, '#ff6b5e', 4);
  circ(ctx, x, y, 4.5, rim);
}

function catSitting(ctx, x, y, s, fur, belly) {
  ell(ctx, x, y, 26 * s, 30 * s, fur);                       // body
  ell(ctx, x, y + 12 * s, 15 * s, 18 * s, belly);           // chest
  circ(ctx, x, y - 38 * s, 21 * s, fur);                    // head
  poly(ctx, [[x - 19 * s, y - 48 * s], [x - 14 * s, y - 70 * s], [x - 2 * s, y - 54 * s]], fur);
  poly(ctx, [[x + 19 * s, y - 48 * s], [x + 14 * s, y - 70 * s], [x + 2 * s, y - 54 * s]], fur);
  poly(ctx, [[x - 15 * s, y - 52 * s], [x - 13 * s, y - 63 * s], [x - 6 * s, y - 54 * s]], '#ffb3c1');
  poly(ctx, [[x + 15 * s, y - 52 * s], [x + 13 * s, y - 63 * s], [x + 6 * s, y - 54 * s]], '#ffb3c1');
  arcStroke(ctx, x + 30 * s, y + 18 * s, 20 * s, Math.PI * 0.9, Math.PI * 1.9, fur, 9 * s); // tail
  circ(ctx, x - 8 * s, y - 40 * s, 3 * s, '#22304a');
  circ(ctx, x + 8 * s, y - 40 * s, 3 * s, '#22304a');
  poly(ctx, [[x - 3.5 * s, y - 33 * s], [x + 3.5 * s, y - 33 * s], [x, y - 29 * s]], '#ff8fa3');
  seg(ctx, x - 22 * s, y - 32 * s, x - 10 * s, y - 31 * s, '#22304a88', 1.6 * s);
  seg(ctx, x + 22 * s, y - 32 * s, x + 10 * s, y - 31 * s, '#22304a88', 1.6 * s);
  ell(ctx, x - 14 * s, y + 29 * s, 10 * s, 5 * s, fur);
  ell(ctx, x + 14 * s, y + 29 * s, 10 * s, 5 * s, fur);
}

/* ---------------- scene 1: Harbor Dawn (5 differences) ---------------- */

function paintHarborDawn(ctx, changed) {
  skyGradient(ctx, [[0, '#7ec8e3'], [0.45, '#f9c5a0'], [0.72, '#ffb59e'], [1, '#ff9e8a']], 340);

  // the sun, waking up over the water
  glow(ctx, 148, 118, 130, 'rgba(255,214,120,0.55)');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    seg(ctx, 148 + Math.cos(a) * 56, 118 + Math.sin(a) * 56,
      148 + Math.cos(a) * (i % 2 ? 72 : 84), 118 + Math.sin(a) * (i % 2 ? 72 : 84), '#ffb703', 7);
  }
  circ(ctx, 148, 118, 50, '#ffd166', '#e8930c');
  if (changed.has('sun-shades')) {
    rr(ctx, 106, 100, 36, 26, 9, '#22304a');
    rr(ctx, 154, 100, 36, 26, 9, '#22304a');
    seg(ctx, 142, 108, 154, 108, '#22304a', 6);
    seg(ctx, 106, 106, 96, 100, '#22304a', 5);
    seg(ctx, 190, 106, 200, 100, '#22304a', 5);
    seg(ctx, 114, 120, 130, 104, '#ffffff99', 4);
    seg(ctx, 162, 120, 178, 104, '#ffffff99', 4);
  } else {
    arcStroke(ctx, 130, 112, 9, Math.PI * 1.1, Math.PI * 1.9, '#8a5a00', 4);
    arcStroke(ctx, 166, 112, 9, Math.PI * 1.1, Math.PI * 1.9, '#8a5a00', 4);
  }
  arcStroke(ctx, 148, 128, 17, Math.PI * 0.15, Math.PI * 0.85, '#8a5a00', 4.5);
  ell(ctx, 116, 136, 10, 6, '#ff9e8a88');
  ell(ctx, 180, 136, 10, 6, '#ff9e8a88');

  cloud(ctx, 330, 74, 0.9, 'rgba(255,240,230,0.92)');
  cloud(ctx, 478, 48, 0.7, 'rgba(255,240,230,0.85)');
  cloud(ctx, 66, 216, 0.65, 'rgba(255,226,214,0.8)');
  bird(ctx, 268, 140, 1, '#3d5a80');
  bird(ctx, 318, 116, 0.75, '#3d5a80');
  bird(ctx, 392, 158, 0.85, '#3d5a80');
  bird(ctx, 96, 292, 0.7, '#3d5a80');

  // far hills and a tiny lighthouse town silhouette
  poly(ctx, [[0, 340], [0, 300], [90, 272], [190, 302], [290, 278], [400, 308], [600, 292], [600, 340]], '#7d6ba8');
  poly(ctx, [[0, 340], [0, 322], [130, 300], [260, 326], [420, 306], [600, 326], [600, 340]], '#5d4e8c');
  for (const [hx, hy] of [[70, 306], [150, 318], [352, 318], [430, 322]]) {
    rr(ctx, hx, hy, 22, 16, 2, '#4a3d75');
    poly(ctx, [[hx - 3, hy], [hx + 11, hy - 10], [hx + 25, hy]], '#3a2f5e');
    rr(ctx, hx + 8, hy + 6, 6, 7, 1, '#ffd166');
  }

  // the sea
  groundGradient(ctx, [[0, '#2a9d8f'], [1, '#14666e']], 336);
  ctx.fillStyle = '#2a9d8f';
  ctx.fillRect(0, 336, PICTURE_W, 6);
  const waveRnd = mulberry(41);
  for (let i = 0; i < 46; i++) {
    const wx = 14 + waveRnd() * 570;
    const wy = 352 + waveRnd() * 190;
    const wl = 16 + waveRnd() * 30;
    arcStroke(ctx, wx, wy, wl / 2, Math.PI * 1.08, Math.PI * 1.92, 'rgba(255,255,255,0.4)', 3);
  }
  // sun glitter path
  const glit = mulberry(7);
  for (let i = 0; i < 34; i++) {
    const gy = 348 + i * 6;
    const spread = 12 + i * 1.5;
    const gx = 148 + (glit() - 0.5) * spread * 2;
    seg(ctx, gx - 9 - glit() * 12, gy, gx + 9 + glit() * 12, gy, 'rgba(255,209,102,0.65)', 3.5);
  }

  // lighthouse on its rocks, right side
  poly(ctx, [[448, 402], [478, 356], [528, 350], [562, 398], [570, 420], [442, 420]], '#5b5470');
  poly(ctx, [[470, 402], [496, 366], [524, 402]], '#6e6685');
  const stripe = changed.has('lighthouse-stripes') ? '#0e7c86' : '#e63946';
  poly(ctx, [[482, 356], [490, 196], [522, 196], [530, 356]], '#fff8e7', '#22304a');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(482, 356); ctx.lineTo(490, 196); ctx.lineTo(522, 196); ctx.lineTo(530, 356);
  ctx.closePath(); ctx.clip();
  ctx.fillStyle = stripe;
  ctx.fillRect(478, 222, 56, 34);
  ctx.fillRect(478, 288, 56, 34);
  ctx.restore();
  rr(ctx, 498, 318, 16, 26, 7, '#22304a');
  circ(ctx, 506, 240, 7, '#22304a');
  rr(ctx, 482, 178, 48, 20, 4, '#22304a');
  rr(ctx, 492, 146, 28, 34, 4, '#ffe9a8', '#22304a');
  circ(ctx, 506, 163, 8, '#ffb703');
  glow(ctx, 506, 163, 52, 'rgba(255,233,168,0.5)');
  poly(ctx, [[486, 146], [506, 122], [526, 146]], '#e63946', '#22304a');
  circ(ctx, 506, 118, 5, '#22304a');

  // three sailboats
  const boat = (x, y, s, hull, sailMain, sailSmall) => {
    poly(ctx, [[x - 44 * s, y], [x + 44 * s, y], [x + 30 * s, y + 22 * s], [x - 30 * s, y + 22 * s]], hull, '#22304a');
    rr(ctx, x - 44 * s, y - 6 * s, 88 * s, 8 * s, 3 * s, '#fff8e7');
    seg(ctx, x, y - 4 * s, x, y - 96 * s, '#6b4f2a', 5 * s);
    poly(ctx, [[x + 4 * s, y - 94 * s], [x + 4 * s, y - 12 * s], [x + 42 * s, y - 12 * s]], sailMain, '#22304a55');
    poly(ctx, [[x - 4 * s, y - 84 * s], [x - 4 * s, y - 12 * s], [x - 34 * s, y - 12 * s]], sailSmall, '#22304a55');
    poly(ctx, [[x, y - 96 * s], [x + 20 * s, y - 89 * s], [x, y - 82 * s]], '#ff6b5e');
    ell(ctx, x, y + 30 * s, 40 * s, 6 * s, 'rgba(255,255,255,0.35)');
  };
  boat(196, 404, 0.72, '#e63946', '#fff8e7', '#ffd166');
  boat(306, 372, 1, '#0e7c86', changed.has('sail-colour') ? '#9b5de5' : '#fff8e7', '#f15bb5');
  boat(404, 428, 0.6, '#f4a259', '#fff8e7', '#2ec4b6');

  // a fish leaping, left of the middle boat
  arcStroke(ctx, 238, 462, 26, Math.PI * 1.15, Math.PI * 1.95, 'rgba(255,255,255,0.7)', 3.5);
  ell(ctx, 252, 440, 17, 8, '#f4a259', -0.6);
  poly(ctx, [[238, 448], [226, 436], [228, 454]], '#e76f51');
  circ(ctx, 262, 436, 2.6, '#22304a');

  // the buoy, bobbing with its number
  ell(ctx, 438, 486, 30, 7, 'rgba(255,255,255,0.4)');
  poly(ctx, [[420, 486], [430, 438], [446, 438], [456, 486]], '#e63946', '#22304a');
  rr(ctx, 424, 458, 28, 12, 3, '#fff8e7');
  txt(ctx, changed.has('buoy-number') ? '8' : '3', 438, 464, 17, '#e63946');
  circ(ctx, 438, 432, 7, '#ffd166', '#22304a');
  seg(ctx, 438, 438, 438, 446, '#22304a', 4);

  // foreground dock with crates, barrels and the harbour gull
  poly(ctx, [[0, 560], [0, 508], [268, 508], [292, 560]], '#8a5a3b');
  for (let i = 0; i < 6; i++) seg(ctx, 0, 516 + i * 9, 272 - i * 2, 516 + i * 9, '#6f4527', 2.5);
  for (const px of [26, 128, 238]) rr(ctx, px, 500, 14, 60, 4, '#6f4527');
  rr(ctx, 140, 462, 52, 48, 4, '#c98a4b', '#6f4527');
  seg(ctx, 140, 486, 192, 486, '#6f4527', 3);
  seg(ctx, 166, 462, 166, 510, '#6f4527', 3);
  rr(ctx, 152, 424, 42, 40, 4, '#db9d5c', '#6f4527');
  seg(ctx, 152, 444, 194, 444, '#6f4527', 3);
  const barrel = (x, y) => {
    rr(ctx, x, y, 36, 46, 9, '#a9713f', '#6f4527');
    seg(ctx, x + 2, y + 12, x + 34, y + 12, '#5d3d20', 4);
    seg(ctx, x + 2, y + 34, x + 34, y + 34, '#5d3d20', 4);
  };
  barrel(206, 464);
  barrel(36, 466);
  // coiled rope
  arcStroke(ctx, 112, 500, 17, 0, Math.PI * 2, '#d9b380', 5);
  arcStroke(ctx, 112, 500, 9, 0, Math.PI * 2, '#c49a5e', 4);
  // gull post
  rr(ctx, 84, 448, 13, 66, 4, '#6f4527');
  rr(ctx, 76, 442, 29, 10, 4, '#8a5a3b');
  if (!changed.has('gull-gone')) {
    ell(ctx, 90, 424, 21, 15, '#ffffff');
    poly(ctx, [[72, 420], [52, 410], [70, 432]], '#dfe7ee');
    circ(ctx, 106, 410, 12, '#ffffff');
    poly(ctx, [[116, 408], [134, 413], [116, 418]], '#ffb703');
    circ(ctx, 109, 408, 2.8, '#22304a');
    ell(ctx, 88, 422, 13, 8, '#cfdde8', -0.3);
    seg(ctx, 88, 438, 88, 444, '#ffb703', 3.5);
    seg(ctx, 96, 438, 96, 444, '#ffb703', 3.5);
  }
  paperGrain(ctx, 101);
}

const HARBOR_DIFFS = [
  { id: 'sun-shades', x: 148, y: 118, r: 56, label: 'The sun put on shades' },
  { id: 'lighthouse-stripes', x: 506, y: 272, r: 48, label: 'The lighthouse repainted its stripes' },
  { id: 'sail-colour', x: 322, y: 330, r: 50, label: 'The big sail changed colour' },
  { id: 'gull-gone', x: 92, y: 422, r: 42, label: 'The harbour gull flew off' },
  { id: 'buoy-number', x: 438, y: 462, r: 42, label: 'The buoy wears a new number' },
];

/* ---------------- scene 2: Market Noon (7 differences) ---------------- */

function paintMarketNoon(ctx, changed) {
  skyGradient(ctx, [[0, '#5ec8e6'], [0.6, '#aee6f5'], [1, '#e8f9ee']], 470);
  glow(ctx, 66, 62, 90, 'rgba(255,240,180,0.7)');
  circ(ctx, 66, 62, 34, '#ffd93d', '#e8a90c');
  cloud(ctx, 180, 58, 0.75, 'rgba(255,255,255,0.95)');
  cloud(ctx, 452, 44, 0.65, 'rgba(255,255,255,0.9)');
  bird(ctx, 392, 96, 0.8, '#3d5a80');
  bird(ctx, 150, 118, 0.65, '#3d5a80');

  // backdrop buildings with shuttered windows
  const building = (x, w, top, wall, roof) => {
    rr(ctx, x, top, w, 300 - top, 3, wall);
    poly(ctx, [[x - 6, top], [x + w / 2, top - 34], [x + w + 6, top]], roof, '#22304a44');
    for (let rI = 0; rI < 2; rI++) {
      for (let cI = 0; cI < Math.floor(w / 44); cI++) {
        const wx = x + 16 + cI * 44;
        const wy = top + 26 + rI * 62;
        rr(ctx, wx, wy, 24, 34, 3, '#bfe9f7', '#22304a66');
        seg(ctx, wx + 12, wy, wx + 12, wy + 34, '#22304a66', 2.5);
        rr(ctx, wx - 9, wy, 8, 34, 2, roof);
        rr(ctx, wx + 25, wy, 8, 34, 2, roof);
        rr(ctx, wx - 3, wy + 36, 30, 8, 3, '#8a5a3b');
        circ(ctx, wx + 4, wy + 34, 4.5, '#ff6b8a');
        circ(ctx, wx + 13, wy + 32, 4.5, '#ffd93d');
        circ(ctx, wx + 22, wy + 34, 4.5, '#ff6b8a');
      }
    }
  };
  building(8, 150, 150, '#ffe3c2', '#c75146');
  building(442, 150, 142, '#d8f3dc', '#2a9d8f');
  building(158, 112, 176, '#fde2e4', '#9b5de5');
  building(330, 112, 176, '#e2eafc', '#4361ee');

  // clock tower in the middle
  rr(ctx, 268, 128, 64, 180, 4, '#f4e1c1', '#22304a55');
  poly(ctx, [[260, 128], [300, 82], [340, 128]], '#c75146', '#22304a55');
  circ(ctx, 300, 78, 6, '#ffd93d', '#22304a');
  clockFace(ctx, 300, 168, 27,
    changed.has('clock-time') ? (4.2 / 12) * Math.PI * 2 : (12 / 12) * Math.PI * 2,
    changed.has('clock-time') ? 0.9 : 0);
  rr(ctx, 288, 222, 24, 40, 11, '#8a5a3b', '#22304a55');
  rr(ctx, 282, 272, 36, 26, 3, '#fff8e7', '#22304a55');
  txt(ctx, 'PIAZZA', 300, 286, 12.5, '#c75146');

  // bunting strung across the square
  const bunt = (x1, y1, x2, y2, sag, seed) => {
    const cols = ['#ff6b5e', '#ffd93d', '#2ec4b6', '#f15bb5', '#4361ee', '#ff9f1c'];
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
    ctx.strokeStyle = '#22304a88';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    const n = 9;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
      const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
      poly(ctx, [[px - 11, py], [px + 11, py], [px, py + 24]], cols[(i + seed) % cols.length]);
    }
  };
  bunt(6, 196, 268, 150, 46, 0);
  bunt(332, 150, 594, 196, 46, 3);

  // cobbled ground
  ctx.fillStyle = '#e8d5b5';
  ctx.fillRect(0, 468, PICTURE_W, 92);
  const cob = mulberry(23);
  for (let i = 0; i < 90; i++) {
    ell(ctx, cob() * 600, 476 + cob() * 78, 15 + cob() * 13, 6 + cob() * 4, cob() > 0.5 ? '#dcc49c' : '#f2e3c4');
  }

  // one market stall: posts, awning, counter
  const stall = (x, awningA, awningB) => {
    seg(ctx, x + 8, 258, x + 8, 478, '#6f4527', 7);
    seg(ctx, x + 162, 258, x + 162, 478, '#6f4527', 7);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - 8, 262); ctx.lineTo(x + 14, 214); ctx.lineTo(x + 156, 214); ctx.lineTo(x + 178, 262);
    ctx.closePath(); ctx.clip();
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? awningB : awningA;
      ctx.fillRect(x - 8 + i * 24, 210, 25, 56);
    }
    ctx.restore();
    for (let i = 0; i < 8; i++) {
      arcStroke(ctx, x + 4 + i * 23.5, 262, 11.5, 0, Math.PI, i % 2 ? awningB : awningA, 7);
    }
    rr(ctx, x, 404, 170, 74, 5, '#a9713f', '#6f4527');
    for (let i = 0; i < 4; i++) seg(ctx, x + 6, 422 + i * 16, x + 164, 422 + i * 16, '#8a5a3b', 3);
    rr(ctx, x - 4, 396, 178, 14, 5, '#c98a4b', '#6f4527');
  };

  // left stall: fruit
  stall(18, changed.has('awning-colour') ? '#4361ee' : '#e63946', '#fff8e7');
  const crate = (x, y, fruit, leaf) => {
    rr(ctx, x, y, 52, 30, 4, '#c98a4b', '#6f4527');
    for (let i = 0; i < 4; i++) {
      circ(ctx, x + 9 + i * 12, y - 2, 8.5, fruit);
      if (leaf) ell(ctx, x + 12 + i * 12, y - 11, 5, 3, '#2a9d4f', -0.5);
    }
    for (let i = 0; i < 3; i++) circ(ctx, x + 15 + i * 12, y - 13, 8.5, fruit);
  };
  crate(30, 366, '#e63946', true);
  crate(92, 366, '#ff9f1c', false);
  crate(60, 322, '#ffd93d', true);
  // hanging scale + jars
  seg(ctx, 168, 262, 168, 300, '#22304a', 3);
  arcStroke(ctx, 168, 306, 20, Math.PI * 0.05, Math.PI * 0.95, '#8d99ae', 5);
  circ(ctx, 160, 298, 8, '#e63946');
  circ(ctx, 176, 298, 8, '#ff9f1c');

  // middle stall: flowers and the price sign
  stall(215, '#2a9d8f', '#fff8e7');
  const flowerBucket = (x, y, petal, centre) => {
    poly(ctx, [[x, y], [x + 40, y], [x + 34, y + 40], [x + 6, y + 40]], '#8d99ae', '#22304a55');
    const pos = [[8, -16], [20, -26], [32, -16], [14, -34], [27, -36]];
    for (const [dx, dy] of pos) {
      seg(ctx, x + 20, y + 2, x + dx, y + dy + 6, '#2a9d4f', 3);
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ell(ctx, x + dx + Math.cos(a) * 6, y + dy + Math.sin(a) * 6, 5.5, 5.5, petal);
      }
      circ(ctx, x + dx, y + dy, 4.5, centre);
    }
  };
  flowerBucket(228, 356, '#f15bb5', '#ffd93d');
  flowerBucket(280, 356, changed.has('flower-colour') ? '#ffd93d' : '#ff8fa3', changed.has('flower-colour') ? '#8a5a00' : '#fff3b0');
  flowerBucket(332, 356, '#9b5de5', '#ffd93d');
  rr(ctx, 272, 414, 56, 44, 6, '#fff8e7', '#22304a');
  txt(ctx, 'ROSES', 300, 427, 13, '#55637a');
  txt(ctx, changed.has('price-sign') ? '9' : '5', 300, 447, 26, '#e63946');
  txt(ctx, 'coins', 322, 449, 11, '#55637a', 'left');

  // right stall: bread
  stall(412, '#f4a259', '#fff8e7');
  const baguette = (x, y, rot) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ell(ctx, 0, 0, 34, 10, '#e0a458');
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 10, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#b97c33';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    for (const dx of [-18, -6, 6, 18]) seg(ctx, dx - 4, -6, dx + 4, 4, '#b97c33', 3.5);
    ctx.restore();
  };
  baguette(448, 380, -0.55);
  baguette(484, 366, -0.3);
  if (!changed.has('baguette-gone')) baguette(522, 380, -0.02);
  rr(ctx, 428, 384, 64, 20, 5, '#c98a4b', '#6f4527');
  // pretzels and round loaves
  for (const px of [530, 556]) {
    arcStroke(ctx, px, 352, 13, 0, Math.PI * 2, '#b97c33', 7);
    seg(ctx, px - 9, 342, px + 9, 362, '#b97c33', 6);
    seg(ctx, px + 9, 342, px - 9, 362, '#b97c33', 6);
  }
  ell(ctx, 446, 330, 24, 15, '#e8b06a');
  seg(ctx, 434, 322, 458, 322, '#b97c33', 3.5);
  ell(ctx, 500, 326, 20, 13, '#d99a4e');

  // balloons tied to the right stall
  const balloon = (x, y, color) => {
    ell(ctx, x, y, 21, 26, color);
    ell(ctx, x - 7, y - 9, 6, 10, 'rgba(255,255,255,0.55)', -0.4);
    poly(ctx, [[x - 4, y + 26], [x + 4, y + 26], [x, y + 33]], color);
    ctx.beginPath();
    ctx.moveTo(x, y + 33);
    ctx.quadraticCurveTo(x - 8, y + 70, 574, 300);
    ctx.strokeStyle = '#22304a77';
    ctx.lineWidth = 2;
    ctx.stroke();
  };
  balloon(520, 128, '#f15bb5');
  balloon(558, 108, changed.has('balloon-colour') ? '#2ec4b6' : '#e63946');
  balloon(540, 162, '#ffd93d');

  // shoppers in the gaps
  const shopper = (x, y, dress, skin, hat) => {
    poly(ctx, [[x - 17, y + 62], [x, y - 6], [x + 17, y + 62]], dress);
    circ(ctx, x, y - 20, 14, skin);
    ell(ctx, x, y - 30, 21, 6, hat);
    rr(ctx, x - 11, y - 44, 22, 15, 5, hat);
    seg(ctx, x + 8, y + 14, x + 24, y + 34, skin, 7);
    rr(ctx, x + 18, y + 32, 20, 24, 4, '#c98a4b', '#6f4527');
    circ(ctx, x + 24, y + 30, 6, '#e63946');
    circ(ctx, x + 33, y + 30, 6, '#ff9f1c');
  };
  shopper(200, 440, '#4361ee', '#f2c29b', '#ffd93d');
  shopper(400, 446, '#e63946', '#a9714b', '#2ec4b6');

  // the market cat, supervising
  ell(ctx, 508, 540, 42, 9, 'rgba(90,60,30,0.25)');
  catSitting(ctx, 508, 500, 1.05,
    changed.has('cat-colour') ? '#8d99ae' : '#f4842c',
    changed.has('cat-colour') ? '#e2e8f0' : '#ffe8d6');
  // a dropped fish for the cat
  ell(ctx, 452, 538, 16, 7, '#90c7e8', 0.2);
  poly(ctx, [[438, 536], [428, 528], [429, 544]], '#5ea8d3');
  circ(ctx, 462, 536, 2.4, '#22304a');

  paperGrain(ctx, 202);
}

const MARKET_DIFFS = [
  { id: 'awning-colour', x: 103, y: 238, r: 56, label: 'The fruit stall awning changed colour' },
  { id: 'clock-time', x: 300, y: 168, r: 42, label: 'The tower clock tells a new time' },
  { id: 'flower-colour', x: 300, y: 330, r: 50, label: 'The middle flowers turned to sunflowers' },
  { id: 'price-sign', x: 300, y: 436, r: 40, label: 'Roses cost more in the twin' },
  { id: 'baguette-gone', x: 518, y: 368, r: 46, label: 'A baguette went missing' },
  { id: 'balloon-colour', x: 545, y: 132, r: 54, label: 'One balloon changed colour' },
  { id: 'cat-colour', x: 508, y: 488, r: 48, label: 'The market cat is a different cat' },
];

/* ---------------- scene 3: Botanic Garden (9 differences) ---------------- */

function paintBotanicGarden(ctx, changed) {
  skyGradient(ctx, [[0, '#8fd8f2'], [0.55, '#cdeffd'], [1, '#eafbe7']], 360);
  glow(ctx, 540, 66, 84, 'rgba(255,240,180,0.65)');
  circ(ctx, 540, 66, 30, '#ffd93d', '#e8a90c');
  cloud(ctx, 330, 62, 0.8, 'rgba(255,255,255,0.95)');
  cloud(ctx, 96, 52, 0.6, 'rgba(255,255,255,0.9)');

  // a rainbow arching behind the tree
  const rainbow = ['#ff6b5e', '#ff9f1c', '#ffd93d', '#6bcb77', '#4d96ff', '#9b5de5'];
  rainbow.forEach((c, i) => arcStroke(ctx, 430, 372, 252 - i * 15, Math.PI * 1.02, Math.PI * 1.98, c + 'bb', 14));

  // distant hedge and fence
  ctx.fillStyle = '#7fb069';
  ctx.fillRect(0, 322, PICTURE_W, 46);
  const hedgeRnd = mulberry(31);
  for (let i = 0; i < 60; i++) circ(ctx, hedgeRnd() * 600, 322 + hedgeRnd() * 14, 12 + hedgeRnd() * 10, hedgeRnd() > 0.5 ? '#8fbc74' : '#6da35a');
  for (let x = 6; x < 600; x += 34) {
    rr(ctx, x, 344, 9, 52, 3, '#fff8e7', '#d8cdb4');
    poly(ctx, [[x, 344], [x + 4.5, 334], [x + 9, 344]], '#fff8e7');
  }
  seg(ctx, 0, 362, 600, 362, '#e8dcc0', 6);
  seg(ctx, 0, 384, 600, 384, '#e8dcc0', 6);

  // lawn
  groundGradient(ctx, [[0, '#95d16b'], [1, '#5da24a']], 392);
  const grass = mulberry(53);
  for (let i = 0; i < 130; i++) {
    const gx = grass() * 600;
    const gy = 400 + grass() * 152;
    seg(ctx, gx, gy, gx - 3, gy - 9 - grass() * 6, 'rgba(46,110,52,0.5)', 2.4);
    seg(ctx, gx + 4, gy, gx + 7, gy - 8 - grass() * 6, 'rgba(46,110,52,0.4)', 2.4);
  }
  // stepping-stone path winding to the fountain
  for (const [px, py, pr] of [[300, 544, 30], [288, 512, 25], [306, 484, 21], [330, 462, 17], [356, 446, 14]]) {
    ell(ctx, px, py, pr, pr * 0.42, '#e8dcc0');
    ell(ctx, px, py - 2, pr * 0.8, pr * 0.3, '#f4ecd8');
  }

  // the big apple tree, left
  poly(ctx, [[128, 430], [146, 300], [158, 300], [182, 430]], '#7a4a2b');
  seg(ctx, 152, 330, 104, 268, '#7a4a2b', 15);
  seg(ctx, 154, 318, 214, 262, '#7a4a2b', 13);
  seg(ctx, 150, 300, 150, 238, '#7a4a2b', 12);
  const canopy = [[150, 168, 88], [84, 216, 58], [218, 212, 60], [112, 128, 54], [196, 124, 52], [150, 238, 62]];
  for (const [cx, cy, cr] of canopy) circ(ctx, cx, cy, cr, '#3e8914');
  for (const [cx, cy, cr] of canopy) circ(ctx, cx - cr * 0.25, cy - cr * 0.3, cr * 0.62, '#55a630');
  const leafRnd = mulberry(97);
  for (let i = 0; i < 70; i++) {
    const a = leafRnd() * Math.PI * 2;
    const d = leafRnd() * 105;
    ell(ctx, 150 + Math.cos(a) * d, 182 + Math.sin(a) * d * 0.82, 9, 5, leafRnd() > 0.5 ? '#6abf4b' : '#2f6d10', a);
  }
  const appleColour = changed.has('apples-gold') ? '#ffb703' : '#e63946';
  const appleSpots = [[96, 150], [150, 108], [206, 146], [76, 222], [128, 196], [186, 206], [232, 238], [112, 262], [168, 262], [150, 160]];
  for (const [ax, ay] of appleSpots) {
    circ(ctx, ax, ay, 11, appleColour, 'rgba(34,48,74,0.3)');
    ell(ctx, ax - 4, ay - 4, 3.5, 5, 'rgba(255,255,255,0.6)', -0.5);
    seg(ctx, ax, ay - 10, ax + 2, ay - 16, '#5d3d20', 3);
    ell(ctx, ax + 8, ay - 14, 6, 3.4, '#55a630', -0.5);
  }
  // birdhouse nailed to the trunk
  rr(ctx, 222, 252, 40, 44, 4, '#f4a259', '#22304a55');
  poly(ctx, [[216, 254], [242, 228], [268, 254]], changed.has('birdhouse-roof') ? '#0e7c86' : '#e63946', '#22304a55');
  circ(ctx, 242, 270, 9, '#5d3d20');
  seg(ctx, 242, 286, 242, 294, '#5d3d20', 4);
  bird(ctx, 242, 300, 0.55, '#4361ee');

  // beehive hanging from the right branch
  if (!changed.has('beehive-gone')) {
    seg(ctx, 286, 252, 286, 274, '#5d3d20', 3.5);
    ell(ctx, 286, 306, 27, 34, '#f4b942');
    for (const hy of [282, 296, 310, 324]) arcStroke(ctx, 286, hy - 8, 26 - Math.abs(hy - 303) * 0.35, Math.PI * 0.12, Math.PI * 0.88, '#d98e1b', 5);
    circ(ctx, 286, 324, 6.5, '#5d3d20');
  }
  // bees doing their rounds
  const bee = (x, y) => {
    ell(ctx, x, y, 9, 7, '#ffd93d');
    seg(ctx, x - 2, y - 6, x - 2, y + 6, '#22304a', 3.5);
    seg(ctx, x + 4, y - 5, x + 4, y + 5, '#22304a', 3.5);
    ell(ctx, x - 1, y - 10, 7, 4, 'rgba(255,255,255,0.8)', -0.5);
  };
  bee(332, 272);
  bee(214, 330);
  bee(470, 250);

  // butterflies
  const butterfly = (x, y, wing, spot) => {
    ell(ctx, x - 13, y - 6, 14, 9, wing, -0.6);
    ell(ctx, x + 13, y - 6, 14, 9, wing, 0.6);
    ell(ctx, x - 10, y + 8, 10, 7, wing, 0.5);
    ell(ctx, x + 10, y + 8, 10, 7, wing, -0.5);
    circ(ctx, x - 14, y - 7, 3.4, spot);
    circ(ctx, x + 14, y - 7, 3.4, spot);
    ell(ctx, x, y, 3.6, 13, '#22304a');
    seg(ctx, x, y - 12, x - 8, y - 22, '#22304a', 2.4);
    seg(ctx, x, y - 12, x + 8, y - 22, '#22304a', 2.4);
    circ(ctx, x - 8, y - 23, 3, '#22304a');
    circ(ctx, x + 8, y - 23, 3, '#22304a');
  };
  butterfly(336, 176, changed.has('butterfly-colour') ? '#ff9f1c' : '#9b5de5', '#fff3b0');
  butterfly(452, 150, '#4d96ff', '#ffffff');
  butterfly(120, 352, '#f15bb5', '#ffe5ec');

  // fountain, centre right
  ell(ctx, 398, 452, 86, 20, '#8d99ae');
  ell(ctx, 398, 446, 80, 17, '#a8dadc');
  ell(ctx, 398, 444, 62, 12, '#caf0f8');
  rr(ctx, 388, 372, 20, 72, 6, '#8d99ae', '#22304a44');
  ell(ctx, 398, 376, 42, 11, '#a8dadc');
  ell(ctx, 398, 373, 34, 8, '#caf0f8');
  circ(ctx, 398, 356, 10, '#8d99ae', '#22304a44');
  const streams = changed.has('fountain-stream') ? [-1, 1] : [-1, 0, 1];
  for (const s of streams) {
    ctx.beginPath();
    ctx.moveTo(398, 350);
    ctx.quadraticCurveTo(398 + s * 44, 318, 398 + s * (s === 0 ? 2 : 58), s === 0 ? 330 : 372);
    ctx.strokeStyle = 'rgba(120,200,240,0.9)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
    circ(ctx, 398 + s * (s === 0 ? 2 : 58), s === 0 ? 332 : 374, 4, 'rgba(160,220,250,0.9)');
  }
  for (const [sx, sy] of [[352, 440], [398, 436], [444, 440]]) sparkleStar(ctx, sx, sy, 7, 'rgba(255,255,255,0.85)');

  // sunflowers standing guard, far right
  const sunflower = (x, y, s, sleepy) => {
    seg(ctx, x, y + 96 * s, x, y + 14 * s, '#2f6d10', 7 * s);
    ell(ctx, x - 16 * s, y + 58 * s, 16 * s, 8 * s, '#55a630', -0.6);
    ell(ctx, x + 16 * s, y + 76 * s, 16 * s, 8 * s, '#55a630', 0.6);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ell(ctx, x + Math.cos(a) * 27 * s, y + Math.sin(a) * 27 * s, 15 * s, 8 * s, '#ffd93d', a);
    }
    circ(ctx, x, y, 23 * s, sleepy ? '#a9713f' : '#8a5a2b', '#6f4527');
    if (sleepy) {
      arcStroke(ctx, x - 9 * s, y - 2 * s, 5 * s, Math.PI * 1.1, Math.PI * 1.9, '#3d2b12', 3 * s);
      arcStroke(ctx, x + 9 * s, y - 2 * s, 5 * s, Math.PI * 1.1, Math.PI * 1.9, '#3d2b12', 3 * s);
      circ(ctx, x, y + 9 * s, 4 * s, '#3d2b12');
    } else {
      circ(ctx, x - 8 * s, y - 3 * s, 3.2 * s, '#3d2b12');
      circ(ctx, x + 8 * s, y - 3 * s, 3.2 * s, '#3d2b12');
      arcStroke(ctx, x, y + 3 * s, 9 * s, Math.PI * 0.15, Math.PI * 0.85, '#3d2b12', 3.4 * s);
      ell(ctx, x - 14 * s, y + 6 * s, 5 * s, 3.4 * s, '#ff9e8a99');
      ell(ctx, x + 14 * s, y + 6 * s, 5 * s, 3.4 * s, '#ff9e8a99');
    }
  };
  sunflower(548, 296, 1.05, changed.has('sunflower-sleepy'));
  sunflower(500, 336, 0.78, false);
  sunflower(578, 356, 0.66, false);

  // tulip beds along the bottom
  const tulipBed = (x, y, w, colours) => {
    ell(ctx, x + w / 2, y + 26, w / 2, 17, '#6b4a2f');
    const n = Math.floor(w / 26);
    for (let i = 0; i < n; i++) {
      const tx = x + 16 + i * 26;
      const ty = y + (i % 2) * 12;
      seg(ctx, tx, ty + 24, tx, ty + 2, '#2f6d10', 3.5);
      ell(ctx, tx - 7, ty + 16, 8, 4, '#55a630', -0.7);
      const c = colours[i % colours.length];
      poly(ctx, [[tx - 8, ty - 12], [tx - 8, ty + 4], [tx, ty + 9], [tx + 8, ty + 4], [tx + 8, ty - 12],
        [tx + 4, ty - 6], [tx, ty - 13], [tx - 4, ty - 6]], c);
    }
  };
  tulipBed(18, 472, 210, changed.has('tulips-white') ? ['#ffffff', '#f1faee'] : ['#ff6b8a', '#f15bb5']);
  tulipBed(404, 496, 180, ['#ffd93d', '#ff9f1c']);

  // bench, watering can, and the garden gnome
  rr(ctx, 452, 452, 96, 12, 5, '#8a5a3b');
  rr(ctx, 452, 428, 96, 10, 5, '#a9713f');
  seg(ctx, 460, 464, 460, 488, '#5d3d20', 7);
  seg(ctx, 540, 464, 540, 488, '#5d3d20', 7);
  seg(ctx, 458, 452, 458, 430, '#5d3d20', 6);
  seg(ctx, 542, 452, 542, 430, '#5d3d20', 6);
  if (!changed.has('watering-can-gone')) {
    rr(ctx, 430, 486, 40, 30, 7, '#2ec4b6', '#0a5a62');
    poly(ctx, [[430, 494], [404, 478], [398, 488], [430, 508]], '#25a99b');
    circ(ctx, 402, 482, 8, '#0a5a62');
    arcStroke(ctx, 450, 488, 15, Math.PI, Math.PI * 2, '#0a5a62', 5);
    for (const [dx, dy] of [[392, 496], [386, 510], [396, 522]]) circ(ctx, dx, dy, 3.4, 'rgba(120,200,240,0.9)');
  }
  // gnome by the path
  ell(ctx, 262, 536, 30, 8, 'rgba(46,110,52,0.35)');
  poly(ctx, [[240, 536], [262, 478], [284, 536]], '#4361ee');
  rr(ctx, 246, 516, 32, 9, 4, '#22304a');
  rr(ctx, 257, 515, 11, 11, 2, '#ffd93d');
  circ(ctx, 262, 476, 17, '#f2c29b');
  ell(ctx, 262, 492, 15, 17, '#ffffff');
  circ(ctx, 262, 480, 6, '#f2a65a');
  circ(ctx, 255, 470, 2.8, '#22304a');
  circ(ctx, 269, 470, 2.8, '#22304a');
  poly(ctx, [[240, 466], [262, 408], [284, 466]], changed.has('gnome-hat') ? '#4361ee' : '#e63946', '#22304a44');
  circ(ctx, 262, 406, 7, '#fff8e7');

  paperGrain(ctx, 303);
}

const GARDEN_DIFFS = [
  { id: 'apples-gold', x: 150, y: 176, r: 64, label: 'The apples turned to gold' },
  { id: 'birdhouse-roof', x: 242, y: 250, r: 40, label: 'The birdhouse got a new roof' },
  { id: 'beehive-gone', x: 286, y: 306, r: 42, label: 'The beehive vanished' },
  { id: 'butterfly-colour', x: 336, y: 176, r: 40, label: 'One butterfly changed its wings' },
  { id: 'fountain-stream', x: 398, y: 344, r: 48, label: 'The fountain lost a stream' },
  { id: 'sunflower-sleepy', x: 548, y: 296, r: 46, label: 'The tall sunflower fell asleep' },
  { id: 'tulips-white', x: 122, y: 482, r: 56, label: 'The pink tulips turned white' },
  { id: 'watering-can-gone', x: 434, y: 496, r: 44, label: 'The watering can is gone' },
  { id: 'gnome-hat', x: 262, y: 440, r: 46, label: 'The gnome swapped his hat' },
];

/* ---------------- scene 4: Night Station (11 differences) ---------------- */

function paintNightStation(ctx, changed) {
  skyGradient(ctx, [[0, '#141b3d'], [0.55, '#26336b'], [1, '#3d4a8a']], 470);
  const starRnd = mulberry(71);
  for (let i = 0; i < 110; i++) {
    const sx = starRnd() * 600;
    const sy = starRnd() * 300;
    circ(ctx, sx, sy, 0.9 + starRnd() * 1.8, `rgba(255,255,240,${0.35 + starRnd() * 0.6})`);
  }
  sparkleStar(ctx, 196, 66, 9, '#fff3b0');
  sparkleStar(ctx, 486, 52, 8, '#fff3b0');
  sparkleStar(ctx, 356, 110, 7, '#ffffff');

  // the moon over the rooftops
  glow(ctx, 92, 92, 104, 'rgba(255,243,176,0.35)');
  circ(ctx, 92, 92, 42, '#fdf0c0', '#e3c878');
  circ(ctx, 78, 80, 8, '#ecd9a0');
  circ(ctx, 104, 104, 6, '#ecd9a0');
  circ(ctx, 96, 72, 5, '#ecd9a0');
  arcStroke(ctx, 80, 96, 6, Math.PI * 1.1, Math.PI * 1.9, '#a98a3f', 3.4);
  arcStroke(ctx, 106, 96, 6, Math.PI * 1.1, Math.PI * 1.9, '#a98a3f', 3.4);
  arcStroke(ctx, 93, 104, 10, Math.PI * 0.2, Math.PI * 0.8, '#a98a3f', 3.4);
  if (changed.has('moon-crescent')) {
    circ(ctx, 116, 80, 38, '#1d2650');
  }

  // station building
  rr(ctx, 56, 196, 488, 150, 4, '#5a4a7a');
  poly(ctx, [[44, 198], [300, 138], [556, 198]], '#3a2f5e', '#241c42');
  for (let i = 0; i < 9; i++) seg(ctx, 76 + i * 56, 190 - Math.abs(i - 4) * -2, 96 + i * 56, 172 + Math.abs(i - 4) * 6, 'rgba(255,255,255,0.09)', 5);
  rr(ctx, 196, 152, 208, 40, 8, '#241c42', '#ffd93d');
  txt(ctx, 'MOONVALE', 300, 173, 27, '#ffd93d');
  clockFace(ctx, 300, 240, 30,
    changed.has('station-clock') ? (11.8 / 12) * Math.PI * 2 : (7 / 12) * Math.PI * 2,
    changed.has('station-clock') ? 5.6 : 0.4);
  // arched windows, warm inside
  for (const wx of [92, 152, 396, 456]) {
    rr(ctx, wx, 222, 40, 66, 18, '#ffd9a0', '#241c42');
    seg(ctx, wx + 20, 222, wx + 20, 288, '#241c42', 3.5);
    seg(ctx, wx, 254, wx + 40, 254, '#241c42', 3.5);
    glow(ctx, wx + 20, 255, 46, 'rgba(255,200,110,0.28)');
  }
  // the poster by the door
  rr(ctx, 128, 300, 46, 0, 0, null);
  rr(ctx, 232, 286, 40, 54, 3, '#fff8e7', '#241c42');
  if (changed.has('poster-heart')) {
    ctx.beginPath();
    ctx.moveTo(252, 322);
    ctx.bezierCurveTo(228, 300, 240, 284, 252, 296);
    ctx.bezierCurveTo(264, 284, 276, 300, 252, 322);
    ctx.fillStyle = '#e63946';
    ctx.fill();
  } else {
    sparkleStar(ctx, 252, 306, 15, '#ffb703');
  }
  txt(ctx, 'VISIT', 252, 332, 10.5, '#55637a');

  // hanging platform sign
  seg(ctx, 415, 196, 415, 218, '#241c42', 5);
  rr(ctx, 388, 218, 54, 54, 9, '#0e7c86', '#fff8e7');
  txt(ctx, changed.has('platform-number') ? '5' : '3', 415, 247, 38, '#ffffff');

  // steam drifting over the train
  const puff = (x, y, r) => {
    circ(ctx, x, y, r, 'rgba(240,244,255,0.9)');
    circ(ctx, x - r * 0.7, y + r * 0.25, r * 0.7, 'rgba(240,244,255,0.85)');
    circ(ctx, x + r * 0.7, y + r * 0.25, r * 0.72, 'rgba(240,244,255,0.85)');
  };
  puff(492, 272, 24);
  puff(536, 246, 18);
  if (!changed.has('steam-puff-gone')) puff(350, 264, 21);
  puff(120, 282, 16);

  // the night train
  const trainY = 330;
  rr(ctx, 30, trainY, 540, 116, 16, '#2b4c7e', '#16263f');
  rr(ctx, 30, trainY, 540, 26, 13, '#3d639b');
  const stripeColour = changed.has('train-stripe') ? '#ff6b5e' : '#2ec4b6';
  ctx.fillStyle = stripeColour;
  ctx.fillRect(30, trainY + 84, 540, 13);
  // windows with passengers
  const windowXs = [58, 128, 198, 268, 338, 408, 478];
  windowXs.forEach((wx, i) => {
    const dark = changed.has('window-dark') && i === 2;
    rr(ctx, wx, trainY + 36, 52, 42, 9, dark ? '#1a2440' : '#ffe3a3', '#16263f');
    if (!dark) {
      if (i % 2 === 0) {
        circ(ctx, wx + 26, trainY + 62, 11, i === 4 ? '#a9714b' : '#f2c29b');
        arcStroke(ctx, wx + 26, trainY + 56, 11, Math.PI, Math.PI * 2, i === 0 ? '#3a2f5e' : '#6b4f2a', 7);
      } else {
        rr(ctx, wx + 12, trainY + 50, 28, 20, 3, '#fff8e7');
        seg(ctx, wx + 26, trainY + 50, wx + 26, trainY + 70, '#d8cdb4', 3);
      }
      glow(ctx, wx + 26, trainY + 57, 40, 'rgba(255,210,130,0.25)');
    }
  });
  txt(ctx, 'MOONVALE LINE', 300, trainY + 16, 15, '#cfe3ff');
  // doors and wheels
  for (const dx of [104, 314, 524]) {
    rr(ctx, dx, trainY + 30, 30, 84, 6, '#24406b', '#16263f');
    rr(ctx, dx + 6, trainY + 38, 18, 26, 4, '#ffe3a3', '#16263f');
  }
  for (const wx of [86, 170, 300, 384, 500]) {
    circ(ctx, wx, trainY + 124, 17, '#16263f', '#8d99ae');
    circ(ctx, wx, trainY + 124, 6, '#8d99ae');
  }
  seg(ctx, 20, trainY + 142, 580, trainY + 142, '#8d99ae', 5);
  for (let x = 34; x < 580; x += 36) seg(ctx, x, trainY + 136, x - 6, trainY + 150, '#5d4a33', 7);

  // platform foreground
  ctx.fillStyle = '#4a4468';
  ctx.fillRect(0, 486, PICTURE_W, 74);
  seg(ctx, 0, 486, 600, 486, '#ffd93d', 5);
  const platRnd = mulberry(13);
  for (let i = 0; i < 40; i++) ell(ctx, platRnd() * 600, 496 + platRnd() * 58, 18 + platRnd() * 16, 5, 'rgba(255,255,255,0.07)');
  // a puddle catching the lamplight
  ell(ctx, 330, 532, 62, 11, '#5d6fa8');
  ell(ctx, 330, 530, 46, 7, '#8fa3d9');
  seg(ctx, 300, 530, 360, 530, 'rgba(255,227,163,0.8)', 3.5);

  // platform lamps
  const lamp = (x, lit) => {
    seg(ctx, x, 500, x, 330, '#241c42', 7);
    arcStroke(ctx, x, 330, 22, Math.PI, Math.PI * 1.62, '#241c42', 6);
    const lx = x + (x < 300 ? 20 : -20);
    if (lit) glow(ctx, lx, 322, 74, 'rgba(255,214,130,0.5)');
    circ(ctx, lx, 322, 13, lit ? '#ffe9a8' : '#6b7194', '#241c42');
    poly(ctx, [[lx - 17, 314], [lx, 298], [lx + 17, 314]], '#241c42');
  };
  lamp(64, true);
  lamp(528, !changed.has('lamp-out'));

  // signal at the platform end
  seg(ctx, 572, 470, 572, 268, '#241c42', 7);
  rr(ctx, 556, 214, 32, 58, 8, '#16263f', '#8d99ae');
  const signalGreen = changed.has('signal-colour');
  circ(ctx, 572, 230, 10, signalGreen ? '#3d4a5e' : '#ff4757');
  circ(ctx, 572, 256, 10, signalGreen ? '#2ed573' : '#3d4a5e');
  glow(ctx, 572, signalGreen ? 256 : 230, 34, signalGreen ? 'rgba(46,213,115,0.45)' : 'rgba(255,71,87,0.45)');

  // bench, suitcases, and the station cat
  rr(ctx, 36, 502, 110, 11, 5, '#8a5a3b');
  rr(ctx, 36, 480, 110, 10, 5, '#a9713f');
  seg(ctx, 46, 513, 46, 536, '#241c42', 7);
  seg(ctx, 136, 513, 136, 536, '#241c42', 7);
  if (!changed.has('station-cat-gone')) {
    ell(ctx, 92, 474, 30, 13, '#f4842c');
    circ(ctx, 120, 468, 12, '#f4842c');
    poly(ctx, [[112, 460], [114, 448], [121, 457]], '#f4842c');
    poly(ctx, [[124, 458], [130, 448], [131, 460]], '#f4842c');
    arcStroke(ctx, 116, 468, 5, Math.PI * 1.1, Math.PI * 1.9, '#7a3c00', 2.6);
    arcStroke(ctx, 64, 478, 14, Math.PI * 0.7, Math.PI * 1.5, '#f4842c', 7);
    seg(ctx, 84, 464, 84, 484, '#d96f1e', 5);
    seg(ctx, 98, 463, 98, 485, '#d96f1e', 5);
  }
  const suitcase = (x, y, w, h, body, strap) => {
    rr(ctx, x, y, w, h, 7, body, '#241c42');
    seg(ctx, x + w * 0.3, y, x + w * 0.3, y + h, strap, 6);
    seg(ctx, x + w * 0.7, y, x + w * 0.7, y + h, strap, 6);
    arcStroke(ctx, x + w / 2, y, 11, Math.PI, Math.PI * 2, '#241c42', 5);
    rr(ctx, x + w * 0.42, y + h * 0.4, 14, 10, 2, '#fff8e7');
  };
  suitcase(168, 498, 58, 42, changed.has('suitcase-colour') ? '#9b5de5' : '#e63946', '#ffd93d');
  suitcase(186, 466, 46, 34, '#2a9d8f', '#fff8e7');
  // a forgotten umbrella leaning on the bench
  seg(ctx, 158, 536, 146, 468, '#241c42', 4);
  poly(ctx, [[122, 472], [146, 440], [170, 472], [158, 464], [146, 472], [134, 464]], '#f15bb5', '#241c42');

  paperGrain(ctx, 404, 'rgba(0,0,20,0.07)', 'rgba(255,255,255,0.045)');
}

const STATION_DIFFS = [
  { id: 'moon-crescent', x: 92, y: 92, r: 48, label: 'The moon turned crescent' },
  { id: 'station-clock', x: 300, y: 240, r: 42, label: 'The station clock jumped ahead' },
  { id: 'poster-heart', x: 252, y: 306, r: 40, label: 'The poster swapped its star for a heart' },
  { id: 'platform-number', x: 415, y: 245, r: 42, label: 'You are on a different platform' },
  { id: 'steam-puff-gone', x: 350, y: 264, r: 42, label: 'A puff of steam drifted away' },
  { id: 'signal-colour', x: 572, y: 243, r: 40, label: 'The signal changed to green' },
  { id: 'window-dark', x: 224, y: 387, r: 44, label: 'One carriage window went dark' },
  { id: 'train-stripe', x: 380, y: 420, r: 46, label: 'The train stripe changed colour' },
  { id: 'lamp-out', x: 508, y: 322, r: 46, label: 'The far lamp went out' },
  { id: 'station-cat-gone', x: 94, y: 472, r: 44, label: 'The station cat slipped away' },
  { id: 'suitcase-colour', x: 197, y: 518, r: 44, label: 'The big suitcase changed colour' },
];

/* ---------------- scene 5: Festival Dusk (13 differences) ---------------- */

function paintFestivalDusk(ctx, changed) {
  skyGradient(ctx, [[0, '#2b2a5e'], [0.45, '#7b4a8a'], [0.75, '#e76f8a'], [1, '#ffb59e']], 470);
  const starRnd = mulberry(113);
  for (let i = 0; i < 70; i++) {
    circ(ctx, starRnd() * 600, starRnd() * 210, 0.8 + starRnd() * 1.6, `rgba(255,255,240,${0.3 + starRnd() * 0.6})`);
  }
  // a small early moon
  glow(ctx, 558, 58, 66, 'rgba(255,243,176,0.35)');
  circ(ctx, 558, 58, 27, '#fdf0c0', '#e3c878');
  circ(ctx, 550, 50, 5, '#ecd9a0');
  circ(ctx, 566, 66, 4, '#ecd9a0');
  if (changed.has('festival-moon')) circ(ctx, 574, 48, 24, '#35336b');

  // fireworks over the fairground
  const firework = (x, y, r, colour, inner) => {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const long = i % 2 === 0;
      seg(ctx, x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.35,
        x + Math.cos(a) * r * (long ? 1 : 0.72), y + Math.sin(a) * r * (long ? 1 : 0.72), colour, 4);
      circ(ctx, x + Math.cos(a) * r * (long ? 1.05 : 0.78), y + Math.sin(a) * r * (long ? 1.05 : 0.78), 3.6, inner);
    }
    circ(ctx, x, y, 6, inner);
    glow(ctx, x, y, r * 1.5, 'rgba(255,220,160,0.22)');
  };
  firework(468, 112, 46, changed.has('firework-colour') ? '#f15bb5' : '#ffd93d',
    changed.has('firework-colour') ? '#ffe5ec' : '#fff3b0');
  firework(66, 84, 34, '#2ec4b6', '#caf0f8');
  firework(352, 62, 28, '#ff9f1c', '#ffe8d6');

  // distant fairground silhouettes
  poly(ctx, [[0, 470], [0, 420], [60, 392], [120, 420], [210, 400], [300, 424], [420, 402], [520, 424], [600, 406], [600, 470]], 'rgba(43,42,94,0.55)');

  // the great wheel, left
  const wheelX = 178;
  const wheelY = 238;
  const wheelR = 138;
  seg(ctx, wheelX, wheelY, wheelX - 74, 452, '#241c42', 11);
  seg(ctx, wheelX, wheelY, wheelX + 74, 452, '#241c42', 11);
  seg(ctx, wheelX - 48, 392, wheelX + 48, 392, '#241c42', 7);
  arcStroke(ctx, wheelX, wheelY, wheelR, 0, Math.PI * 2, '#ffe9a8', 6);
  arcStroke(ctx, wheelX, wheelY, wheelR - 26, 0, Math.PI * 2, 'rgba(255,233,168,0.5)', 3.5);
  const cabinColours = ['#e63946', '#ffd93d', '#2ec4b6', '#f15bb5', '#4361ee', '#ff9f1c', '#6bcb77', '#9b5de5'];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const cx = wheelX + Math.cos(a) * wheelR;
    const cy = wheelY + Math.sin(a) * wheelR;
    seg(ctx, wheelX, wheelY, cx, cy, 'rgba(255,233,168,0.75)', 4);
    seg(ctx, cx, cy, cx, cy + 12, '#241c42', 4);
    let colour = cabinColours[i];
    if (i === 0 && changed.has('cabin-colour')) colour = '#2ec4b6';
    rr(ctx, cx - 21, cy + 12, 42, 34, 9, colour, '#241c42');
    rr(ctx, cx - 13, cy + 19, 26, 15, 4, '#ffe9a8');
    circ(ctx, cx, cy + 27, 5.5, '#f2c29b');
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    circ(ctx, wheelX + Math.cos(a) * wheelR, wheelY + Math.sin(a) * wheelR, 4,
      i % 2 ? '#ffd93d' : '#ff8fa3');
  }
  glow(ctx, wheelX, wheelY, 62, 'rgba(255,217,61,0.35)');
  circ(ctx, wheelX, wheelY, 21, changed.has('wheel-hub') ? '#f15bb5' : '#ffd93d', '#241c42');
  sparkleStar(ctx, wheelX, wheelY, 13, '#fff8e7');

  // string lights swooping across the sky
  const stringLights = (x1, y1, x2, y2, sag, flipOne) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
    ctx.strokeStyle = 'rgba(20,16,48,0.8)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    const cols = ['#ffd93d', '#ff8fa3', '#2ec4b6', '#ffd93d', '#f15bb5'];
    const n = 11;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
      const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
      let colour = cols[i % cols.length];
      if (flipOne && i === 5) colour = '#4361ee';
      seg(ctx, px, py, px, py + 7, '#241c42', 2.5);
      glow(ctx, px, py + 14, 17, 'rgba(255,220,140,0.4)');
      circ(ctx, px, py + 14, 6.5, colour, 'rgba(36,28,66,0.6)');
    }
  };
  stringLights(20, 168, 330, 132, 74, changed.has('string-light'));
  stringLights(330, 132, 592, 190, 66, false);

  // pennant bunting between the rides
  const pennants = (x1, y1, x2, y2) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, y1 + 52, x2, y2);
    ctx.strokeStyle = 'rgba(20,16,48,0.8)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    const cols = ['#e63946', '#ffd93d', '#2ec4b6', '#f15bb5', '#4361ee', '#ff9f1c', '#6bcb77'];
    for (let i = 1; i < 8; i++) {
      const t = i / 8;
      const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
      const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (y1 + 52) + t * t * y2;
      let colour = cols[i % cols.length];
      if (changed.has('pennant-colour') && i === 4) colour = '#ffffff';
      poly(ctx, [[px - 12, py], [px + 12, py], [px, py + 27]], colour);
    }
  };
  pennants(300, 196, 452, 210);

  // the carousel, right
  const carX = 472;
  seg(ctx, carX, 238, carX, 452, '#241c42', 9);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(carX - 108, 300);
  ctx.lineTo(carX, 232);
  ctx.lineTo(carX + 108, 300);
  ctx.closePath();
  ctx.clip();
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#fff8e7' : (changed.has('carousel-roof') ? '#9b5de5' : '#e63946');
    ctx.fillRect(carX - 108 + i * 24, 228, 25, 76);
  }
  ctx.restore();
  poly(ctx, [[carX - 108, 300], [carX, 232], [carX + 108, 300]], null, '#241c42');
  for (let i = 0; i < 9; i++) {
    arcStroke(ctx, carX - 96 + i * 24, 300, 12, 0, Math.PI, i % 2 ? '#fff8e7' : (changed.has('carousel-roof') ? '#9b5de5' : '#e63946'), 7);
    circ(ctx, carX - 96 + i * 24, 312, 4, '#ffd93d');
  }
  poly(ctx, [[carX, 232], [carX + 34, 222], [carX, 210]], '#ffd93d');
  ell(ctx, carX, 452, 104, 17, '#5a4a7a');
  ell(ctx, carX, 446, 96, 14, '#7b6ba8');
  const horse = (x, y, s, body, mane) => {
    seg(ctx, x, y - 66 * s, x, y + 40 * s, '#ffd93d', 4.5 * s);
    ell(ctx, x, y, 30 * s, 15 * s, body);
    poly(ctx, [[x + 20 * s, y - 8 * s], [x + 38 * s, y - 30 * s], [x + 48 * s, y - 22 * s], [x + 32 * s, y + 2 * s]], body);
    ell(ctx, x + 44 * s, y - 24 * s, 11 * s, 7 * s, body, 0.5);
    poly(ctx, [[x + 34 * s, y - 34 * s], [x + 38 * s, y - 46 * s], [x + 42 * s, y - 33 * s]], body);
    for (let i = 0; i < 4; i++) ell(ctx, x + (30 - i * 6) * s, y - (26 - i * 5) * s, 6 * s, 10 * s, mane, 0.5);
    arcStroke(ctx, x - 32 * s, y - 6 * s, 15 * s, Math.PI * 0.6, Math.PI * 1.5, mane, 7 * s);
    seg(ctx, x + 18 * s, y + 10 * s, x + 30 * s, y + 28 * s, body, 7 * s);
    seg(ctx, x + 8 * s, y + 12 * s, x + 2 * s, y + 30 * s, body, 7 * s);
    seg(ctx, x - 16 * s, y + 11 * s, x - 28 * s, y + 27 * s, body, 7 * s);
    seg(ctx, x - 24 * s, y + 9 * s, x - 20 * s, y + 29 * s, body, 7 * s);
    rr(ctx, x - 13 * s, y - 16 * s, 27 * s, 15 * s, 5 * s, mane);
    circ(ctx, x + 42 * s, y - 27 * s, 2.6 * s, '#241c42');
  };
  horse(carX - 58, 386, 0.92, '#4361ee', '#ffd93d');
  horse(carX + 6, 372, 1.05, changed.has('horse-colour') ? '#f8a5c2' : '#ffffff', '#e63946');
  horse(carX + 66, 390, 0.85, '#2ec4b6', '#7b2d8b');

  // balloon bunch tied to a post, centre
  seg(ctx, 332, 452, 332, 372, '#241c42', 6);
  const festBalloon = (x, y, colour) => {
    ell(ctx, x, y, 20, 25, colour);
    ell(ctx, x - 7, y - 9, 6, 10, 'rgba(255,255,255,0.55)', -0.4);
    ctx.beginPath();
    ctx.moveTo(x, y + 28);
    ctx.quadraticCurveTo(x - 6, y + 58, 332, 376);
    ctx.strokeStyle = 'rgba(20,16,48,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
  };
  festBalloon(306, 300, '#e63946');
  if (!changed.has('balloon-gone')) festBalloon(340, 282, '#ffd93d');
  festBalloon(366, 308, '#2ec4b6');
  festBalloon(326, 332, '#f15bb5');

  // striped tent, bottom left
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(18, 512);
  ctx.lineTo(96, 404);
  ctx.lineTo(174, 512);
  ctx.closePath();
  ctx.clip();
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? '#fff8e7' : (changed.has('tent-stripes') ? '#2a9d8f' : '#e63946');
    ctx.fillRect(14 + i * 24, 400, 25, 116);
  }
  ctx.restore();
  poly(ctx, [[18, 512], [96, 404], [174, 512]], null, '#241c42');
  poly(ctx, [[76, 512], [96, 462], [116, 512]], '#3a2f5e');
  seg(ctx, 96, 404, 96, 378, '#241c42', 4);
  poly(ctx, [[96, 378], [124, 386], [96, 396]], '#ffd93d');
  txt(ctx, 'PRIZES', 96, 440, 16, '#241c42');

  // ticket booth, centre bottom
  rr(ctx, 252, 428, 104, 84, 6, '#f4e1c1', '#241c42');
  stripedRoof(ctx, 244, 404, 120, 26, '#0e7c86', '#fff8e7', 8);
  rr(ctx, 272, 448, 64, 40, 5, '#3a2f5e');
  circ(ctx, 304, 464, 11, '#f2c29b');
  arcStroke(ctx, 304, 458, 11, Math.PI, Math.PI * 2, '#e63946', 8);
  rr(ctx, 258, 490, 92, 20, 4, '#fff8e7', '#241c42');
  txt(ctx, 'RIDES', 288, 501, 15, '#241c42');
  txt(ctx, changed.has('ticket-price') ? '8' : '5', 330, 501, 19, '#e63946');
  for (let i = 0; i < 5; i++) circ(ctx, 256 + i * 24, 417, 4.5, i % 2 ? '#ffd93d' : '#ff8fa3');

  // popcorn cart, bottom right
  rr(ctx, 486, 452, 92, 58, 7, '#fff8e7', '#241c42');
  rr(ctx, 496, 462, 72, 32, 4, '#ffe9a8', '#241c42');
  for (let i = 0; i < 9; i++) circ(ctx, 506 + (i % 5) * 14, 470 + Math.floor(i / 5) * 13, 7.5, '#fff3d6', '#e8c98a');
  txt(ctx, 'POPCORN', 532, 504, 13, '#e63946');
  circ(ctx, 506, 520, 13, '#241c42');
  circ(ctx, 558, 520, 13, '#241c42');
  circ(ctx, 506, 520, 5, '#8d99ae');
  circ(ctx, 558, 520, 5, '#8d99ae');
  seg(ctx, 532, 452, 532, 402, '#241c42', 5);
  const umbrella = changed.has('umbrella-colour') ? '#4361ee' : '#f15bb5';
  ctx.beginPath();
  ctx.arc(532, 404, 58, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = umbrella;
  ctx.fill();
  ctx.strokeStyle = '#241c42';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + (i / 5) * Math.PI;
    seg(ctx, 532, 404, 532 + Math.cos(a) * 58, 404 + Math.sin(a) * 58, 'rgba(255,255,255,0.65)', 4);
  }
  circ(ctx, 532, 342, 6, '#ffd93d', '#241c42');

  // the crowd along the bottom, backs to us
  const crowdRnd = mulberry(29);
  const crowdCols = ['#3a2f5e', '#4a3d75', '#2e2a52', '#55477f'];
  for (let i = 0; i < 15; i++) {
    const cx = 14 + i * 41 + (crowdRnd() - 0.5) * 10;
    const cy = 538 + (i % 3) * 8;
    const col = crowdCols[i % crowdCols.length];
    ell(ctx, cx, cy + 26, 21, 20, col);
    circ(ctx, cx, cy, 14, col);
  }
  // one festival-goer in a tall hat, left of centre
  ell(ctx, 196, 560, 22, 22, '#3a2f5e');
  circ(ctx, 196, 534, 15, '#3a2f5e');
  if (!changed.has('hat-gone')) {
    rr(ctx, 183, 492, 26, 34, 4, '#ffd93d', '#241c42');
    ell(ctx, 196, 527, 24, 6, '#ffd93d');
    rr(ctx, 183, 516, 26, 9, 2, '#e63946');
  }
  // a child on shoulders, waving at the wheel
  ell(ctx, 420, 562, 22, 22, '#2e2a52');
  circ(ctx, 420, 536, 15, '#2e2a52');
  circ(ctx, 420, 504, 11, '#55477f');
  ell(ctx, 420, 522, 14, 12, '#55477f');
  seg(ctx, 430, 516, 448, 492, '#55477f', 7);

  paperGrain(ctx, 505, 'rgba(10,6,40,0.08)', 'rgba(255,255,255,0.05)');
}

const FESTIVAL_DIFFS = [
  { id: 'festival-moon', x: 558, y: 58, r: 38, label: 'The moon turned crescent' },
  { id: 'firework-colour', x: 468, y: 112, r: 52, label: 'The big firework burst pink' },
  { id: 'cabin-colour', x: 178, y: 117, r: 42, label: 'The top cabin changed colour' },
  { id: 'string-light', x: 175, y: 196, r: 44, label: 'One string light turned blue' },
  { id: 'wheel-hub', x: 178, y: 238, r: 40, label: 'The wheel hub changed colour' },
  { id: 'pennant-colour', x: 376, y: 232, r: 42, label: 'A pennant turned white' },
  { id: 'carousel-roof', x: 472, y: 272, r: 52, label: 'The carousel roof changed colour' },
  { id: 'balloon-gone', x: 340, y: 292, r: 44, label: 'A balloon floated away' },
  { id: 'horse-colour', x: 478, y: 378, r: 48, label: 'The white horse turned pink' },
  { id: 'tent-stripes', x: 96, y: 466, r: 54, label: 'The prize tent changed its stripes' },
  { id: 'ticket-price', x: 304, y: 470, r: 46, label: 'Rides cost more in the twin' },
  { id: 'umbrella-colour', x: 532, y: 396, r: 50, label: 'The popcorn umbrella changed colour' },
  { id: 'hat-gone', x: 196, y: 514, r: 42, label: 'Someone lost their tall hat' },
];

/* ---------------- the five scenes, in play order ---------------- */

export const SCENES = [
  {
    id: 'harbor-dawn', name: 'Harbor Dawn', icon: '⛵', time: 120, hints: 3,
    blurb: 'Five changes drifted in with the tide.',
    paint: paintHarborDawn, diffs: HARBOR_DIFFS,
  },
  {
    id: 'market-noon', name: 'Market Noon', icon: '🧺', time: 150, hints: 3,
    blurb: 'Seven swaps hide among the stalls.',
    paint: paintMarketNoon, diffs: MARKET_DIFFS,
  },
  {
    id: 'botanic-garden', name: 'Botanic Garden', icon: '🌻', time: 180, hints: 3,
    blurb: 'Nine changes are blooming out there.',
    paint: paintBotanicGarden, diffs: GARDEN_DIFFS,
  },
  {
    id: 'night-station', name: 'Night Station', icon: '🚂', time: 210, hints: 3,
    blurb: 'Eleven quiet changes before the last train.',
    paint: paintNightStation, diffs: STATION_DIFFS,
  },
  {
    id: 'festival-dusk', name: 'Festival Dusk', icon: '🎡', time: 240, hints: 4,
    blurb: 'Thirteen changes under the string lights.',
    paint: paintFestivalDusk, diffs: FESTIVAL_DIFFS,
  },
];
