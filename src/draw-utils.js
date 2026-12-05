// Shared drawing helpers and colour palette.

export const C = {
  line: '#2b2550',
  floorA: '#eaf6ff',
  floorB: '#d6ecff',
  dineA: '#e3f9ee',
  dineB: '#d0f2e0',
  wall: '#5ad1c8',
  wallDark: '#2aa59b',
  white: '#ffffff',
  steel: '#e6ebf3',
  gold: '#ffc93c',
  goldDark: '#e09b00',
  green: '#3ccf4e',
  pink: '#ff7aa2',
  shadow: 'rgba(43, 37, 80, 0.16)',
};

// ================================================================ Helpers

export const FONT = 'ui-rounded, "SF Pro Rounded", "Nunito", "Segoe UI", system-ui, sans-serif';

export function outlinedText(ctx, text, x, y, size, fill, stroke, width) {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = width;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

export function textWidth(ctx, text, size) {
  ctx.font = `900 ${size}px ${FONT}`;
  return ctx.measureText(text).width;
}

/** Outline-free coin: dark rim and light face. */
export function coinIcon(ctx, x, y, r) {
  ctx.fillStyle = '#f09a1a';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffc93c';
  ctx.beginPath(); ctx.arc(x, y - r * 0.08, r * 0.78, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff0b0';
  ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.3, r * 0.2, 0, Math.PI * 2); ctx.fill();
}

/** Gem (hexagonal, emerald tones). */
export function gemIcon(ctx, x, y, r) {
  const pt = (a, k = 1) => [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k];
  const hex = (k) => { ctx.beginPath(); for (let i = 0; i < 6; i++) ctx.lineTo(...pt((i * Math.PI) / 3 - Math.PI / 2, k)); ctx.closePath(); ctx.fill(); };
  ctx.fillStyle = '#0fa27c'; hex(1);
  ctx.fillStyle = '#2fd6a5'; hex(0.74);
  ctx.fillStyle = '#b8f7e3'; hex(0.32);
}

export function bar(ctx, x, y, w, h, p, color) {
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
  if (p > 0) {
    ctx.fillStyle = color;
    roundRect(ctx, x + 1.5, y + 1.5, Math.max(h - 3, (w - 3) * Math.min(1, p)), h - 3, (h - 3) / 2);
    ctx.fill();
  }
}

export function lighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const mix = (v) => Math.round(v + (255 - v) * 0.45);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function diamond(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fill();
}

export function flower(ctx, x, y, r) {
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.25, 0, Math.PI * 2);
  ctx.fill();
}

export function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

export function heart(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 2, y - r * 0.3, x - r * 0.8, y - r * 1.8, x, y - r * 0.6);
  ctx.bezierCurveTo(x + r * 0.8, y - r * 1.8, x + r * 2, y - r * 0.3, x, y + r);
  ctx.closePath();
}

/** Lightning bolt icon. */
export function bolt(ctx, x, y) {
  ctx.fillStyle = '#ffd43b';
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 2, y - 9);
  ctx.lineTo(x - 5, y + 1);
  ctx.lineTo(x, y + 1);
  ctx.lineTo(x - 2, y + 9);
  ctx.lineTo(x + 5, y - 1);
  ctx.lineTo(x, y - 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function padlock(ctx, x, y) {
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(x, y - 8, 9, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ced4da';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.fillStyle = C.gold;
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 3;
  roundRect(ctx, x - 14, y - 8, 28, 22, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = C.line;
  ctx.beginPath();
  ctx.arc(x, y + 1, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 1.5, y + 1, 3, 7);
}


