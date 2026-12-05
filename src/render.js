// Camera and frame drawing. The camera is fixed: the whole restaurant is always on screen.
import * as E from './economy.js';
import { coinIcon, star, FONT } from './draw-utils.js';
import { WW } from './layout.js';
import * as S from './scene.js';

export { drawFood, drawItem, drawChest } from './icons.js';
export { drawShopThumb, JOY_R } from './scene.js';

const FIT_H = 690;      // world height that must always fit vertically
const CENTER_Y = 318;
const CONFETTI = ['#ffc93c', '#ff5d73', '#35c46a', '#3d7bf7'];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const cam = { x: 0, y: 0 };
  let cssW = 1; let cssH = 1; let ppu = 1; let dpr = 1;
  let bg = null; let bgKey = '';
  let buttons = [];
  let joystick = null;

  function resize(w, h) {
    cssW = Math.max(1, Math.floor(w));
    cssH = Math.max(1, Math.floor(h));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    ppu = Math.min(cssW / WW, cssH / FIT_H);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    cam.x = WW / 2 - cssW / ppu / 2;
    cam.y = CENTER_Y - cssH / ppu / 2;
    bgKey = '';
  }

  const toWorld = (clientX, clientY) => {
    const r = canvas.getBoundingClientRect();
    return { x: cam.x + (clientX - r.left) / ppu, y: cam.y + (clientY - r.top) / ppu };
  };
  const toCanvas = (clientX, clientY) => {
    const r = canvas.getBoundingClientRect();
    return { x: clientX - r.left, y: clientY - r.top };
  };
  const toScreen = (x, y) => ({ x: (x - cam.x) * ppu, y: (y - cam.y) * ppu });

  /** The button or tip under a tap: { type: 'card'|'unlock'|'tip', ... } or null. */
  function hit(x, y) {
    let best = null;
    for (const b of buttons) {
      const d = Math.max(Math.abs(x - b.x) / b.rx, Math.abs(y - b.y) / b.ry);
      if (d <= 1 && (!best || d < best.d)) best = { ...b, d };
    }
    return best;
  }

  function drawLoading() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#12a594';
    ctx.fillRect(0, 0, cssW, cssH);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = `900 42px ${FONT}`;
    ctx.fillText('Cooktown', cssW / 2, cssH / 2);
  }

  function draw(game) {
    const t = game.time;
    const s = game.state;
    const l = game.layout;
    const accent = S.ACCENT[l.id];
    const key = `${l.id}:${E.stageDef(s.stage).city}:${cssW}x${cssH}@${dpr}`;
    if (key !== bgKey) { bg = S.buildBackground(ppu * dpr, l, E.stageDef(s.stage).city); bgKey = key; }

    const k0 = ppu * dpr;
    ctx.setTransform(k0, 0, 0, k0, -cam.x * k0, -cam.y * k0);
    ctx.drawImage(bg, S.BG.x, S.BG.y, S.BG.w, S.BG.h);
    S.drawTram(ctx, t);
    S.drawCat(ctx, 334, 86, t);

    // Depth order: whoever's feet are lower is drawn in front.
    const list = [{ y: l.counter.y, f: () => S.drawCounter(ctx, l, t) }];
    l.stations.forEach((st, k) => list.push({ y: st.side === 'down' ? st.y : st.y - 30, f: () => S.drawStation(ctx, game, k, t) }));
    for (const w of game.workers) list.push({ y: w.y, f: () => S.drawWorker(ctx, w, t, accent) });
    for (const c of game.customers) list.push({ y: c.y, f: () => S.drawCustomer(ctx, { ...c, food: game.defs[c.k].food }, t) });
    list.sort((a, b) => a.y - b.y);
    for (const d of list) d.f();
    S.drawBunting(ctx, l, t);

    // Top layer: bubbles, timers, buttons
    for (const c of game.customers) S.drawBubble(ctx, c, game.defs[c.k].food, t);
    for (const w of game.workers) S.drawTimer(ctx, w, accent);
    buttons = [];
    const next = E.nextLocked(s);
    l.stations.forEach((_, k) => {
      const level = s.stations[k];
      const cost = level > 0 ? E.stationUpgradeCost(game.defs[k], level) : game.defs[k].unlockCost;
      const b = S.drawStationButton(ctx, game, k, t, E.formatNumber, cost, s.coins >= cost, level >= E.MAX_STATION_LEVEL, k === next);
      if (b) buttons.push(b);
    });
    for (const tip of game.tips) {
      S.drawTip(ctx, tip, t);
      buttons.push({ type: 'tip', tip, x: tip.x, y: tip.y - 4, rx: 24, ry: 22 });
    }

    for (const p of game.sparks) {
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = CONFETTI[p.c];
      star(ctx, p.x, p.y, 5);
      ctx.fill();
    }
    ctx.textAlign = 'left';
    for (const f of game.floaters) {
      ctx.globalAlpha = Math.min(1, f.life * 2);
      ctx.font = `900 ${f.tip || f.label ? 18 : 15}px ${FONT}`;
      const w = ctx.measureText(f.text).width;
      if (f.label) { // word popups such as INSTANT! have no coin
        ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = '#fff';
        ctx.strokeText(f.text, f.x - w / 2, f.y); ctx.fillStyle = f.label; ctx.fillText(f.text, f.x - w / 2, f.y);
        continue;
      }
      coinIcon(ctx, f.x - w / 2 - 4, f.y - 5, f.tip ? 8 : 6.5);
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#fff';
      ctx.strokeText(f.text, f.x - w / 2 + 6, f.y);
      ctx.fillStyle = s.boostLeft > 0 ? '#f0641a' : '#3a3f5c';
      ctx.fillText(f.text, f.x - w / 2 + 6, f.y);
    }
    ctx.globalAlpha = 1;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (joystick) S.drawJoystick(ctx, joystick);
  }

  return { resize, draw, drawLoading, toWorld, toCanvas, toScreen, hit, setJoystick: (j) => { joystick = j; } };
}
