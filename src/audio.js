// No sound files: short effects are synthesised on the fly with WebAudio.

let ctx = null;
let userOn = true;
let platformOn = true;
let paused = false;
let lastCoin = 0;

export function unlock() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended' && enabled()) ctx.resume();
  } catch { /* no audio */ }
}

function enabled() {
  return userOn && platformOn && !paused;
}

function sync() {
  if (!ctx) return;
  if (enabled()) ctx.resume().catch(() => {});
  else ctx.suspend().catch(() => {});
}

export function setUserEnabled(v) { userOn = v; sync(); }
export function setPlatformEnabled(v) { platformOn = v; sync(); }
export function setPaused(v) { paused = v; sync(); }
export function isUserEnabled() { return userOn; }

function tone(freq, start, dur, type = 'sine', gain = 0.12, slideTo = null) {
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function play(kind) {
  if (!ctx || !enabled() || ctx.state !== 'running') return;
  switch (kind) {
    case 'coin': {
      const now = performance.now();
      if (now - lastCoin < 90) return;
      lastCoin = now;
      tone(1320, 0, 0.08, 'square', 0.04);
      tone(1760, 0.06, 0.12, 'square', 0.04);
      break;
    }
    case 'buy':
      tone(520, 0, 0.09, 'triangle', 0.12);
      tone(780, 0.07, 0.14, 'triangle', 0.12);
      break;
    case 'unlock':
      [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.08, 0.18, 'triangle', 0.12));
      break;
    case 'tap':
      tone(300, 0, 0.06, 'sine', 0.06, 520);
      break;
    case 'error':
      tone(200, 0, 0.12, 'sawtooth', 0.04, 140);
      break;
    default:
      break;
  }
}
