// Entry point: loading, saving, the frame loop, input and the Playables lifecycle.
import * as E from './economy.js';
import { Game } from './game.js';
import { createRenderer, JOY_R } from './render.js';
import { createUI } from './ui.js';
import * as sdk from './sdk.js';
import * as audio from './audio.js';

const SAVE_EVERY_MS = 10_000;
const DRAG_THRESHOLD = 8;

const canvas = document.getElementById('scene');
const stage = document.getElementById('app');
const renderer = createRenderer(canvas);

let game = null;
let ui = null;

function fit() {
  // Layout may report 0 before it is ready (hidden iframe, first load): fall back to sane sizes.
  const w = stage.clientWidth || Math.min(window.innerWidth || 360, 520);
  const h = stage.clientHeight || window.innerHeight || 640;
  renderer.resize(w, h);
  if (ui) ui.layout();
}

let paused = false;
let lastFrame = 0;
let lastSave = 0;
let lastUi = 0;
let dirty = false;

let resetting = false;

async function save() {
  if (!game || resetting) return;
  game.state.lastSeen = Date.now();
  dirty = false;
  await sdk.saveData(game.state);
  // The score is the player level: an integer that is always the same as the one in the save.
  sdk.sendScore(game.state.playerLevel);
}

let platformPaused = false; // YouTube onPause: everything stops (loop, rendering, input) until onResume
let rafId = 0;

function frame(now) {
  if (platformPaused) { rafId = 0; return; }
  rafId = requestAnimationFrame(frame);
  if (!game) return;
  const dt = Math.min(0.1, (now - lastFrame) / 1000 || 0);
  lastFrame = now;
  if (!paused) {
    const v = inputVector();
    game.moveOwner(v.x, v.y, dt);
    game.update(dt);
  }
  renderer.draw(game);
  if (now - lastUi > 150) { ui.update(); lastUi = now; }
  // Save shortly after a purchase, otherwise at a regular interval.
  if (!paused && (now - lastSave > SAVE_EVERY_MS || (dirty && now - lastSave > 2000))) { lastSave = now; save(); }
}

function setPaused(v) {
  paused = v;
  audio.setPaused(v);
  if (v) save();
}

/** Playables pause/resume: halt the game loop, rendering, sound and input; resume only on onResume. */
function setPlatformPaused(v) {
  platformPaused = v;
  setPaused(v);
  document.body.classList.toggle('platform-paused', v);
  if (v) {
    joy = null;
    pending = null;
    keys.clear();
    renderer.setJoystick(null);
    window.dispatchEvent(new Event('pointercancel')); // stops hold-to-buy
  } else if (!rafId) {
    lastFrame = performance.now();
    rafId = requestAnimationFrame(frame);
  }
}

// ---------------------------------------------------------------- Input: joystick, keyboard, buttons
// The boss works on their own. Dragging on an empty spot shows a joystick that steers them.
// Pressing a station button and lifting the finger triggers it.
let joy = null;      // { id, ox, oy, vx, vy, moved }
let pending = null;  // { id, hit, sx, sy } a button is being held
const keys = new Set();
const KEY_DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

function inputVector() {
  if (joy) return { x: joy.vx, y: joy.vy };
  let x = 0;
  let y = 0;
  for (const k of keys) { x += KEY_DIRS[k][0]; y += KEY_DIRS[k][1]; }
  const len = Math.hypot(x, y);
  return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}

function onDown(ev) {
  if (platformPaused) return;
  audio.unlock();
  // Keep the joystick working if the finger leaves the canvas. Can throw for synthetic events; never break input.
  try { canvas.setPointerCapture(ev.pointerId); } catch { /* ignore */ }
  const p = renderer.toWorld(ev.clientX, ev.clientY);
  const hit = renderer.hit(p.x, p.y);
  if (hit) {
    pending = { id: ev.pointerId, hit, sx: ev.clientX, sy: ev.clientY };
    return;
  }
  ui.closeCard();
  if (joy) return; // a second finger must not take over the joystick
  const c = renderer.toCanvas(ev.clientX, ev.clientY);
  joy = { id: ev.pointerId, ox: c.x, oy: c.y, vx: 0, vy: 0, moved: false };
}

function onMove(ev) {
  if (!joy || ev.pointerId !== joy.id) return;
  const c = renderer.toCanvas(ev.clientX, ev.clientY);
  let dx = c.x - joy.ox;
  let dy = c.y - joy.oy;
  const d = Math.hypot(dx, dy);
  if (d > DRAG_THRESHOLD) joy.moved = true;
  if (d > JOY_R) { dx = (dx / d) * JOY_R; dy = (dy / d) * JOY_R; }
  if (!joy.moved) return;
  joy.vx = dx / JOY_R;
  joy.vy = dy / JOY_R;
  if (joy.moved) renderer.setJoystick({ x: joy.ox, y: joy.oy, kx: joy.ox + dx, ky: joy.oy + dy });
}

function onUp(ev) {
  if (pending && ev.pointerId === pending.id) {
    const moved = Math.hypot(ev.clientX - pending.sx, ev.clientY - pending.sy) > DRAG_THRESHOLD * 2;
    if (!moved) ui.sceneTap(pending.hit);
    pending = null;
    return;
  }
  if (joy && ev.pointerId === joy.id) {
    joy = null;
    renderer.setJoystick(null);
  }
}

function onCancel(ev) {
  if (pending && ev.pointerId === pending.id) pending = null;
  if (joy && ev.pointerId === joy.id) { joy = null; renderer.setJoystick(null); }
}

window.addEventListener('keydown', (ev) => {
  if (!KEY_DIRS[ev.code] || platformPaused) return;
  ev.preventDefault();
  keys.add(ev.code);
});
window.addEventListener('keyup', (ev) => keys.delete(ev.code));
window.addEventListener('blur', () => keys.clear());

async function boot() {
  fit();
  renderer.drawLoading();
  sdk.firstFrameReady();
  audio.unlock(); // create the audio context up front: YouTube may focus the game without a tap

  const raw = await sdk.loadData();
  const state = E.normalizeState(raw);
  const awaySeconds = state.lastSeen ? (Date.now() - state.lastSeen) / 1000 : 0;
  const offline = E.offlineEarnings(state.avgIncomePerSec, awaySeconds, E.bonuses(state).offline, E.offlineCapSeconds(state));

  game = new Game(state, { onEarn: () => audio.play('coin'), onTip: () => audio.play('buy') });
  ui = createUI(game, { onChange: () => { dirty = true; }, renderer });

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onCancel);

  window.addEventListener('resize', fit);
  if (window.ResizeObserver) new ResizeObserver(() => fit()).observe(stage);
  // Inside Playables only onPause/onResume may be used; the Page Visibility API is for local play.
  if (!sdk.inPlayables()) {
    document.addEventListener('visibilitychange', () => setPaused(document.hidden));
  }
  window.addEventListener('pagehide', () => save());

  sdk.onPause(() => setPlatformPaused(true));
  sdk.onResume(() => setPlatformPaused(false));
  audio.setPlatformEnabled(sdk.isAudioEnabled());
  sdk.onAudioEnabledChange((on) => audio.setPlatformEnabled(on));

  // Developer shortcuts (outside Playables only): ?dev=1
  if (!sdk.inPlayables() && new URLSearchParams(location.search).has('dev')) {
    window.cooktown = { game, E, ui, renderer, save, reset: () => { resetting = true; sdk.clearLocalSave(); location.reload(); } };
  }

  sdk.gameReady();
  lastFrame = performance.now();
  rafId = requestAnimationFrame(frame);

  if (offline > 0) {
    paused = true;
    await ui.showOffline(offline, awaySeconds);
    paused = false;
    save();
  } else if (!raw) {
    ui.showToast('Welcome, boss!<small>Tap the green arrow to upgrade. Drag to walk around.</small>', 4500);
  }
}

window.addEventListener('error', () => sdk.logError());
window.addEventListener('unhandledrejection', () => sdk.logError());

boot();
