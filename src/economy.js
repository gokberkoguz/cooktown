// Cooktown economy: pure functions (no DOM), covered by Node tests.
//
// Game loop: start with a tiny restaurant → upgrade its stations → once they all reach the target
// level, renovate into the next one. Coins belong to the restaurant; gems, items and chests are kept.

// ---------------------------------------------------------------- Dishes, cities and restaurants

export const FOODS = {
  hotdog: 'Hot Dog', fries: 'Fries', burger: 'Burger', soda: 'Soda', donut: 'Donut', pancakes: 'Pancakes',
  espresso: 'Espresso', pizza: 'Pizza', pasta: 'Pasta', gelato: 'Gelato', lasagna: 'Lasagna', tiramisu: 'Tiramisu',
  onigiri: 'Onigiri', matcha: 'Matcha', ramen: 'Ramen', sushi: 'Sushi', tempura: 'Tempura', mochi: 'Mochi',
  taco: 'Taco', horchata: 'Horchata', nachos: 'Nachos', burrito: 'Burrito', churros: 'Churros', quesadilla: 'Quesadilla',
  croissant: 'Croissant', cafe: 'Café au Lait', crepe: 'Crêpe', baguette: 'Baguette', macaron: 'Macarons', souffle: 'Soufflé',
  chai: 'Masala Chai', samosa: 'Samosa', curry: 'Curry', naan: 'Naan', biryani: 'Biryani', lassi: 'Mango Lassi',
  simit: 'Simit', tea: 'Turkish Tea', doner: 'Doner Kebab', pide: 'Pide', kunefe: 'Kunefe', baklava: 'Baklava',
};

// Every city has its own cuisine: six dishes, cheapest first, and a name for each of its five restaurants.
export const CITIES = [
  { name: 'New York', cuisine: 'American', foods: ['hotdog', 'fries', 'burger', 'soda', 'donut', 'pancakes'],
    places: ['Hot Dog Cart', 'Fry Shack', 'Burger Truck', 'Corner Diner', 'Grand Steakhouse'] },
  { name: 'Rome', cuisine: 'Italian', foods: ['espresso', 'pizza', 'pasta', 'gelato', 'lasagna', 'tiramisu'],
    places: ['Espresso Cart', 'Pizza Garden', 'Pasta Truck', 'Trattoria', 'Grand Ristorante'] },
  { name: 'Tokyo', cuisine: 'Japanese', foods: ['onigiri', 'matcha', 'ramen', 'sushi', 'tempura', 'mochi'],
    places: ['Onigiri Cart', 'Matcha Garden', 'Ramen Truck', 'Sushi Bar', 'Grand Ryotei'] },
  { name: 'Mexico City', cuisine: 'Mexican', foods: ['taco', 'horchata', 'nachos', 'burrito', 'churros', 'quesadilla'],
    places: ['Taco Cart', 'Horchata Garden', 'Nacho Truck', 'Cantina', 'Grand Hacienda'] },
  { name: 'Paris', cuisine: 'French', foods: ['croissant', 'cafe', 'crepe', 'baguette', 'macaron', 'souffle'],
    places: ['Croissant Cart', 'Café Terrace', 'Crêpe Truck', 'Bistro', 'Grand Brasserie'] },
  { name: 'Mumbai', cuisine: 'Indian', foods: ['chai', 'samosa', 'curry', 'naan', 'biryani', 'lassi'],
    places: ['Chai Cart', 'Samosa Garden', 'Curry Truck', 'Dhaba', 'Grand Palace'] },
  { name: 'Istanbul', cuisine: 'Turkish', foods: ['simit', 'tea', 'doner', 'pide', 'kunefe', 'baklava'],
    places: ['Simit Cart', 'Tea Garden', 'Doner Truck', 'Pide House', 'Grand Lokanta'] },
];

// Restaurant types, same in every city. `dishes` picks dishes from the city's list.
export const STAGES = [
  { id: 'cart',   dishes: [0],                need: 25, maxWorkers: 2, maxCustomers: 3 },
  { id: 'garden', dishes: [0, 1],             need: 35, maxWorkers: 3, maxCustomers: 4 },
  { id: 'truck',  dishes: [0, 1, 2],          need: 50, maxWorkers: 4, maxCustomers: 5 },
  { id: 'house',  dishes: [0, 1, 2, 3],       need: 50, maxWorkers: 5, maxCustomers: 6 },
  { id: 'grand',  dishes: [0, 1, 2, 3, 4, 5], need: 60, maxWorkers: 7, maxCustomers: 8 },
];

export const START_CUSTOMERS = 2;
export const MAX_STATION_LEVEL = 150;
export const STARS = [10, 25, 50, 100, 150]; // a star at each of these levels: profit ×2 + 1 gem
export const OFFLINE_CAP_SECONDS = 3 * 60 * 60;
export const OFFLINE_RATE = 0.5;
export const BOOST_STEP_SECONDS = 5 * 60;
export const BOOST_MAX_SECONDS = 60 * 60;
export const BOOST_MULT = 2;
export const EQUIP_SLOTS = 4;
export const MAX_ITEM_LEVEL = 10;
export const GEM_PRICES = { bronze: 8, silver: 25, gold: 70 };

const UPGRADE_GROWTH = 1.18;

/** Restaurant number n. After five restaurants the next city starts: new cuisine, higher targets. */
export function stageDef(n) {
  const base = STAGES[n % STAGES.length];
  const city = Math.floor(n / STAGES.length);
  const c = CITIES[city % CITIES.length];
  const lap = Math.floor(city / CITIES.length);
  return {
    ...base, index: n, city, cuisine: c.cuisine,
    cityName: c.name + (lap > 0 ? ` ${lap + 1}` : ''),
    name: c.places[n % STAGES.length],
    foods: base.dishes.map((i) => c.foods[i]),
    need: Math.min(MAX_STATION_LEVEL, base.need + city * 10),
  };
}

/** The restaurant's stations: later ones cost more but earn far more. */
export function stationDefs(n) {
  const st = stageDef(n);
  const scale = 1 + st.city * 0.5; // upgrades get a bit pricier in later cities
  return st.foods.map((food, k) => ({
    food,
    name: FOODS[food],
    profit: 4 * 9 ** k,
    cookTime: 3 + k * 0.6,
    unlockCost: k === 0 ? 0 : Math.ceil(180 * 14 ** (k - 1) * scale),
    upgradeBase: 5 * 11 ** k * scale,
  }));
}

// ---------------------------------------------------------------- Items and chests

export const RARITIES = [
  { id: 'common',    name: 'Common', color: '#8fa3b8' },
  { id: 'rare',      name: 'Rare',   color: '#2f8cff' },
  { id: 'epic',      name: 'Epic',    color: '#a54dff' },
  { id: 'legendary', name: 'Legendary',  color: '#ff8a00' },
];

export const BONUS_TYPES = {
  profit:    { name: 'Profit',         fmt: (v) => `+${pct(v)}% profit` },
  cook:      { name: 'Cooking speed',  fmt: (v) => `+${pct(v)}% cooking speed` },
  walk:      { name: 'Walking speed',  fmt: (v) => `+${pct(v)}% walking speed` },
  customers: { name: 'Customers',      fmt: (v) => `+${pct(v)}% customers` },
  offline:   { name: 'Offline',        fmt: (v) => `+${pct(v)}% offline earnings` },
  instant:   { name: 'Instant',        fmt: (v) => `${pct(Math.min(1, v))}% instant dishes` },
  double:    { name: 'Double',         fmt: (v) => `${pct(Math.min(1, v))}% double servings` },
  tips:      { name: 'Tips',           fmt: (v) => `+${pct(v)}% tip chance` },
  vip:       { name: 'VIP',            fmt: (v) => `${pct(Math.min(1, v))}% VIP customers (pay 10×)` },
};

export const VIP_MULT = 10;

/** Chance that a dish is ready the moment it is ordered. Three of these items make every dish instant. */
export const INSTANT_PERK = 0.35;
const INSTANT = { type: 'instant', value: INSTANT_PERK };

function pct(v) {
  return String(Math.round(v * 100));
}

export const ITEMS = [
  { id: 'spoon',     name: 'Wooden Spoon',    rarity: 'common',    type: 'profit',    base: 0.08 },
  { id: 'apron',     name: 'Cotton Apron',      rarity: 'common',    type: 'walk',      base: 0.08 },
  { id: 'teapot',    name: 'Double Teapot',      rarity: 'common',    type: 'customers', base: 0.05 },
  { id: 'clock',     name: 'Kitchen Clock',   rarity: 'common',    type: 'offline',   base: 0.10 },
  { id: 'pan',       name: 'Copper Pan',     rarity: 'rare',      type: 'cook',      base: 0.10, perk: INSTANT },
  { id: 'nazar',     name: 'Evil Eye Charm',  rarity: 'rare',      type: 'customers', base: 0.12 },
  { id: 'knife',     name: 'Sharp Knife',   rarity: 'rare',      type: 'cook',      base: 0.12 },
  { id: 'ladle',     name: 'Golden Ladle',    rarity: 'epic',      type: 'profit',    base: 0.25 },
  { id: 'skates',    name: 'Speed Skates',    rarity: 'epic',      type: 'walk',      base: 0.25 },
  { id: 'hourglass', name: 'Hourglass',      rarity: 'epic',      type: 'offline',   base: 0.35, perk: INSTANT },
  { id: 'oven',      name: 'Magic Tandoor', rarity: 'legendary', type: 'cook',      base: 0.25, perk: INSTANT },
  { id: 'tray',      name: 'Golden Tray',    rarity: 'legendary', type: 'profit',    base: 0.50 },
  { id: 'rocket',    name: 'Rocket Skates',  rarity: 'legendary', type: 'walk',      base: 3.00, growth: 0.1 },
  { id: 'plates',    name: 'Double Plate',   rarity: 'legendary', type: 'double',    base: 0.20, growth: 0.25 },
  { id: 'spatula',   name: 'Golden Spatula', rarity: 'legendary', type: 'cook',      base: 1.00, growth: 0.2, perk: { type: 'tips', value: 0.25 } },
  { id: 'cat',       name: 'Lucky Cat',      rarity: 'legendary', type: 'vip',       base: 0.06, growth: 0.25 },
];

export const CHESTS = {
  bronze: { id: 'bronze', name: 'Bronze Chest', items: 2, odds: { common: 80, rare: 18, epic: 2,  legendary: 0 } },
  silver: { id: 'silver', name: 'Silver Chest', items: 3, odds: { common: 55, rare: 35, epic: 9,  legendary: 1 } },
  gold:   { id: 'gold',   name: 'Gold Chest', items: 4, odds: { common: 25, rare: 45, epic: 25, legendary: 5 } },
};
export const CHEST_ORDER = ['bronze', 'silver', 'gold'];

export function itemDef(id) {
  return ITEMS.find((i) => i.id === id);
}

export function rarityDef(id) {
  return RARITIES.find((r) => r.id === id);
}

/** Each item level adds 50% of the base bonus. */
export function itemBonus(def, level) {
  return def.base * (1 + (def.growth ?? 0.5) * (level - 1));
}

/** Copies needed to go from level to level+1. */
export function copiesNeeded(level) {
  return level;
}

// ---------------------------------------------------------------- Seviye (XP)

export const XP = { stationLevel: 1, unlock: 8, upgrade: 5, renovate: 15 };

/** XP needed to reach the next level. */
export function xpForLevel(level) {
  return Math.round(10 + level * 7);
}

/** Chests given on reaching this level. */
export function levelRewards(level) {
  const out = ['bronze'];
  if (level % 5 === 0) out.push('silver');
  if (level % 10 === 0) out.push('gold');
  return out;
}

// ---------------------------------------------------------------- Durum

function freshStations(n) {
  return stageDef(n).foods.map((_, k) => (k === 0 ? 1 : 0));
}

export function newState() {
  return {
    version: 3,
    stage: 0,
    coins: 5,
    gems: 0,
    totalEarned: 0,
    stations: freshStations(0), // seviye listesi; 0 = kilitli
    bought: [],
    playerLevel: 1,
    xp: 0,
    chests: { bronze: 1, silver: 0, gold: 0 }, // welcome chest
    items: {},
    equipped: new Array(EQUIP_SLOTS).fill(null),
    power: {},
    avgIncomePerSec: 0,
    boostLeft: 0,
    lastSeen: 0,
  };
}

/** Safely migrates old or partial saves. Items, chests and level carry over from older versions. */
export function normalizeState(raw) {
  const base = newState();
  if (!raw || typeof raw !== 'object') return base;
  const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  const int = (v, d, lo, hi) => clamp(Math.floor(num(v, d)), lo, hi);
  const current = raw.version === 3;
  const out = {
    ...base,
    totalEarned: Math.max(0, num(raw.totalEarned, 0)),
    playerLevel: int(raw.playerLevel, 1, 1, 9999),
    xp: Math.max(0, num(raw.xp, 0)),
    boostLeft: clamp(num(raw.boostLeft, 0), 0, BOOST_MAX_SECONDS),
    lastSeen: num(raw.lastSeen, 0),
  };
  if (current) {
    out.stage = int(raw.stage, 0, 0, 9999);
    out.coins = Math.max(0, num(raw.coins, 0));
    out.gems = int(raw.gems, 0, 0, 1e9);
    out.avgIncomePerSec = Math.max(0, num(raw.avgIncomePerSec, 0));
    const levels = Array.isArray(raw.stations) ? raw.stations : [];
    out.stations = freshStations(out.stage).map((d, k) => int(levels[k], d, k === 0 ? 1 : 0, MAX_STATION_LEVEL));
    const valid = new Set(stageUpgrades(out.stage).map((u) => u.id));
    out.bought = Array.isArray(raw.bought) ? [...new Set(raw.bought.filter((id) => valid.has(id)))] : [];
  }

  out.power = {};
  if (raw.power && typeof raw.power === 'object') {
    for (const p of POWERUPS) {
      const l = int(raw.power[p.id], 0, 0, p.max);
      if (l > 0) out.power[p.id] = l;
    }
  }

  out.chests = { ...base.chests };
  if (raw.chests && typeof raw.chests === 'object') {
    for (const k of CHEST_ORDER) out.chests[k] = int(raw.chests[k], 0, 0, 1e6);
  }

  out.items = {};
  if (raw.items && typeof raw.items === 'object') {
    for (const def of ITEMS) {
      const it = raw.items[def.id];
      if (it && typeof it === 'object') {
        out.items[def.id] = { level: int(it.level, 1, 1, MAX_ITEM_LEVEL), copies: int(it.copies, 0, 0, 1e6) };
      }
    }
  }

  out.equipped = new Array(EQUIP_SLOTS).fill(null);
  if (Array.isArray(raw.equipped)) {
    const seen = new Set();
    raw.equipped.slice(0, EQUIP_SLOTS).forEach((id, i) => {
      if (id && out.items[id] && !seen.has(id)) { out.equipped[i] = id; seen.add(id); }
    });
  }
  return out;
}

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

// ---------------------------------------------------------------- Profit, speed, staff

export function starsAt(level) {
  return STARS.filter((m) => level >= m).length;
}

export function nextStar(level) {
  return STARS.find((m) => level < m) ?? null;
}

/** Progress from the last star to the next one (0..1). */
export function starProgress(level) {
  const next = nextStar(level);
  if (next === null) return 1;
  const prev = STARS[starsAt(level) - 1] ?? 0;
  return (level - prev) / (next - prev);
}

/** How many people can cook at a station at once: stars add machines. */
export function stationCapacity(level) {
  return Math.min(3, 1 + starsAt(level));
}

export function stationProfit(def, level) {
  if (level <= 0) return 0;
  return def.profit * level * 2 ** starsAt(level);
}

export function stationUpgradeCost(def, level) {
  return Math.ceil(def.upgradeBase * UPGRADE_GROWTH ** (level - 1));
}

/** Total bonuses from equipped items. */
export function bonuses(state) {
  const out = { profit: 0, cook: 0, walk: 0, customers: 0, offline: 0, instant: 0, double: 0, tips: 0, vip: 0 };
  for (const id of state.equipped) {
    if (!id || !state.items[id]) continue;
    const def = itemDef(id);
    out[def.type] += itemBonus(def, state.items[id].level);
    if (def.perk) out[def.perk.type] += def.perk.value;
  }
  for (const k of ['instant', 'double', 'vip']) out[k] = Math.min(1, out[k]);
  return out;
}

/** How many bought upgrades are of a given kind. */
function boughtCount(state, kind, k = null) {
  const ids = new Set(state.bought);
  return stageUpgrades(state.stage).filter((u) => ids.has(u.id) && u.kind === kind && (k === null || u.k === k)).length;
}

export function workerCount(state) {
  return 1 + boughtCount(state, 'worker');
}

export function customerCap(state) {
  return START_CUSTOMERS + boughtCount(state, 'customer');
}

/** Profit actually paid per sale (before boost). */
export function effectiveProfit(state, k) {
  const def = stationDefs(state.stage)[k];
  return stationProfit(def, state.stations[k]) * 2 ** boughtCount(state, 'profit', k) * (1 + bonuses(state).profit)
    * (1 + powerProfit(powerLevel(state, 'profit')));
}

export function effectiveCookTime(state, k) {
  const def = stationDefs(state.stage)[k];
  return (def.cookTime * 0.6 ** boughtCount(state, 'fast', k)) / (1 + bonuses(state).cook) / (1 + powerCook(powerLevel(state, 'cook')));
}

export function effectiveWalkSpeed(state) {
  return (1 + 0.3 * boughtCount(state, 'walk')) * (1 + bonuses(state).walk);
}

export function effectiveCustomerInterval(state) {
  return 1.4 / (1 + bonuses(state).customers);
}

// ---------------------------------------------------------------- One-time upgrades (per restaurant)

const upgradeCache = new Map();

export function stageUpgrades(n) {
  if (upgradeCache.has(n)) return upgradeCache.get(n);
  const st = stageDef(n);
  const defs = stationDefs(n);
  const scale = 1 + st.city * 0.5;
  const list = [];
  for (let i = 0; i < st.maxWorkers - 1; i++) {
    list.push({ id: `w${i + 1}`, kind: 'worker', cost: Math.ceil(40 * 9 ** i * scale), name: 'Hire a worker', desc: 'One more pair of hands' });
  }
  for (let i = 0; i < st.maxCustomers - START_CUSTOMERS; i++) {
    list.push({ id: `c${i + 1}`, kind: 'customer', cost: Math.ceil(150 * 8 ** i * scale), name: 'Word of mouth', desc: '+1 customer at a time' });
  }
  defs.forEach((d, k) => {
    list.push({ id: `f${k}`, kind: 'fast', k, food: d.food, cost: Math.ceil(d.upgradeBase * 70), name: 'Better equipment', desc: `${d.name} is made faster` });
    list.push({ id: `p${k}a`, kind: 'profit', k, food: d.food, cost: Math.ceil(d.upgradeBase * 180), name: 'Secret recipe', desc: `${d.name} earns twice as much` });
    if (n > 0) list.push({ id: `p${k}b`, kind: 'profit', k, food: d.food, cost: Math.ceil(d.upgradeBase * 1800), name: 'Famous recipe', desc: `${d.name} earns twice as much` });
  });
  list.push({ id: 's1', kind: 'walk', cost: Math.ceil(400 * scale), name: 'Comfy shoes', desc: 'The team walks 30% faster' });
  if (n > 0) list.push({ id: 's2', kind: 'walk', cost: Math.ceil(20000 * scale), name: 'Roller skates', desc: 'The team walks 30% faster' });
  list.sort((a, b) => a.cost - b.cost);
  upgradeCache.set(n, list);
  return list;
}

/** Upgrades currently on offer, cheapest first. Locked stations' upgrades are hidden. */
export function availableUpgrades(state) {
  const bought = new Set(state.bought);
  return stageUpgrades(state.stage).filter((u) => {
    if (bought.has(u.id)) return false;
    if (u.k !== undefined && state.stations[u.k] <= 0) return false;
    // Upgrades in a chain (same kind and station) show up one at a time.
    const prev = stageUpgrades(state.stage).find((o) => o.kind === u.kind && o.k === u.k && !bought.has(o.id));
    return prev === u;
  });
}

export function buyUpgrade(state, id) {
  const u = availableUpgrades(state).find((x) => x.id === id);
  if (!u || !spend(state, u.cost)) return null;
  state.bought.push(u.id);
  return { levelsGained: addXp(state, XP.upgrade) };
}

// ---------------------------------------------------------------- Buying

function spend(state, cost) {
  if (state.coins < cost) return false;
  state.coins -= cost;
  return true;
}

export function earn(state, amount) {
  state.coins += amount;
  state.totalEarned += amount;
}

/** Upgrades a station by one level. Returns { star, levelsGained } or null. */
export function upgradeStation(state, k) {
  const level = state.stations[k];
  const def = stationDefs(state.stage)[k];
  if (!def || !(level > 0) || level >= MAX_STATION_LEVEL) return null;
  if (!spend(state, stationUpgradeCost(def, level))) return null;
  state.stations[k] = level + 1;
  const star = starsAt(level + 1) > starsAt(level);
  if (star) state.gems += 1;
  return { star, levelsGained: addXp(state, XP.stationLevel) };
}

/** Index of the next locked station, or -1. */
export function nextLocked(state) {
  return state.stations.findIndex((l) => l <= 0);
}

export function unlockStation(state, k) {
  if (k < 0 || k !== nextLocked(state)) return null;
  if (!spend(state, stationDefs(state.stage)[k].unlockCost)) return null;
  state.stations[k] = 1;
  return { levelsGained: addXp(state, XP.unlock) };
}

// ---------------------------------------------------------------- Power-ups (bought with gems, kept forever)

// Power-ups scale parabolically: both the effect and the gem price grow with level².
export const POWERUPS = [
  { id: 'profit',  name: 'Secret Sauce', max: 10, cost: 5, desc: (l) => `+${powerProfit(l) * 100}% profit everywhere` },
  { id: 'start',   name: 'Investor',     max: 8,  cost: 6, desc: (l) => `Restaurants open with ${formatNumber(startCoinsFor(l, 0))} coins (more in bigger ones)` },
  { id: 'cook',    name: 'Pro Kitchen',  max: 10, cost: 5, desc: (l) => `+${powerCook(l) * 100}% cooking speed` },
  { id: 'tips',    name: 'Tip Jar',      max: 6,  cost: 4, desc: (l) => `+${Math.round(powerTipChance(l) * 100)}% tip chance, tips ×${tipValueFor(l)}` },
  { id: 'offline', name: 'Night Shift',  max: 6,  cost: 4, desc: (l) => `Offline earnings for up to ${offlineHours(l)} hours` },
];

const sq = (l) => l * l;
export const powerProfit = (l) => sq(l) / 10;          // L10: +1000%
export const powerCook = (l) => sq(l) / 20;            // L10: +500%
export const powerTipChance = (l) => sq(l) / 50;       // L6: +72%
export const tipValueFor = (l) => 2 + sq(l) / 4;       // L6: ×11
export const offlineHours = (l) => 3 + sq(l) / 2;      // L6: 21 hours

export function powerDef(id) {
  return POWERUPS.find((p) => p.id === id);
}

export function powerLevel(state, id) {
  return state.power[id] || 0;
}

/** Gem price of the next level, or null when maxed. Prices climb with each level. */
export function powerCost(state, id) {
  const def = powerDef(id);
  const l = powerLevel(state, id);
  return l >= def.max ? null : Math.ceil(def.cost * (1 + 0.6 * sq(l)));
}

export function buyPower(state, id) {
  const cost = powerCost(state, id);
  if (cost === null || state.gems < cost) return false;
  state.gems -= cost;
  state.power[id] = powerLevel(state, id) + 1;
  return true;
}

/** Coins a restaurant opens with. Scales with the restaurant so it stays useful later on. */
export function startCoinsFor(level, stage) {
  const st = stageDef(stage);
  const type = stage % STAGES.length;
  return 5 + Math.floor(40 * sq(level) * 8 ** type * (1 + st.city * 0.5));
}

export function startCoins(state, stage = state.stage) {
  return startCoinsFor(powerLevel(state, 'start'), stage);
}

export function tipChance(state) {
  return Math.min(1, 0.2 + powerTipChance(powerLevel(state, 'tips')) + bonuses(state).tips);
}

export function tipValueMult(state) {
  return tipValueFor(powerLevel(state, 'tips'));
}

export function offlineCapSeconds(state) {
  return offlineHours(powerLevel(state, 'offline')) * 3600;
}

// ---------------------------------------------------------------- Renovation

export function canRenovate(state) {
  const need = stageDef(state.stage).need;
  return state.stations.every((l) => l >= need);
}

/** Renovation reward: a silver chest, or gold when a city is finished. */
export function renovateReward(n) {
  return n % STAGES.length === STAGES.length - 1 ? { chest: 'gold', gems: 15 } : { chest: 'silver', gems: 3 };
}

export function renovate(state) {
  if (!canRenovate(state)) return null;
  const reward = renovateReward(state.stage);
  state.chests[reward.chest] += 1;
  state.gems += reward.gems;
  state.stage += 1;
  state.coins = startCoins(state);
  state.avgIncomePerSec = 0;
  state.stations = freshStations(state.stage);
  state.bought = [];
  return { reward, levelsGained: addXp(state, XP.renovate) };
}

export function buyChest(state, type) {
  const price = GEM_PRICES[type];
  if (!price || state.gems < price) return false;
  state.gems -= price;
  state.chests[type] += 1;
  return true;
}

export function addBoost(state) {
  if (state.boostLeft >= BOOST_MAX_SECONDS) return false;
  state.boostLeft = Math.min(BOOST_MAX_SECONDS, state.boostLeft + BOOST_STEP_SECONDS);
  return true;
}

/** Adds XP, handles level-ups and their chests. Returns the levels gained. */
export function addXp(state, amount) {
  state.xp += amount;
  const gained = [];
  while (state.xp >= xpForLevel(state.playerLevel)) {
    state.xp -= xpForLevel(state.playerLevel);
    state.playerLevel += 1;
    const rewards = levelRewards(state.playerLevel);
    for (const c of rewards) state.chests[c] += 1;
    gained.push({ level: state.playerLevel, rewards });
  }
  return gained;
}

// ---------------------------------------------------------------- Opening chests and items

export function rollRarity(odds, rng) {
  const total = RARITIES.reduce((a, r) => a + (odds[r.id] || 0), 0);
  let x = rng() * total;
  for (const r of RARITIES) {
    x -= odds[r.id] || 0;
    if (x < 0) return r.id;
  }
  return 'common';
}

/** Opens a chest and adds its items to the inventory. Returns [{ id, isNew }]. */
export function openChest(state, chestId, rng = Math.random) {
  const chest = CHESTS[chestId];
  if (!chest || state.chests[chestId] <= 0) return null;
  state.chests[chestId] -= 1;
  const out = [];
  for (let i = 0; i < chest.items; i++) {
    const rarity = rollRarity(chest.odds, rng);
    const pool = ITEMS.filter((it) => it.rarity === rarity);
    const def = pool[Math.floor(rng() * pool.length)];
    const isNew = !state.items[def.id];
    if (isNew) {
      state.items[def.id] = { level: 1, copies: 0 };
      // A new item is equipped automatically if a slot is free.
      const free = state.equipped.indexOf(null);
      if (free >= 0) state.equipped[free] = def.id;
    } else {
      state.items[def.id].copies += 1;
    }
    out.push({ id: def.id, isNew });
  }
  return out;
}

export function totalChests(state) {
  return CHEST_ORDER.reduce((a, k) => a + state.chests[k], 0);
}

export function canUpgradeItem(state, id) {
  const it = state.items[id];
  return !!it && it.level < MAX_ITEM_LEVEL && it.copies >= copiesNeeded(it.level);
}

export function upgradeItem(state, id) {
  if (!canUpgradeItem(state, id)) return false;
  const it = state.items[id];
  it.copies -= copiesNeeded(it.level);
  it.level += 1;
  return true;
}

export function equipItem(state, id) {
  if (!state.items[id] || state.equipped.includes(id)) return false;
  const free = state.equipped.indexOf(null);
  if (free < 0) return false;
  state.equipped[free] = id;
  return true;
}

export function unequipItem(state, id) {
  const i = state.equipped.indexOf(id);
  if (i < 0) return false;
  state.equipped[i] = null;
  return true;
}

// ---------------------------------------------------------------- Offline earnings and display

export function offlineEarnings(avgIncomePerSec, elapsedSeconds, bonus = 0, cap = OFFLINE_CAP_SECONDS) {
  if (!(elapsedSeconds > 30) || !(avgIncomePerSec > 0)) return 0;
  const secs = Math.min(elapsedSeconds, cap);
  return Math.floor(avgIncomePerSec * secs * OFFLINE_RATE * (1 + bonus));
}

export function updateAvgIncome(prevAvg, earnedThisWindow, windowSeconds) {
  if (windowSeconds <= 0) return prevAvg;
  const sample = earnedThisWindow / windowSeconds;
  return prevAvg === 0 ? sample : prevAvg * 0.8 + sample * 0.2;
}

const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'];

/** Rounds down, so players never see money they don't have. 1234 -> "1.23K" */
export function formatNumber(n) {
  if (!Number.isFinite(n)) return '∞';
  if (n < 1000) return String(Math.floor(n));
  const tier = Math.min(SUFFIXES.length - 1, Math.floor(Math.log10(n) / 3));
  const scaled = n / 1000 ** tier;
  const digits = scaled < 10 ? 2 : scaled < 100 ? 1 : 0;
  const str = (Math.floor(scaled * 10 ** digits) / 10 ** digits).toFixed(digits).replace(/\.?0+$/, '');
  return str + SUFFIXES[tier];
}
