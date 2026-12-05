// Scene drawing: street, restaurants, stations and characters. Flat, outline-free style with soft shadows.
import { roundRect, ellipse, coinIcon, star, FONT } from './draw-utils.js';
import { drawFood } from './icons.js';
import { WW, STREET_Y } from './layout.js';

export const JOY_R = 52;
export const BG = { x: -190, y: -150, w: 740, h: 960 }; // world area covered by the background

export const ACCENT = { cart: '#ff6f61', garden: '#12a594', truck: '#3d7bf7', house: '#7c5cf0', grand: '#e5486d' };
const INK = '#3a3f5c';
const SHADE = 'rgba(48, 52, 92, 0.16)';

function shade(col, k) { // '#rrggbb' or 'rgb(...)'; k<0 darkens, k>0 lightens
  const ch = col[0] === '#' ? [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) : col.match(/\d+/g).map(Number);
  return `rgb(${ch.map((v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)).join(',')})`;
}
const rr = (ctx, x, y, w, h, r, fill) => { ctx.fillStyle = fill; roundRect(ctx, x, y, w, h, Math.min(r, w / 2, h / 2)); ctx.fill(); };
const dot = (ctx, x, y, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };

// ================================================================ Background (drawn once per restaurant)

// Ground colour per city
const GROUND = ['#9ddb8f', '#8fdcc0', '#f3d98b', '#b9d98a', '#8ed8e8', '#86cfa0', '#f4c79a', '#c9c4ee'];

export function buildBackground(scale, layout, city) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(BG.w * scale));
  c.height = Math.max(1, Math.round(BG.h * scale));
  const ctx = c.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, -BG.x * scale, -BG.y * scale);
  const x1 = BG.x + BG.w;
  const grass = GROUND[city % GROUND.length];
  ctx.fillStyle = grass;
  ctx.fillRect(BG.x, BG.y, BG.w, BG.h);
  // Patches of lighter grass
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  for (let i = 0; i < 46; i++) ellipse(ctx, BG.x + ((i * 137) % BG.w), 150 + ((i * 211) % 640), 16 + (i % 4) * 7, 8 + (i % 3) * 4);

  // Street and tram tracks
  ctx.fillStyle = '#a4abc4';
  ctx.fillRect(BG.x, BG.y, BG.w, 66 - BG.y);
  ctx.fillStyle = '#989fba';
  ctx.fillRect(BG.x, -12, BG.w, 58);
  for (let x = BG.x; x < x1; x += 20) { ctx.fillStyle = '#8d94b0'; ctx.fillRect(x, 0, 9, 34); }
  for (const y of [5, 27]) { ctx.fillStyle = '#e3e7f3'; ctx.fillRect(BG.x, y, BG.w, 3); }
  // Pavement
  ctx.fillStyle = '#cfd4e6';
  ctx.fillRect(BG.x, 60, BG.w, 8);
  ctx.fillStyle = '#eef0f8';
  ctx.fillRect(BG.x, 66, BG.w, 64);
  ctx.strokeStyle = '#dfe3f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = BG.x; x < x1; x += 40) { ctx.moveTo(x, 66); ctx.lineTo(x, 98); ctx.moveTo(x + 20, 98); ctx.lineTo(x + 20, 130); }
  ctx.moveTo(BG.x, 98); ctx.lineTo(x1, 98);
  ctx.stroke();
  ctx.fillStyle = 'rgba(48,52,92,0.10)';
  ctx.fillRect(BG.x, 130, BG.w, 5);

  SHOP[layout.id](ctx, layout, ACCENT[layout.id]);
  return c;
}

function floor(ctx, x, y, w, h, a, b, size = 26) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 8);
  ctx.clip();
  ctx.fillStyle = a;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = b;
  for (let j = 0; j * size < h; j++) for (let i = j % 2; i * size < w; i += 2) ctx.fillRect(x + i * size, y + j * size, size, size);
  ctx.restore();
}

function plaza(ctx, x, y, w, h) { // paved plaza and its shadow
  rr(ctx, x + 5, y + 7, w, h, 26, SHADE);
  rr(ctx, x, y, w, h, 26, '#f4f1fa');
  ctx.fillStyle = '#e8e4f3';
  ctx.save(); roundRect(ctx, x, y, w, h, 26); ctx.clip();
  for (let j = 0; j * 30 < h; j++) for (let i = -1; i * 44 < w; i++) rr(ctx, x + 12 + i * 44 + (j % 2) * 18, y + 12 + j * 30, 34, 20, 6, '#ebe7f5');
  ctx.restore();
}

function tree(ctx, x, y, r, col = '#3fae74') {
  ctx.fillStyle = SHADE; ellipse(ctx, x + r * 0.5, y + r * 0.35, r * 1.05, r * 0.6);
  rr(ctx, x - 4, y - 8, 8, 16, 3, '#c98b6b');
  dot(ctx, x, y - r * 0.75, r, shade(col, -0.12));
  dot(ctx, x - r * 0.12, y - r * 0.88, r * 0.86, col);
  dot(ctx, x - r * 0.35, y - r * 1.15, r * 0.38, shade(col, 0.22));
}

function tulips(ctx, x, y, n, cols = ['#ff5d73', '#ffc93c', '#ffffff']) {
  rr(ctx, x + 3, y + 4, n * 11 + 8, 16, 6, SHADE);
  rr(ctx, x, y, n * 11 + 8, 16, 6, '#ffffff');
  rr(ctx, x + 3, y - 3, n * 11 + 2, 9, 4, '#4fb87a');
  for (let i = 0; i < n; i++) { dot(ctx, x + 9 + i * 11, y - 5, 4.4, cols[i % cols.length]); dot(ctx, x + 8 + i * 11, y - 7, 1.6, 'rgba(255,255,255,.6)'); }
}

function parasol(ctx, x, y, r, col) {
  ctx.fillStyle = SHADE; ellipse(ctx, x + 12, y + 14, r, r * 0.85);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#ffffff' : col;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, (i * Math.PI) / 4, ((i + 1) * Math.PI) / 4); ctx.closePath(); ctx.fill();
  }
  dot(ctx, x, y, 4, shade(col, -0.2));
}

/** Building: thick white walls, shadow, floor. */
function building(ctx, x, y, w, h, wall, a, b) {
  rr(ctx, x + 8, y + 12, w, h, 14, 'rgba(48,52,92,0.2)');
  rr(ctx, x, y, w, h + 8, 14, shade(wall, -0.16));
  rr(ctx, x, y, w, h, 14, wall);
  floor(ctx, x + 9, y + 9, w - 18, h - 18, a, b);
  ctx.fillStyle = 'rgba(48,52,92,0.08)';
  ctx.fillRect(x + 9, y + 9, w - 18, 7);
}

const SHOP = {
  cart(ctx, l, acc) {
    plaza(ctx, 58, 122, 244, 420);
    floor(ctx, 84, 278, 192, 222, '#fff8ec', '#ffefd6');
    tree(ctx, 14, 250, 32); tree(ctx, 352, 330, 36, '#57b96a'); tree(ctx, -44, 430, 38, '#57b96a'); tree(ctx, 420, 180, 34);
    tulips(ctx, -6, 560, 5); tulips(ctx, 306, 560, 4);
    parasol(ctx, 18, 366, 30, acc);
    rr(ctx, 330, 440, 44, 14, 5, SHADE); rr(ctx, 326, 432, 44, 14, 5, '#ffffff'); rr(ctx, 326, 443, 44, 5, 2, acc);
    tree(ctx, 180, 650, 30); tree(ctx, 80, 690, 34, '#57b96a'); tree(ctx, 300, 700, 32);
  },
  garden(ctx, l, acc) {
    plaza(ctx, 16, 122, 328, 432);
    floor(ctx, 34, 270, 292, 244, '#eefaf6', '#d9f2ea');
    tree(ctx, -24, 220, 34); tree(ctx, 388, 250, 34, '#57b96a'); tree(ctx, 402, 480, 38);
    parasol(ctx, -26, 360, 30, acc); parasol(ctx, 392, 366, 28, '#ffb020');
    tulips(ctx, 20, 578, 6); tulips(ctx, 262, 578, 6);
    tree(ctx, 180, 660, 32); tree(ctx, 50, 700, 34, '#57b96a'); tree(ctx, 320, 700, 34);
  },
  truck(ctx, l, acc) {
    plaza(ctx, -20, 122, 400, 120);
    // Truck body, cab and wheels
    rr(ctx, 22, 254, 340, 248, 18, 'rgba(48,52,92,0.22)');
    for (const x of [64, 226]) { rr(ctx, x, 478, 54, 30, 12, INK); rr(ctx, x + 14, 486, 26, 16, 8, '#cfd4e6'); }
    rr(ctx, 318, 270, 56, 204, 20, shade(acc, -0.12)); rr(ctx, 318, 264, 56, 200, 20, acc);
    rr(ctx, 334, 286, 30, 150, 12, '#c9efff'); rr(ctx, 338, 292, 8, 136, 4, 'rgba(255,255,255,.7)');
    dot(ctx, 368, 276, 5, '#ffe066'); dot(ctx, 368, 452, 5, '#ffe066');
    rr(ctx, 14, 244, 312, 250, 16, shade(acc, -0.18)); rr(ctx, 14, 240, 312, 244, 16, '#ffffff');
    floor(ctx, 24, 252, 292, 222, '#f1f5ff', '#dfe8ff');
    rr(ctx, 14, 478, 312, 12, 4, acc);
    tree(ctx, -40, 330, 34); tree(ctx, 420, 560, 36, '#57b96a'); tree(ctx, -30, 560, 34);
    tulips(ctx, 60, 568, 6); tulips(ctx, 220, 568, 6);
    tree(ctx, 120, 690, 34, '#57b96a'); tree(ctx, 270, 680, 32);
  },
  house(ctx, l, acc) {
    plaza(ctx, -24, 122, 408, 120);
    building(ctx, 4, 232, 352, 356, '#ffffff', '#f6f3ff', '#e9e3ff');
    rr(ctx, 4, 590, 352, 8, 4, acc);
    tree(ctx, -50, 320, 34); tree(ctx, 412, 400, 36, '#57b96a'); tree(ctx, -48, 520, 36, '#57b96a');
    tulips(ctx, 30, 618, 7); tulips(ctx, 244, 618, 7);
    tree(ctx, 180, 720, 34);
  },
  grand(ctx, l, acc) {
    building(ctx, 4, 132, 352, 488, '#ffffff', '#fff6ee', '#ffe9dc');
    // Doorway and dining-room rug
    rr(ctx, 150, 126, 60, 20, 4, '#eef0f8'); rr(ctx, 156, 138, 48, 18, 5, acc);
    rr(ctx, 20, 178, 320, 62, 14, 'rgba(229,72,109,0.14)');
    rr(ctx, 4, 622, 352, 8, 4, acc);
    tree(ctx, -50, 260, 34); tree(ctx, 412, 330, 36, '#57b96a'); tree(ctx, -48, 520, 36, '#57b96a');
    tulips(ctx, 30, 650, 7); tulips(ctx, 244, 650, 7);
  },
};

// ================================================================ Hareketli dekor

/** Vintage red tram that passes along the street now and then. */
export function drawTram(ctx, t) {
  const x = ((t * 70) % 1500) - 420;
  if (x > 560) return;
  ctx.fillStyle = SHADE; ctx.fillRect(x + 8, 34, 170, 12);
  rr(ctx, x, -22, 170, 58, 12, '#c9263d'); rr(ctx, x, -26, 170, 52, 12, '#ea3b52');
  rr(ctx, x + 8, -36, 154, 22, 9, '#fff6e6');
  for (let i = 0; i < 5; i++) rr(ctx, x + 12 + i * 30, -8, 24, 18, 4, '#c9efff');
  ctx.fillStyle = '#ffe08a'; ctx.fillRect(x, 15, 170, 4);
}

/** Street cat napping on the pavement. */
export function drawCat(ctx, x, y, t) {
  const b = Math.sin(t * 1.6) * 0.8;
  ctx.fillStyle = SHADE; ellipse(ctx, x + 2, y + 5, 15, 5);
  ctx.fillStyle = '#ffa94d'; ellipse(ctx, x, y - b * 0.5, 13, 8 + b);
  ctx.strokeStyle = '#ffa94d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x + 4, y + 1, 11, 0.1, 1.9); ctx.stroke();
  for (const dx of [-13, -5]) { ctx.beginPath(); ctx.moveTo(x + dx - 3, y - 6); ctx.lineTo(x + dx, y - 13); ctx.lineTo(x + dx + 4, y - 6); ctx.closePath(); ctx.fill(); }
  dot(ctx, x - 9, y - 3, 7, '#ffb868');
  ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x - 12, y - 4, 1.6, 0, Math.PI); ctx.moveTo(x - 4.4, y - 4); ctx.arc(x - 6, y - 4, 1.6, 0, Math.PI); ctx.stroke();
}

// ================================================================ Counter and tables

export function drawCounter(ctx, l, t) {
  const acc = ACCENT[l.id];
  const { x0, x1, y } = l.counter;
  if (l.tables) {
    for (const x of l.tables) {
      ctx.fillStyle = SHADE; ellipse(ctx, x + 4, y + 18, 34, 10);
      rr(ctx, x - 33, y - 10, 66, 32, 10, shade(acc, -0.1));
      rr(ctx, x - 33, y - 14, 66, 28, 10, '#ffffff');
      rr(ctx, x - 5, y - 14, 10, 28, 1, shade(acc, 0.65));
      dot(ctx, x, y - 2, 4, '#4fb87a'); dot(ctx, x, y - 6, 3, '#ff5d73');
    }
    return;
  }
  ctx.fillStyle = SHADE; ctx.fillRect(x0 + 6, y + 24, x1 - x0, 8);
  rr(ctx, x0, y - 8, x1 - x0, 36, 8, acc);
  ctx.fillStyle = shade(acc, 0.25);
  for (let x = x0 + 14; x < x1 - 14; x += 22) rr(ctx, x, y + 15, 10, 8, 3, shade(acc, 0.22));
  rr(ctx, x0 - 3, y - 12, x1 - x0 + 6, 24, 8, '#ffffff');
  rr(ctx, x0, y + 5, x1 - x0, 5, 2, '#e6e9f4');
}

/** String of bunting above the counter, drawn in front of customers. */
export function drawBunting(ctx, l, t) {
  if (l.tables) return;
  const acc = ACCENT[l.id];
  const { x0, x1, y } = l.counter;
  const top = y - 104;
  for (const x of [x0 + 2, x1 - 2]) { ctx.fillStyle = SHADE; ellipse(ctx, x + 4, y - 6, 8, 3); rr(ctx, x - 3, top - 4, 6, 102, 3, '#ffffff'); dot(ctx, x, top - 6, 5, acc); }
  const cols = [acc, '#ffc93c', '#ffffff'];
  const n = Math.floor((x1 - x0) / 18);
  const at = (k) => { const p = k / n; return [x0 + 2 + (x1 - x0 - 4) * p, top + Math.sin(p * Math.PI) * 14 + Math.sin(t * 2 + k) * 0.6]; };
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath();
  for (let k = 0; k <= n; k++) ctx.lineTo(...at(k));
  ctx.stroke();
  for (let k = 0; k < n; k++) {
    const [ax, ay] = at(k); const [bx, by] = at(k + 1);
    ctx.fillStyle = cols[k % 3];
    ctx.beginPath(); ctx.moveTo(ax + 2, ay); ctx.lineTo(bx - 2, by); ctx.lineTo((ax + bx) / 2, (ay + by) / 2 + 13); ctx.closePath(); ctx.fill();
  }
}

// ================================================================ Stations

const flame = (ctx, x, y, t, s = 1) => {
  const h = (6 + Math.sin(t * 14 + x) * 1.6) * s;
  ctx.fillStyle = '#ff8a1f'; ctx.beginPath(); ctx.moveTo(x - 4 * s, y); ctx.quadraticCurveTo(x - 3 * s, y - h, x, y - h - 2); ctx.quadraticCurveTo(x + 3 * s, y - h, x + 4 * s, y); ctx.closePath(); ctx.fill();
  dot(ctx, x, y - 1.5, 2 * s, '#ffe066');
};
const dome = (col, trim) => (ctx, x, y, on, t) => { // stone or tiled oven
  ctx.fillStyle = shade(col, -0.14); ctx.beginPath(); ctx.moveTo(x - 11, y); ctx.lineTo(x - 11, y - 10); ctx.arc(x, y - 11, 11, Math.PI, 0); ctx.lineTo(x + 11, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x - 1, y - 12, 9.4, Math.PI, 0); ctx.closePath(); ctx.fill();
  rr(ctx, x - 11, y - 12, 22, 3, 1, trim);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y - 3, 5.5, Math.PI, 0); ctx.lineTo(x + 5.5, y); ctx.lineTo(x - 5.5, y); ctx.closePath(); ctx.fill();
  if (on) flame(ctx, x, y, t, 0.8);
};

/** Glass display case with the dish inside. */
const showcase = (col) => (ctx, x, y, on, t, food) => {
  rr(ctx, x - 11, y - 22, 22, 22, 4, col); rr(ctx, x - 9, y - 18, 18, 14, 3, '#dff5ff');
  drawFood(ctx, food, x, y - 11 + (on ? Math.sin(t * 9) * 0.8 : 0), 13);
  rr(ctx, x - 7, y - 17, 3, 12, 1.5, 'rgba(255,255,255,0.6)');
};

/** Hot plate with two portions sizzling on it. */
const griddle = (col) => (ctx, x, y, on, t, food) => {
  rr(ctx, x - 12, y - 9, 24, 9, 3, col); rr(ctx, x - 11, y - 11, 22, 4, 2, on ? '#ff8a5a' : '#5b6180');
  drawFood(ctx, food, x - 5, y - 13, 10); drawFood(ctx, food, x + 5, y - 13, 10);
  if (on) steam(ctx, x, y - 18, t);
};

/** Pan on a burner. */
const pan = (col) => (ctx, x, y, on, t, food) => {
  rr(ctx, x - 11, y - 8, 22, 8, 3, '#e9ecf6'); if (on) flame(ctx, x, y - 7, t, 0.7);
  rr(ctx, x + 8, y - 13.5, 8, 2.6, 1.3, INK);
  ctx.fillStyle = col; ellipse(ctx, x, y - 12, 11, 4.6);
  drawFood(ctx, food, x, y - 14, 12);
  if (on) steam(ctx, x, y - 18, t);
};

/** Stock pot. */
const pot = (col) => (ctx, x, y, on, t) => {
  rr(ctx, x - 11, y - 6, 22, 6, 2, '#e9ecf6'); if (on) flame(ctx, x, y - 5, t, 0.6);
  rr(ctx, x - 13, y - 18, 4, 3, 1.5, shade(col, -0.2)); rr(ctx, x + 9, y - 18, 4, 3, 1.5, shade(col, -0.2));
  rr(ctx, x - 10, y - 22, 20, 17, 4, col); rr(ctx, x - 10, y - 22, 20, 4, 2, shade(col, 0.3));
  rr(ctx, x - 7, y - 19, 3, 11, 1.5, 'rgba(255,255,255,0.35)');
  if (on) steam(ctx, x, y - 24, t);
};

/** Deep fryer with a basket. */
const fryer = (ctx, x, y, on, t, food) => {
  rr(ctx, x - 11, y - 14, 22, 14, 3, '#cfd4e6'); rr(ctx, x - 9, y - 15, 18, 5, 2, '#ffd65a');
  if (on) for (let i = 0; i < 3; i++) dot(ctx, x - 5 + i * 5, y - 14 - ((t * 4 + i * 0.4) % 1) * 3, 1.3, '#fff3a6');
  const lift = on ? 0 : 7;
  rr(ctx, x + 2, y - 26 - lift, 2, 12, 1, INK);
  rr(ctx, x - 7, y - 17 - lift, 14, 6, 2, '#8a90ab');
  if (!on) drawFood(ctx, food, x, y - 26, 10);
};

/** Coffee or tea machine. */
const brewer = (col) => (ctx, x, y, on, t) => {
  rr(ctx, x - 11, y - 24, 22, 24, 4, col); rr(ctx, x - 11, y - 24, 22, 6, 3, shade(col, -0.2));
  rr(ctx, x - 7, y - 14, 14, 3, 1, INK);
  rr(ctx, x - 4, y - 7, 8, 6, 2, '#ffffff');
  if (on) { rr(ctx, x - 0.8, y - 11, 1.6, 4, 0.8, '#a0582e'); steam(ctx, x, y - 9, t); }
  dot(ctx, x + 6, y - 21, 1.6, on ? '#35c46a' : '#ffffff');
};

/** Drink dispenser. */
const dispenser = (col, liquid) => (ctx, x, y, on, t) => {
  rr(ctx, x - 10, y - 10, 20, 10, 3, col); rr(ctx, x - 8, y - 25, 16, 16, 5, '#dff0ff');
  const h = on ? Math.sin(t * 8) * 1.5 : 0; rr(ctx, x - 8, y - 19 + h, 16, 10 - h, 3, liquid); dot(ctx, x, y - 5, 2, '#ffe066'); rr(ctx, x - 5, y - 27, 10, 3, 1, col);
};

/** Tandoor clay oven. */
const tandoor = (ctx, x, y, on, t) => {
  ctx.fillStyle = '#e07a4a'; ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.quadraticCurveTo(x - 13, y - 14, x - 6, y - 22); ctx.lineTo(x + 6, y - 22); ctx.quadraticCurveTo(x + 13, y - 14, x + 9, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = on ? '#ff8a1f' : INK; ellipse(ctx, x, y - 22, 6, 2.4);
  rr(ctx, x - 9, y - 12, 18, 2.4, 1.2, '#c95f33');
  if (on) steam(ctx, x, y - 24, t);
};

const MACHINE = {
  // Istanbul
  simit: showcase('#ff6f61'),
  tea(ctx, x, y, on, t) { // samovar
    rr(ctx, x - 5, y - 4, 10, 4, 1, '#b9791a'); ctx.fillStyle = '#e3a32c'; ellipse(ctx, x, y - 11, 9, 8); ctx.fillStyle = '#f7c75a'; ellipse(ctx, x - 3, y - 13, 3, 4);
    rr(ctx, x - 5, y - 25, 10, 8, 4, '#fff'); dot(ctx, x, y - 26, 2, '#12a594'); rr(ctx, x + 7, y - 10, 5, 3, 1, '#b9791a');
    if (on) steam(ctx, x, y - 28, t);
  },
  doner(ctx, x, y, on, t) { // vertical spit
    rr(ctx, x - 11, y - 28, 5, 28, 2, '#cfd4e6'); if (on) { ctx.fillStyle = `rgba(255,96,48,${0.55 + Math.sin(t * 10) * 0.25})`; ctx.fillRect(x - 9, y - 24, 2.5, 20); }
    rr(ctx, x + 1, y - 31, 2, 31, 1, '#aab0c6');
    ctx.fillStyle = '#d9753b'; ctx.beginPath(); ctx.moveTo(x - 5, y - 26); ctx.lineTo(x + 10, y - 26); ctx.lineTo(x + 6, y - 4); ctx.lineTo(x - 1, y - 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f7a566'; ctx.lineWidth = 1.8; ctx.beginPath(); const o = on ? (t * 12) % 5 : 0;
    for (let yy = -25 + o; yy < -6; yy += 5) { ctx.moveTo(x - 3, y + yy); ctx.lineTo(x + 7, y + yy + 2); } ctx.stroke();
    rr(ctx, x - 8, y - 2, 20, 3, 1, '#aab0c6');
  },
  pide: dome('#5fb7e8', '#ffffff'),
  kunefe: pan('#c9702e'),
  baklava(ctx, x, y, on, t) { // stacked trays
    for (let i = 0; i < 3; i++) { rr(ctx, x - 11 + i, y - 6 - i * 7, 22 - i * 2, 6, 2, '#cfd4e6'); rr(ctx, x - 9 + i, y - 8 - i * 7, 18 - i * 2, 4, 1, '#ffc24a'); }
    if (on) { ctx.fillStyle = '#fff'; star(ctx, x + 9, y - 24 + Math.sin(t * 8) * 2, 4); ctx.fill(); }
  },
  // New York
  hotdog: griddle('#5b6180'), fries: fryer, burger: griddle('#3a3f5c'),
  soda: dispenser('#e8433a', '#ff8a7a'), donut: fryer, pancakes: pan('#5b6180'),
  // Rome
  espresso: brewer('#e8433a'), pizza: dome('#f2a08a', '#ffd9cc'), pasta: pot('#cfd4e6'),
  gelato: showcase('#ff9cc0'), lasagna: dome('#ffb020', '#fff3d6'), tiramisu: showcase('#c98a52'),
  // Tokyo
  onigiri: showcase('#2f4f3a'), matcha: brewer('#4fb87a'), ramen: pot('#e8433a'),
  sushi: showcase('#3d7bf7'), tempura: fryer, mochi: showcase('#ff9cc0'),
  // Mexico City
  taco: griddle('#2fb36d'), horchata: dispenser('#c98a52', '#fff7ea'), nachos: fryer,
  burrito: griddle('#e8433a'), churros: fryer, quesadilla: pan('#2fb36d'),
  // Paris
  croissant: showcase('#3d7bf7'), cafe: brewer('#3d7bf7'), crepe: pan('#5b6180'),
  baguette: dome('#9fb3d8', '#ffffff'), macaron: showcase('#ff9cc0'), souffle: dome('#ffffff', '#ffd27a'),
  // Mumbai
  chai: brewer('#e07a4a'), samosa: fryer, curry: pot('#ffb020'),
  naan: tandoor, biryani: pot('#3d7bf7'), lassi: dispenser('#ffb020', '#ffc65a'),
};

function steam(ctx, x, y, t) {
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.8 + i / 3) % 1;
    dot(ctx, x + Math.sin(p * 6 + i) * 3, y - p * 16, 2 + p * 3, `rgba(255,255,255,${0.7 * (1 - p)})`);
  }
}

/** Station counter box (bottom: horizontal, left/right: vertical). */
export function stationBox(st) {
  return st.side === 'down' ? { x: st.x - 46, y: st.y - 20, w: 92, h: 38 } : { x: st.x - 22, y: st.y - 38, w: 44, h: 76 };
}

export function drawStation(ctx, game, k, t) {
  const st = game.layout.stations[k];
  const level = game.state.stations[k];
  const b = stationBox(st);
  const acc = ACCENT[game.layout.id];
  if (level <= 0) {
    ctx.setLineDash([7, 6]); ctx.lineWidth = 3; ctx.strokeStyle = shade(acc, 0.35);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    roundRect(ctx, b.x, b.y, b.w, b.h + 8, 10); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    return;
  }
  rr(ctx, b.x + 6, b.y + 10, b.w, b.h + 8, 9, SHADE);
  rr(ctx, b.x, b.y + 4, b.w, b.h + 10, 9, shade(acc, 0.1));
  rr(ctx, b.x, b.y, b.w, b.h - 4, 9, '#ffffff');
  rr(ctx, b.x + 3, b.y + b.h - 9, b.w - 6, 4, 2, '#e6e9f4');
  const cap = game.capacity(k);
  const food = game.defs[k].food;
  for (let i = 0; i < cap; i++) {
    const who = game.workers.find((w) => w.working && w.job && w.job.kind === 'cook' && w.job.k === k && w.job.slot === i);
    const off = i - (cap - 1) / 2;
    const z = st.side === 'down' ? 1.3 : 1.15;
    ctx.save();
    if (st.side === 'down') ctx.translate(st.x + off * 29, st.y + 6); else ctx.translate(st.x, st.y + 12 + off * 25);
    ctx.scale(z, z);
    MACHINE[food](ctx, 0, 0, !!who, t, food);
    ctx.restore();
  }
}

function text(ctx, s, x, y, size, fill, align = 'center') {
  ctx.font = `800 ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = fill; ctx.fillText(s, x, y); ctx.textBaseline = 'alphabetic';
}

/** The one button on a station: an upgrade arrow, or a price when locked. Returns its tap area. */
export function drawStationButton(ctx, game, k, t, fmt, cost, affordable, maxed, isNext) {
  const st = game.layout.stations[k];
  const b = stationBox(st);
  const level = game.state.stations[k];
  if (level <= 0) {
    if (!isNext) return null;
    const label = fmt(cost);
    ctx.font = `800 14px ${FONT}`;
    const w = ctx.measureText(label).width + 34;
    const y = st.y + 4 - (affordable ? Math.abs(Math.sin(t * 5)) * 4 : 0);
    drawFoodFaded(ctx, game.defs[k].food, st.x, st.y - 30 + (st.side === 'down' ? 6 : 4), affordable);
    rr(ctx, st.x - w / 2, y - 11, w, 26, 13, 'rgba(48,52,92,0.18)');
    rr(ctx, st.x - w / 2, y - 14, w, 26, 13, affordable ? '#35c46a' : '#ffffff');
    coinIcon(ctx, st.x - w / 2 + 15, y - 1, 7.5);
    text(ctx, label, st.x + 9, y, 14, affordable ? '#ffffff' : '#9297b3');
    return { type: 'unlock', k, x: st.x, y, rx: w / 2 + 8, ry: 24 };
  }
  // Level tag on the front of the counter
  rr(ctx, st.x - 19, b.y + b.h - 2, 38, 14, 7, '#ffffff');
  text(ctx, `Lv ${level}`, st.x, b.y + b.h + 5.5, 10, INK);
  if (maxed) return { type: 'card', k, x: st.x, y: b.y + b.h + 5, rx: 26, ry: 14 };
  const bx = st.side === 'down' ? b.x + b.w - 2 : st.side === 'left' ? b.x + b.w - 2 : b.x + 2;
  const by = b.y - 2;
  const r = affordable ? 13 + Math.sin(t * 5) * 1.2 : 10;
  dot(ctx, bx + 1, by + 3, r, 'rgba(48,52,92,0.2)');
  dot(ctx, bx, by, r, '#ffffff');
  dot(ctx, bx, by, r - 2.2, affordable ? '#35c46a' : '#c3c8dc');
  ctx.fillStyle = '#ffffff';
  const s = r / 13;
  ctx.beginPath(); ctx.moveTo(bx, by - 7 * s); ctx.lineTo(bx + 6 * s, by); ctx.lineTo(bx + 2.2 * s, by); ctx.lineTo(bx + 2.2 * s, by + 6 * s); ctx.lineTo(bx - 2.2 * s, by + 6 * s); ctx.lineTo(bx - 2.2 * s, by); ctx.lineTo(bx - 6 * s, by); ctx.closePath(); ctx.fill();
  return { type: 'card', k, x: bx, y: by, rx: 24, ry: 24 };
}

function drawFoodFaded(ctx, food, x, y, on) {
  ctx.globalAlpha = on ? 1 : 0.5;
  drawFood(ctx, food, x, y, 22);
  ctx.globalAlpha = 1;
}

// ================================================================ Karakterler

const SKINS = ['#ffd9b8', '#f3bd92', '#d99a6c', '#a86b45', '#ffe3cc'];
const HAIRS = ['#4a3b52', '#2f3350', '#e0a13a', '#c4553b', '#8a8fa8', '#6d4a8a'];
const SHIRTS = ['#5fb7e8', '#ff9f5a', '#8ad07a', '#c79bf2', '#ffd166', '#ff8fa8', '#6fd6c8', '#f2f4fb'];

/** o: { x, y, dir, walking, skin, hair, shirt, style, hat, apron, carry, seated, happy, moustache } */
function person(ctx, o, t, phase) {
  const step = o.walking ? Math.sin(t * 12 + phase) : 0;
  const bob = o.walking ? Math.abs(step) * 2.4 : Math.sin(t * 2.4 + phase) * 0.6;
  const f = o.dir === 'left' ? -1 : o.dir === 'right' ? 1 : 0;
  const up = o.dir === 'up';
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.scale(1.2, 1.2);
  if (!o.seated) {
    ctx.fillStyle = SHADE; ellipse(ctx, 4, 1, 14, 5.5);
    rr(ctx, -7, -7 - Math.max(0, step) * 3, 6, 8, 3, INK);
    rr(ctx, 1, -7 - Math.max(0, -step) * 3, 6, 8, 3, INK);
  }
  ctx.translate(0, -bob - (o.happy > 0 ? Math.abs(Math.sin(o.happy * 9)) * 4 : 0));
  if (o.carry && up) plate(ctx, o.carry, 0, -27);
  // Arms and body
  const arm = shade(o.shirt, -0.14);
  if (o.carry && !up) { rr(ctx, -12, -24, 24, 7, 3.5, arm); } else { rr(ctx, -12.5, -24 + step * 1.5, 6, 14, 3, arm); rr(ctx, 6.5, -24 - step * 1.5, 6, 14, 3, arm); }
  rr(ctx, -9.5, -27, 19, 23, 8, o.shirt);
  if (o.apron && !up) { rr(ctx, -6.5 + f * 2, -19, 13, 14, 4, o.apron); }
  if (o.apron && up) { ctx.fillStyle = o.apron; ctx.fillRect(-9.5, -15, 19, 2.5); }
  // Head
  dot(ctx, 0, -35, 11.5, o.skin);
  if (o.style === 1 && !o.hat) { dot(ctx, -9, -30, 4.5, o.hair); dot(ctx, 9, -30, 4.5, o.hair); }
  ctx.fillStyle = o.hair;
  if (up) { ctx.beginPath(); ctx.arc(0, -35.5, 12, 0, Math.PI * 2); ctx.fill(); dot(ctx, 0, -25.5, 4, o.skin); ctx.fillStyle = o.hair; ctx.beginPath(); ctx.arc(0, -35.5, 12, 0.15, Math.PI - 0.15); ctx.fill(); }
  else { ctx.beginPath(); ctx.arc(0, -36, 12.2, Math.PI * (f > 0 ? 0.92 : 1.02), Math.PI * (f < 0 ? 2.08 : 1.98)); ctx.quadraticCurveTo(f * 4, -41, -11.5, -36); ctx.closePath(); ctx.fill(); }
  if (f) { ctx.beginPath(); ctx.arc(-f * 7, -35, 6.5, 0, Math.PI * 2); ctx.fill(); }
  if (o.style === 2 && !o.hat) dot(ctx, 0, -48, 5, o.hair);
  if (!up) {
    const blink = Math.sin(t * 1.3 + phase * 7) > 0.985;
    for (const e of [-1, 1]) { const ex = e * 4 + f * 4; if (blink) { ctx.fillStyle = INK; ctx.fillRect(ex - 1.6, -33.5, 3.2, 1.2); } else dot(ctx, ex, -33.5, 1.7, INK); }
    dot(ctx, -7 + f * 3, -30, 1.9, 'rgba(255,110,120,0.4)'); dot(ctx, 7 + f * 3, -30, 1.9, 'rgba(255,110,120,0.4)');
    if (o.moustache) { ctx.fillStyle = '#3a3350'; ctx.beginPath(); ctx.ellipse(f * 4 - 3, -28.6, 3.8, 1.8, 0.25, 0, Math.PI * 2); ctx.ellipse(f * 4 + 3, -28.6, 3.8, 1.8, -0.25, 0, Math.PI * 2); ctx.fill(); }
    else if (o.happy > 0) { ctx.fillStyle = '#c9364a'; ctx.beginPath(); ctx.arc(f * 4, -30, 2.6, 0, Math.PI); ctx.fill(); }
  }
  if (o.hat === 'cap') { // the boss's flat cap
    ctx.fillStyle = '#ffb020'; ctx.beginPath(); ctx.arc(0, -39, 12.4, Math.PI, 0); ctx.closePath(); ctx.fill();
    rr(ctx, -13, -42, 26, 6, 3, '#f09a1a'); if (!up) { ctx.fillStyle = '#f09a1a'; ellipse(ctx, f * 8, -37.5, 10, 3); }
    dot(ctx, 0, -51, 2, '#f09a1a');
  } else if (o.hat) { // crew bandana
    ctx.fillStyle = o.hat; ctx.beginPath(); ctx.arc(0, -38.5, 12.4, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; for (const dx of [-6, 0, 6]) { ctx.beginPath(); ctx.arc(dx, -43 - (dx ? 0 : 2), 1.4, 0, Math.PI * 2); ctx.fill(); }
    dot(ctx, up ? 0 : 11, up ? -37 : -38, 3, o.hat);
  }
  if (o.carry && !up) plate(ctx, o.carry, f * 8, -13);
  ctx.restore();
}

function plate(ctx, food, x, y) {
  ctx.fillStyle = '#ffffff'; ellipse(ctx, x, y + 3, 11, 4);
  drawFood(ctx, food, x, y - 3, 17);
}

export function drawWorker(ctx, w, t, accent) {
  const names = [['#ffd9b8', '#3a3350'], ['#f3bd92', '#6d3b2f'], ['#ffe3cc', '#e0a13a'], ['#d99a6c', '#2f3350'], ['#ffd9b8', '#c4553b'], ['#a86b45', '#2f2a3c'], ['#f3bd92', '#8a8fa8']];
  const [skin, hair] = names[w.id % names.length];
  if (w.owner) { // the player's character: ring at their feet
    ctx.strokeStyle = 'rgba(255,176,32,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(w.x, w.y, 20, 9, 0, 0, Math.PI * 2); ctx.stroke();
  }
  person(ctx, {
    ...w, skin, hair, shirt: w.owner ? '#ffffff' : shade(accent, 0.15), apron: w.owner ? accent : '#ffffff',
    hat: w.owner ? 'cap' : accent, moustache: w.owner, happy: w.pop,
  }, t, w.id * 1.7);
}

export function drawCustomer(ctx, c, t) {
  const L = c.look;
  if (c.vip) { // golden glow under a VIP
    ctx.fillStyle = `rgba(255,201,60,${0.35 + Math.sin(t * 4) * 0.12})`;
    ellipse(ctx, c.x, c.y, 22, 9);
  }
  person(ctx, {
    ...c, skin: SKINS[L % 5], hair: HAIRS[(L >> 3) % 6], shirt: c.vip ? '#ffc93c' : SHIRTS[(L >> 6) % 8], style: (L >> 9) % 4,
    carry: c.phase === 'out' ? c.food : null,
  }, t, (L % 100) / 10);
  if (c.vip) { // crown
    const y = c.y - 62 + (c.walking ? -Math.abs(Math.sin(t * 12)) * 3 : 0);
    ctx.fillStyle = '#ffb020';
    ctx.beginPath(); ctx.moveTo(c.x - 8, y + 6); ctx.lineTo(c.x - 9, y - 3); ctx.lineTo(c.x - 4, y + 1); ctx.lineTo(c.x, y - 6);
    ctx.lineTo(c.x + 4, y + 1); ctx.lineTo(c.x + 9, y - 3); ctx.lineTo(c.x + 8, y + 6); ctx.closePath(); ctx.fill();
    dot(ctx, c.x, y + 2.5, 1.6, '#ff5d73');
  }
}

/** Progress pie above a worker's head. */
export function drawTimer(ctx, w, accent) {
  if (!w.working || !w.job) return;
  const p = E01(1 - w.job.left / w.job.total);
  const y = w.y - 76;
  dot(ctx, w.x, y + 2, 10, 'rgba(48,52,92,0.18)');
  dot(ctx, w.x, y, 10, '#ffffff');
  ctx.fillStyle = w.job.kind === 'take' ? '#ffb020' : '#35c46a';
  ctx.beginPath(); ctx.moveTo(w.x, y); ctx.arc(w.x, y, 7.6, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.closePath(); ctx.fill();
}
const E01 = (v) => Math.max(0, Math.min(1, v));

/** Customer's order bubble. */
export function drawBubble(ctx, c, food, t) {
  if (c.phase !== 'order' && c.phase !== 'wait') return;
  const left = c.qty - c.served;
  const x = c.x + 5;
  const y = c.y - 78 + Math.sin(t * 3 + c.id) * 1;
  const r = c.phase === 'order' ? 15 : 10;
  dot(ctx, x + 1, y + 2, r, 'rgba(48,52,92,0.16)');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(x - 7, y + r - 5); ctx.lineTo(x - 6, y + r + 5); ctx.lineTo(x + 2, y + r - 2); ctx.closePath(); ctx.fill();
  dot(ctx, x, y, r, '#ffffff');
  if (c.phase === 'wait') { for (let i = -1; i <= 1; i++) dot(ctx, x + i * 5, y + Math.sin(t * 6 + i) * 1.2, 1.7, '#9297b3'); return; }
  drawFood(ctx, food, x, y, 19);
  if (c.qty > 1) { dot(ctx, x + 11, y + 10, 7, '#ff5d73'); text(ctx, String(left), x + 11, y + 10.5, 10, '#fff'); }
}

export function drawTip(ctx, tip, t) {
  const hop = Math.abs(Math.sin(t * 4 + tip.x)) * 3;
  const g = 0.35 + Math.sin(t * 5) * 0.12;
  dot(ctx, tip.x, tip.y - hop - 3, 15, `rgba(255,224,102,${g})`);
  coinIcon(ctx, tip.x - 5, tip.y - hop, 7);
  coinIcon(ctx, tip.x + 5, tip.y - hop, 7);
  coinIcon(ctx, tip.x, tip.y - hop - 7, 7);
}

export function drawJoystick(ctx, j) {
  dot(ctx, j.x, j.y, JOY_R, 'rgba(58,63,92,0.16)');
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(j.x, j.y, JOY_R, 0, Math.PI * 2); ctx.stroke();
  dot(ctx, j.kx, j.ky + 3, 23, 'rgba(58,63,92,0.2)');
  dot(ctx, j.kx, j.ky, 23, '#ffffff');
}

// ================================================================ Restaurant thumbnail (renovation screen)

export function drawShopThumb(ctx, id, x, y, s) {
  const acc = ACCENT[id];
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 100, s / 100);
  dot(ctx, 0, 0, 46, shade(acc, 0.78));
  ctx.fillStyle = SHADE; ellipse(ctx, 2, 33, 38, 6);
  const w = { cart: 38, garden: 54, truck: 62, house: 62, grand: 70 }[id];
  const h = { cart: 30, garden: 32, truck: 38, house: 46, grand: 56 }[id];
  rr(ctx, -w / 2, 32 - h, w, h - (id === 'truck' ? 5 : 0), 4, '#ffffff');
  if (id === 'truck') { rr(ctx, w / 2 - 12, 2, 20, 25, 5, acc); rr(ctx, w / 2 - 4, 6, 9, 10, 2, '#c9efff'); dot(ctx, -16, 29, 6, INK); dot(ctx, 22, 29, 6, INK); }
  if (id === 'cart') { dot(ctx, -13, 32, 5, INK); dot(ctx, 13, 32, 5, INK); }
  const n = Math.round(w / 9);
  for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : acc; const aw = (w + 8) / n; rr(ctx, -w / 2 - 4 + i * aw, 28 - h, aw, 14, 3, i % 2 ? '#ffffff' : acc); }
  if (id === 'house' || id === 'grand') { rr(ctx, -6, 16, 12, 16, 3, acc); rr(ctx, -w / 2 + 6, 10, 12, 10, 2, '#c9efff'); rr(ctx, w / 2 - 18, 10, 12, 10, 2, '#c9efff'); }
  else rr(ctx, -w / 2 + 4, 18, w - (id === 'truck' ? 26 : 8), 5, 2, acc);
  ctx.restore();
}
