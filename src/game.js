// Restaurant simulation (no DOM). Customers walk in from the street and order; workers take the order,
// cook it at a station and serve it. The boss is a worker too, and the player can steer them.
import * as E from './economy.js';
import { layoutFor, spotPoints, slotPoint, STREET_Y, WW } from './layout.js';

export const WORKER_SPEED = 95;
export const CUSTOMER_SPEED = 80;
export const OWNER_SPEED = 170;
const TAKE_TIME = 0.8;
const REACH = 20;          // how close to a target a worker must be to work
const MANUAL_HOLD = 1.2;   // how long after the joystick is released the boss goes back to work
const MAX_TIPS = 6;
const TIP_REACH = 46;

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Walks (x, y) toward a target; returns true on arrival. */
function walk(o, tx, ty, step) {
  const dx = tx - o.x;
  const dy = ty - o.y;
  const d = Math.hypot(dx, dy);
  if (Math.abs(dx) > Math.abs(dy) * 1.2) o.dir = dx > 0 ? 'right' : 'left';
  else if (d > 0.5) o.dir = dy > 0 ? 'down' : 'up';
  if (d <= step) { o.x = tx; o.y = ty; o.walking = false; return true; }
  o.x += (dx / d) * step;
  o.y += (dy / d) * step;
  o.walking = true;
  return false;
}

export class Game {
  constructor(state, hooks = {}, rng = Math.random) {
    this.state = state;
    this.hooks = hooks;
    this.rng = rng;
    this.time = 0;
    this.nextId = 1;
    this.startStage();
  }

  /** Sets the restaurant up from scratch (on load and after renovation). */
  startStage() {
    this.layout = layoutFor(this.state.stage);
    this.defs = E.stationDefs(this.state.stage);
    this.customers = [];
    this.workers = [];
    this.tips = [];
    this.floaters = [];
    this.sparks = [];
    this.slots = this.layout.stations.map(() => [null, null, null]); // hangi ocakta kim var
    this.spawnTimer = 0.2;
    this.window = { earned: 0, secs: 0 };
    this.syncWorkers();
  }

  syncWorkers() {
    const want = E.workerCount(this.state);
    const r = this.layout.room;
    while (this.workers.length < want) {
      const id = this.workers.length;
      this.workers.push({
        id, owner: id === 0, x: (r.x0 + r.x1) / 2 + (id % 2 ? 1 : -1) * id * 12, y: (r.y0 + r.y1) / 2,
        dir: 'down', walking: false, job: null, manual: 0, carry: null, pop: 0,
      });
    }
  }

  get owner() { return this.workers[0]; }

  // ---------------------------------------------------------------- Player control

  /** Moves the boss. (ix, iy) is a unit vector or (0, 0). */
  moveOwner(ix, iy, dt) {
    const o = this.owner;
    if (!ix && !iy) { o.manual = Math.max(0, o.manual - dt); if (o.manual > 0) o.walking = false; return; }
    const r = this.layout.room;
    const sp = OWNER_SPEED * (1 + E.bonuses(this.state).walk);
    o.manual = MANUAL_HOLD;
    o.walking = true;
    o.dir = Math.abs(ix) > Math.abs(iy) ? (ix > 0 ? 'right' : 'left') : (iy > 0 ? 'down' : 'up');
    o.x = E.clamp(o.x + ix * sp * dt, r.x0, r.x1);
    o.y = E.clamp(o.y + iy * sp * dt, r.y0, r.y1);
    for (const t of [...this.tips]) if (dist(t, o) < TIP_REACH) this.collectTip(t);
  }

  collectTip(tip) {
    const i = this.tips.indexOf(tip);
    if (i < 0) return false;
    this.tips.splice(i, 1);
    this.pay(tip.value, tip.x, tip.y - 12, true);
    if (this.hooks.onTip) this.hooks.onTip();
    return true;
  }

  pay(value, x, y, tip = false) {
    const mult = this.state.boostLeft > 0 ? E.BOOST_MULT : 1;
    const v = Math.max(1, Math.round(value * mult));
    E.earn(this.state, v);
    this.window.earned += v;
    this.floaters.push({ x, y, text: E.formatNumber(v), life: 1, tip });
  }

  // ---------------------------------------------------------------- Main loop

  update(dt) {
    this.time += dt;
    const s = this.state;
    if (s.boostLeft > 0) s.boostLeft = Math.max(0, s.boostLeft - dt);
    this.spawn(dt);
    for (const c of [...this.customers]) this.updateCustomer(c, dt);
    for (const w of this.workers) this.updateWorker(w, dt);
    for (const f of this.floaters) { f.life -= dt; f.y -= dt * 30; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    for (const p of this.sparks) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt; }
    this.sparks = this.sparks.filter((p) => p.life > 0);

    this.window.secs += dt;
    if (this.window.secs >= 10) {
      s.avgIncomePerSec = E.updateAvgIncome(s.avgIncomePerSec, this.window.earned, this.window.secs);
      this.window = { earned: 0, secs: 0 };
    }
  }

  // ---------------------------------------------------------------- Customers

  spawn(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    const inside = this.customers.filter((c) => c.phase !== 'out');
    const cap = Math.min(E.customerCap(this.state), this.layout.spots.length);
    if (inside.length >= cap) return;
    const free = this.layout.spots.map((_, i) => i).filter((i) => !inside.some((c) => c.spot === i));
    const spot = free[Math.floor(this.rng() * free.length)];
    const open = this.state.stations.map((l, k) => (l > 0 ? k : -1)).filter((k) => k >= 0);
    const side = this.rng() < 0.5 ? -40 : WW + 40;
    const p = spotPoints(this.layout, spot);
    const maxQty = this.state.stage === 0 ? 1 : this.state.stage < 3 ? 2 : 3;
    this.customers.push({
      id: this.nextId++, spot, x: side, y: STREET_Y + this.rng() * 14, phase: 'in', dir: 'down', walking: true,
      path: this.pathIn(p), k: open[Math.floor(this.rng() * open.length)],
      qty: 1 + Math.floor(this.rng() * maxQty), taker: null, claimed: 0, served: 0,
      vip: this.rng() < E.bonuses(this.state).vip, // Lucky Cat: VIPs pay 10× for every dish
      look: Math.floor(this.rng() * 1e6), seated: false, happy: 0,
    });
    this.spawnTimer = E.effectiveCustomerInterval(this.state);
  }

  pathIn(p) {
    if (this.layout.tables) return [[WW / 2, STREET_Y + 8], [WW / 2, 160], [p.cx, 160], [p.cx, p.cy]]; // through the door to a table
    return [[p.cx, STREET_Y + 8], [p.cx, p.cy]];
  }

  updateCustomer(c, dt) {
    c.happy = Math.max(0, c.happy - dt);
    if (c.phase !== 'in' && c.phase !== 'out') return;
    const [tx, ty] = c.path[0];
    if (!walk(c, tx, ty, CUSTOMER_SPEED * dt)) return;
    c.path.shift();
    if (c.path.length) return;
    if (c.phase === 'out') { this.customers.splice(this.customers.indexOf(c), 1); return; }
    c.phase = 'wait';
    c.dir = 'down';
    c.seated = !!this.layout.tables;
  }

  leave(c) {
    c.phase = 'out';
    c.seated = false;
    c.happy = 1.5;
    const back = this.pathIn(spotPoints(this.layout, c.spot)).slice(0, -1).reverse();
    c.path = [...back, [this.rng() < 0.5 ? -40 : WW + 40, STREET_Y + 10]];
  }

  // ---------------------------------------------------------------- Workers

  capacity(k) { return E.stationCapacity(this.state.stations[k]); }

  freeSlot(k) {
    const cap = this.capacity(k);
    for (let i = 0; i < cap; i++) if (this.slots[k][i] === null) return i;
    return -1;
  }

  /** Next job: orders waiting to be cooked first, then new customers. */
  pickJob(w) {
    const near = (p) => w.manual <= 0 || dist(w, p) < 40; // when steered by the player, only jobs right next to them
    const at = (c) => { const p = spotPoints(this.layout, c.spot); return { x: p.wx, y: p.wy }; };
    const orders = this.customers.filter((c) => c.phase === 'order' && c.claimed < c.qty).sort((a, b) => a.id - b.id);
    for (const c of orders) {
      const slot = this.freeSlot(c.k);
      if (slot < 0) continue;
      const p = slotPoint(this.layout.stations[c.k], slot, this.capacity(c.k));
      if (!near(p)) continue;
      c.claimed += 1;
      this.slots[c.k][slot] = w.id;
      const total = E.effectiveCookTime(this.state, c.k);
      // Instant dish: the worker still walks to the station, but there is no cooking wait.
      const instant = this.rng() < E.bonuses(this.state).instant;
      return { kind: 'cook', c, k: c.k, slot, left: instant ? 0 : total, total, instant };
    }
    const waiting = this.customers.filter((c) => c.phase === 'wait' && c.taker === null && near(at(c)))
      .sort((a, b) => dist(w, at(a)) - dist(w, at(b)));
    if (!waiting.length) return null;
    waiting[0].taker = w.id;
    return { kind: 'take', c: waiting[0], left: TAKE_TIME, total: TAKE_TIME };
  }

  jobPoint(job) {
    if (job.kind === 'cook') return slotPoint(this.layout.stations[job.k], job.slot, this.capacity(job.k));
    const p = spotPoints(this.layout, job.c.spot);
    return { x: p.wx, y: p.wy };
  }

  updateWorker(w, dt) {
    w.pop = Math.max(0, w.pop - dt);
    w.working = false;
    if (!w.job) w.job = this.pickJob(w);
    const speed = WORKER_SPEED * E.effectiveWalkSpeed(this.state) * dt;
    if (!w.job) {
      if (w.manual > 0) return;
      const r = this.layout.room; // idle: wait near the counter
      const n = this.workers.length;
      const x = (r.x0 + r.x1) / 2 + (w.id - (n - 1) / 2) * Math.min(40, (r.x1 - r.x0) / n);
      if (walk(w, x, r.y0 + 34, speed)) w.dir = 'up';
      return;
    }
    const job = w.job;
    const p = this.jobPoint(job);
    if (w.manual > 0) {
      if (dist(w, p) > REACH + 14) return; // the player walked away: the job waits
    } else if (!walk(w, p.x, p.y, speed)) return;
    if (!w.walking) w.dir = job.kind === 'cook' ? this.layout.stations[job.k].side : 'up';
    w.working = job.kind !== 'serve';
    job.left -= dt;
    if (job.left <= 0) this.finishJob(w, job);
  }

  finishJob(w, job) {
    const c = job.c;
    w.job = null;
    if (job.kind === 'take') {
      c.phase = 'order';
      c.taker = null;
      return;
    }
    if (job.kind === 'cook') {
      this.slots[job.k][job.slot] = null;
      if (job.instant) {
        const p = this.jobPoint(job);
        this.floaters.push({ x: p.x, y: p.y - 70, text: 'INSTANT!', life: 0.8, label: '#7c5cf0' });
        this.burst(p.x, p.y - 40, 6);
      }
      w.carry = this.defs[job.k].food;
      w.job = { kind: 'serve', c, k: job.k, left: 0, total: 1 };
      return;
    }
    // Serve
    w.carry = null;
    w.pop = 0.3;
    c.served += 1;
    c.happy = 1;
    const profit = E.effectiveProfit(this.state, job.k);
    const double = this.rng() < E.bonuses(this.state).double;
    this.pay(profit * (double ? 2 : 1) * (c.vip ? E.VIP_MULT : 1), c.x, c.y - 46);
    if (c.vip) this.floaters.push({ x: c.x, y: c.y - 92, text: 'VIP ×10', life: 1, label: '#e09b00' });
    if (double) this.floaters.push({ x: c.x, y: c.y - 74, text: 'DOUBLE!', life: 0.9, label: '#e5486d' });
    if (this.hooks.onEarn) this.hooks.onEarn();
    if (c.served < c.qty) return;
    if (this.tips.length < MAX_TIPS && this.rng() < E.tipChance(this.state)) {
      this.tips.push({ x: c.x + 10, y: this.layout.counter.y - 2, value: profit * E.tipValueMult(this.state), born: this.time });
    }
    this.leave(c);
  }

  burst(x, y, n = 14) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * Math.PI * 2;
      const v = 50 + this.rng() * 90;
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, life: 0.8, c: i % 4 });
    }
  }

  displayIncomePerSec() {
    const live = this.window.secs > 3 ? this.window.earned / this.window.secs : this.state.avgIncomePerSec;
    return this.state.avgIncomePerSec > 0 ? this.state.avgIncomePerSec : live;
  }
}
