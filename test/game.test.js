import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/economy.js';
import { Game } from '../src/game.js';
import { layoutFor, spotPoints, slotPoint } from '../src/layout.js';

function seeded(seed = 7) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}
function make(stage = 0, full = false) {
  const s = E.newState();
  s.stage = stage;
  s.stations = E.stageDef(stage).foods.map((_, k) => (full || k === 0 ? 26 : 0));
  if (full) s.bought = E.stageUpgrades(stage).map((u) => u.id);
  return new Game(s, {}, seeded());
}
const run = (g, secs, each) => { for (let i = 0; i < secs * 30; i++) { g.update(1 / 30); if (each) each(); } };

test('the boss alone takes orders, cooks and sells', () => {
  const g = make();
  const before = g.state.coins;
  run(g, 30);
  assert.ok(g.state.coins > before);
});

test('every point of every restaurant is reachable from the kitchen', () => {
  for (let n = 0; n < E.STAGES.length; n++) {
    const l = layoutFor(n);
    assert.equal(l.stations.length, E.STAGES[n].dishes.length);
    assert.equal(l.spots.length, E.STAGES[n].maxCustomers);
    const pts = l.spots.map((_, i) => { const p = spotPoints(l, i); return { x: p.wx, y: p.wy }; });
    for (const st of l.stations) for (let i = 0; i < 3; i++) pts.push(slotPoint(st, i, 3));
    for (const p of pts) {
      // The player must be able to reach every job with the joystick too.
      const dx = Math.max(l.room.x0 - p.x, 0, p.x - l.room.x1);
      const dy = Math.max(l.room.y0 - p.y, 0, p.y - l.room.y1);
      assert.ok(Math.hypot(dx, dy) < 30, `${l.id} ${JSON.stringify(p)}`);
    }
  }
});

test('a full crew runs for a long time without jamming or breaking limits', () => {
  for (let n = 0; n < E.STAGES.length; n++) {
    const g = make(n, true);
    run(g, 120, () => {
      const inside = g.customers.filter((c) => c.phase !== 'out');
      assert.ok(inside.length <= E.customerCap(g.state));
      assert.equal(new Set(inside.map((c) => c.spot)).size, inside.length, 'two customers in one spot');
      for (const c of g.customers) assert.ok(c.served <= c.qty && c.claimed <= c.qty);
    });
    const at = g.state.coins;
    run(g, 20);
    assert.ok(g.state.coins > at, `${g.layout.id} still selling`);
  }
});

test('the joystick moves the boss, walls stop them, releasing returns them to work', () => {
  const g = make();
  for (let i = 0; i < 120; i++) { g.moveOwner(-1, 0, 1 / 30); g.update(1 / 30); }
  assert.equal(g.owner.x, g.layout.room.x0);
  const before = g.state.coins;
  for (let i = 0; i < 30 * 30; i++) { g.moveOwner(0, 0, 1 / 30); g.update(1 / 30); }
  assert.ok(g.state.coins > before);
});

test('tips: collected once by tapping, or by walking past', () => {
  const g = make();
  const tip = { x: 180, y: g.layout.counter.y, value: 50, born: 0 };
  g.tips.push(tip);
  const c0 = g.state.coins;
  assert.ok(g.collectTip(tip));
  assert.equal(g.collectTip(tip), false);
  assert.equal(g.state.coins, c0 + 50);
  g.tips.push({ ...tip });
  g.owner.x = 180; g.owner.y = g.layout.room.y0;
  g.moveOwner(0, -1, 1 / 30);
  assert.equal(g.tips.length, 0);
});

test('2× boost doubles income and counts down', () => {
  const g = make();
  g.state.boostLeft = 10;
  const c0 = g.state.coins;
  g.pay(10, 0, 0);
  assert.equal(g.state.coins, c0 + 20);
  g.update(1);
  assert.equal(g.state.boostLeft, 9);
});

test('with every dish instant, workers still go to the station but never wait there', () => {
  const g = make();
  for (const id of ['pan', 'hourglass', 'oven']) { g.state.items[id] = { level: 1, copies: 0 }; E.equipItem(g.state, id); }
  let cooks = 0;
  let instants = 0;
  const c0 = g.state.coins;
  run(g, 20, () => {
    for (const w of g.workers) {
      if (w.job && w.job.kind === 'cook') { cooks += 1; assert.equal(w.job.instant, true); assert.ok(w.job.left <= 0); }
      if (w.job && w.job.kind === 'take') assert.ok(w.job.left > 0 || w.job.total > 0, 'taking an order still takes time');
    }
    instants += g.floaters.filter((f) => f.text === 'INSTANT!').length;
  });
  assert.ok(cooks > 0, 'dishes are still made at the station');
  assert.ok(instants > 0);
  assert.ok(g.state.coins > c0);
});

test('VIP customers pay ten times as much', () => {
  const g = make();
  g.state.items.cat = { level: 10, copies: 0 };
  E.equipItem(g.state, 'cat');
  g.state.items.cat.level = 1;
  // Force every customer to be a VIP by maxing the bonus.
  E.ITEMS.find((i) => i.id === 'cat').base = 1;
  try {
    let paid = 0;
    const profit = E.effectiveProfit(g.state, 0);
    const pay = g.pay.bind(g);
    g.pay = (v, x, y, tip) => { if (!tip) paid = v; pay(v, x, y, tip); };
    run(g, 30);
    assert.ok(g.customers.some((c) => c.vip));
    assert.equal(paid, profit * E.VIP_MULT);
  } finally {
    E.ITEMS.find((i) => i.id === 'cat').base = 0.06;
  }
});
