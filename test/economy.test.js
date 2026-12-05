import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/economy.js';

function seeded(seed = 42) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

test('new game: one-station restaurant and enough coins for the first upgrade', () => {
  const s = E.newState();
  assert.deepEqual(s.stations, [1]);
  assert.equal(E.workerCount(s), 1);
  assert.equal(s.chests.bronze, 1);
  assert.ok(E.upgradeStation(s, 0), 'first upgrade is affordable right away');
  assert.equal(E.upgradeStation(s, 0), null, 'cannot buy without coins');
});

test('star: doubles profit, gives a gem and a machine', () => {
  const s = E.newState();
  const def = E.stationDefs(0)[0];
  s.stations[0] = 9;
  s.coins = 1e6;
  const r = E.upgradeStation(s, 0);
  assert.equal(r.star, true);
  assert.equal(s.gems, 1);
  assert.equal(E.stationProfit(def, 10), def.profit * 10 * 2);
  assert.equal(E.stationCapacity(9), 1);
  assert.equal(E.stationCapacity(10), 2);
  assert.equal(E.starProgress(10), 0);
  assert.equal(E.starProgress(150), 1);
});

test('stations unlock in order', () => {
  const s = E.newState();
  s.stage = 2;
  s.stations = [1, 0, 0];
  s.coins = 1e9;
  assert.equal(E.unlockStation(s, 2), null);
  assert.ok(E.unlockStation(s, 1));
  assert.ok(E.unlockStation(s, 2));
  assert.equal(E.nextLocked(s), -1);
});

test('renovation: new restaurant once ready; coins reset, gems and items stay', () => {
  const s = E.newState();
  s.coins = 1e6;
  s.gems = 4;
  s.items = { spoon: { level: 2, copies: 0 } };
  assert.equal(E.renovate(s), null);
  s.stations[0] = E.stageDef(0).need;
  const r = E.renovate(s);
  assert.equal(r.reward.chest, 'silver');
  assert.equal(s.stage, 1);
  assert.deepEqual(s.stations, [1, 0]);
  assert.ok(s.coins < 10);
  assert.ok(s.gems > 4);
  assert.equal(s.items.spoon.level, 2);
});

test('after five restaurants a new city starts with its own cuisine and higher targets', () => {
  assert.equal(E.stageDef(4).cityName, 'New York');
  assert.equal(E.renovateReward(4).chest, 'gold');
  assert.equal(E.stageDef(5).cityName, 'Rome');
  assert.equal(E.stageDef(5).id, 'cart');
  assert.ok(E.stageDef(5).need > E.stageDef(0).need);
  assert.deepEqual(E.stageDef(5).foods, ['espresso']);
  assert.equal(E.stageDef(E.CITIES.length * 5).cityName, 'New York 2');
  // Every city's dishes exist, and its five restaurants have names.
  for (const c of E.CITIES) {
    assert.equal(c.places.length, E.STAGES.length);
    for (const f of c.foods) assert.ok(E.FOODS[f], f);
  }
  assert.ok(E.stageDef(500).need <= E.MAX_STATION_LEVEL);
});

test('upgrades: cheapest first, one at a time, hidden for locked stations', () => {
  const s = E.newState();
  s.stage = 1;
  s.stations = [1, 0];
  s.coins = 1e9;
  const list = E.availableUpgrades(s);
  for (let i = 1; i < list.length; i++) assert.ok(list[i].cost >= list[i - 1].cost);
  assert.ok(!list.some((u) => u.k === 1));
  assert.ok(!list.some((u) => u.id === 'w2'));
  const before = E.effectiveProfit(s, 0);
  assert.ok(E.buyUpgrade(s, 'p0a'));
  assert.equal(E.effectiveProfit(s, 0), before * 2);
  assert.ok(E.buyUpgrade(s, 'w1'));
  assert.equal(E.workerCount(s), 2);
  assert.ok(E.availableUpgrades(s).some((u) => u.id === 'w2'));
  assert.equal(E.buyUpgrade(s, 'w1'), null);
});

test('gems buy chests', () => {
  const s = E.newState();
  assert.equal(E.buyChest(s, 'bronze'), false);
  s.gems = E.GEM_PRICES.bronze;
  assert.ok(E.buyChest(s, 'bronze'));
  assert.equal(s.gems, 0);
  assert.equal(s.chests.bronze, 2);
});

test('old saves keep items, chests and level; broken saves do not crash', () => {
  const s = E.normalizeState({ version: 2, coins: 999, playerLevel: 7, chests: { bronze: 3 }, items: { spoon: { level: 2, copies: 1 } }, equipped: ['spoon'], stations: [{ id: 'simit', level: 50 }] });
  assert.equal(s.stage, 0);
  assert.deepEqual(s.stations, [1]);
  assert.equal(s.playerLevel, 7);
  assert.equal(s.chests.bronze, 3);
  assert.equal(s.equipped[0], 'spoon');
  assert.deepEqual(E.normalizeState({ version: 3, stage: 1, stations: ['x', 7, 9], bought: ['zzz', 'w1'] }).stations, [1, 7]);
  const round = E.normalizeState(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(round, s);
});

test('level-ups give chests, with extras at every 5th and 10th level', () => {
  assert.deepEqual(E.levelRewards(2), ['bronze']);
  assert.deepEqual(E.levelRewards(5), ['bronze', 'silver']);
  assert.deepEqual(E.levelRewards(10), ['bronze', 'silver', 'gold']);
  const s = E.newState();
  const gained = E.addXp(s, E.xpForLevel(1) + E.xpForLevel(2) + 3);
  assert.equal(s.playerLevel, 3);
  assert.equal(s.xp, 3);
  assert.equal(gained.length, 2);
  assert.equal(s.chests.bronze, 1 + 2);
});

test('opening a chest gives items and equips new ones in free slots', () => {
  const s = E.newState();
  s.chests.gold = 3;
  const got = E.openChest(s, 'gold', seeded(1));
  assert.equal(got.length, E.CHESTS.gold.items);
  assert.equal(s.chests.gold, 2);
  for (const g of got) assert.ok(s.items[g.id]);
  const equipped = s.equipped.filter(Boolean);
  assert.ok(equipped.length >= 1 && equipped.length <= E.EQUIP_SLOTS);
  assert.equal(new Set(equipped).size, equipped.length, 'an item cannot be in two slots');
  assert.equal(E.openChest(s, 'silver'), null, 'cannot open a chest you do not have');
});

test('duplicates become copies that upgrade the item', () => {
  const s = E.newState();
  s.chests.bronze = 200;
  const rng = seeded(3);
  while (s.chests.bronze > 0) E.openChest(s, 'bronze', rng);
  const [id, it] = Object.entries(s.items).sort((a, b) => b[1].copies - a[1].copies)[0];
  assert.ok(it.copies >= 1);
  const lvl = it.level;
  assert.ok(E.upgradeItem(s, id));
  assert.equal(s.items[id].level, lvl + 1);
});

test('chest odds are sensible', () => {
  const rng = seeded(11);
  const counts = { common: 0, rare: 0, epic: 0, legendary: 0 };
  for (let i = 0; i < 20000; i++) counts[E.rollRarity(E.CHESTS.bronze.odds, rng)]++;
  assert.equal(counts.legendary, 0);
  assert.ok(counts.common > counts.rare && counts.rare > counts.epic);
});

test('equipped items give bonuses', () => {
  const s = E.newState();
  s.items.tray = { level: 1, copies: 0 };
  s.items.oven = { level: 3, copies: 0 };
  s.items.skates = { level: 1, copies: 0 };
  const base = E.effectiveProfit(s, 0);
  assert.ok(E.equipItem(s, 'tray'));
  assert.equal(E.equipItem(s, 'tray'), false);
  assert.ok(Math.abs(E.effectiveProfit(s, 0) - base * 1.5) < 1e-9);
  E.equipItem(s, 'oven');
  assert.ok(Math.abs(E.bonuses(s).cook - 0.25 * 2) < 1e-9);
  E.equipItem(s, 'skates');
  assert.ok(E.effectiveWalkSpeed(s) > 1);
  assert.ok(E.unequipItem(s, 'tray'));
  assert.equal(E.effectiveProfit(s, 0), base);
});

test('offline earnings: lower/upper limits and item bonus', () => {
  assert.equal(E.offlineEarnings(10, 20), 0);
  assert.equal(E.offlineEarnings(10, 100), 500);
  assert.equal(E.offlineEarnings(10, 1e9), 10 * E.OFFLINE_CAP_SECONDS * 0.5);
  assert.equal(E.offlineEarnings(10, 100, 0.35), 675);
});

test('number formatting', () => {
  assert.equal(E.formatNumber(999), '999');
  assert.equal(E.formatNumber(1234), '1.23K');
  assert.equal(E.formatNumber(999999), '999K');
  assert.equal(E.formatNumber(2_500_000), '2.5M');
});


test('three instant items make every dish instant', () => {
  const s = E.newState();
  for (const id of ['pan', 'hourglass', 'oven']) { s.items[id] = { level: 1, copies: 0 }; E.equipItem(s, id); }
  assert.equal(E.bonuses(s).instant, 1);
  E.unequipItem(s, 'oven');
  assert.ok(Math.abs(E.bonuses(s).instant - 0.7) < 1e-9);
  s.items.rocket = { level: 1, copies: 0 };
  E.equipItem(s, 'rocket');
  assert.ok(E.effectiveWalkSpeed(s) >= 4, 'Rocket Skates: +300% walking speed');
});

test('power-ups cost gems, stack, persist through renovation and boost the game', () => {
  const s = E.newState();
  assert.equal(E.buyPower(s, 'profit'), false);
  s.gems = 1000;
  const p0 = E.effectiveProfit(s, 0);
  assert.ok(E.buyPower(s, 'profit'));
  assert.ok(Math.abs(E.effectiveProfit(s, 0) - p0 * 1.1) < 1e-9);
  assert.ok(E.buyPower(s, 'profit'));
  assert.ok(Math.abs(E.effectiveProfit(s, 0) - p0 * 1.4) < 1e-9, 'parabolic: level 2 gives +40%');
  assert.ok(E.powerCost(s, 'profit') > E.POWERUPS[0].cost, 'prices climb');
  for (let i = 0; i < 3; i++) E.buyPower(s, 'start');
  s.stations[0] = E.stageDef(0).need;
  E.renovate(s);
  assert.equal(s.power.start, 3);
  assert.equal(s.coins, E.startCoinsFor(3, 1));
  assert.equal(E.startCoinsFor(4, 1) - 5, (E.startCoinsFor(2, 1) - 5) * 4, 'investor money grows with level²');
  assert.ok(E.offlineCapSeconds(s) === E.OFFLINE_CAP_SECONDS);
  E.buyPower(s, 'offline');
  assert.equal(E.offlineCapSeconds(s), E.OFFLINE_CAP_SECONDS + 1800);
  while (E.buyPower(s, 'tips'));
  assert.equal(E.powerLevel(s, 'tips'), 6);
  assert.equal(E.powerCost(s, 'tips'), null);
  assert.deepEqual(E.normalizeState(JSON.parse(JSON.stringify(s))).power, s.power);
});

test('power-up prices grow parabolically', () => {
  const s = E.newState();
  s.gems = 1e6;
  const costs = [];
  while (E.powerCost(s, 'cook') !== null) { costs.push(E.powerCost(s, 'cook')); E.buyPower(s, 'cook'); }
  const steps = costs.slice(1).map((c, i) => c - costs[i]);
  for (let i = 1; i < steps.length; i++) assert.ok(steps[i] > steps[i - 1], 'each step costs more than the last');
});

test('Golden Spatula and Lucky Cat', () => {
  const s = E.newState();
  s.items.spatula = { level: 1, copies: 0 };
  s.items.cat = { level: 1, copies: 0 };
  const t0 = E.effectiveCookTime(s, 0);
  const tip0 = E.tipChance(s);
  E.equipItem(s, 'spatula');
  E.equipItem(s, 'cat');
  assert.equal(E.effectiveCookTime(s, 0), t0 / 2);
  assert.ok(Math.abs(E.tipChance(s) - (tip0 + 0.25)) < 1e-9);
  assert.ok(E.bonuses(s).vip > 0);
});
