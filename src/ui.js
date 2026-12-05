// DOM UI: top bar, bottom bar, station card, menus (upgrades, items, chests, renovation),
// chest opening screen and offline earnings.
import * as E from './economy.js';
import { drawFood, drawItem, drawChest, drawShopThumb } from './render.js';
import { ACCENT, stationBox } from './scene.js';
import * as audio from './audio.js';
import * as sdk from './sdk.js';

const $ = (sel, root = document) => root.querySelector(sel);
const fmt = E.formatNumber;

const GLYPHS = {
  chef: `<svg viewBox="0 0 24 24"><path fill="#fff" stroke="#2b2550" stroke-width="1.6" d="M7 14h10v6H7z"/><path fill="#fff" stroke="#2b2550" stroke-width="1.6" d="M7 14c-3 0-4-4-1.5-5.5C6 5.5 9 4 11 5.5 12.5 3.5 16 4 17 6.5c2.5-.2 3.5 3.8.2 7.5z"/></svg>`,
  speed: `<svg viewBox="0 0 24 24"><path fill="#ffc93c" stroke="#2b2550" stroke-width="1.6" stroke-linejoin="round" d="M13.5 2 5 13.5h6L9.5 22 19 9.5h-6z"/></svg>`,
  mkt: `<svg viewBox="0 0 24 24"><path fill="#2b2550" d="M6 8h1.8v14H6zM16.2 8H18v14h-1.8z"/><rect x="3" y="3" width="18" height="9" rx="2.5" fill="#ff4d6d" stroke="#2b2550" stroke-width="1.6"/><path fill="#fff" d="M6 6.5h12v2H6z"/></svg>`,
};

function iconCanvas(draw, css) {
  const c = document.createElement('canvas');
  c.width = c.height = css * 2;
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  draw(ctx, css / 2, css / 2, css);
  return c;
}
const foodCanvas = (id, css) => iconCanvas((ctx, x, y, s) => drawFood(ctx, id, x, y, s * 0.82), css);
const itemCanvas = (id, css) => iconCanvas((ctx, x, y, s) => drawItem(ctx, id, x, y, s * 0.82), css);
const chestCanvas = (type, css, open = false) => iconCanvas((ctx, x, y, s) => drawChest(ctx, type, x, y + s * 0.08, s * 0.9, open), css);

function itemTile(id, { level, equipped, upgradable, unknown, selected } = {}) {
  const def = E.itemDef(id);
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'item' + (unknown ? ' unknown' : '') + (selected ? ' sel' : '');
  b.style.setProperty('--rar', E.rarityDef(def.rarity).color);
  b.dataset.item = id;
  b.append(itemCanvas(id, 48));
  if (!unknown) {
    b.setAttribute('aria-label', def.name);
    b.insertAdjacentHTML('beforeend', `<span class="ilv">Lv ${level}</span>`);
    if (equipped) b.insertAdjacentHTML('beforeend', '<span class="eq">✓</span>');
    if (upgradable) b.insertAdjacentHTML('beforeend', '<span class="up">↑</span>');
  } else {
    b.disabled = true;
    b.setAttribute('aria-label', 'Not found yet');
  }
  return b;
}

const shopCanvas = (id, css) => iconCanvas((ctx, x, y, s) => drawShopThumb(ctx, id, x, y, s), css);

export function createUI(game, { onChange, renderer }) {
  const state = game.state;
  const wrap = $('#sheetWrap');
  const sheetTitle = $('#sheetTitle');
  const body = $('#sheetBody');
  const toast = $('#toast');
  let view = null; // { kind, update(), refresh?() }
  let selectedItem = null;
  let boostCooldownUntil = 0;
  let toastTimer = 0;

  // ------------------------------------------------------------ Top bar
  const hud = {
    coins: $('#coins'), gems: $('#gems'), lvl: $('#lvlNum'), ring: $('#xpRing'), place: $('#place'),
    boost: $('#boostBtn'), boostLbl: $('#boostLbl'),
    gemPlus: $('.pill .plus'), badgeUp: $('#badgeUp'), badgeChest: $('#badgeChest'), badgeItems: $('#badgeItems'), badgeRen: $('#badgeRen'),
  };

  const navIcon = $('#chestNavIcon').getContext('2d');
  navIcon.scale(2, 2);
  drawChest(navIcon, 'gold', 14, 14, 25);

  function setBadge(el, n) {
    const prev = Number(el.textContent || 0);
    el.hidden = n <= 0;
    el.textContent = n > 99 ? '99+' : String(n);
    if (n > prev) {
      el.classList.remove('bump');
      void el.offsetWidth;
      el.classList.add('bump');
    }
  }

  function applyStage() {
    const st = E.stageDef(state.stage);
    $('#app').style.setProperty('--accent', ACCENT[st.id]);
    hud.place.textContent = `${st.name} · ${st.cityName}`;
  }

  function updateHud() {
    hud.coins.textContent = fmt(state.coins);
    hud.gems.textContent = fmt(state.gems);
    hud.lvl.textContent = state.playerLevel;
    hud.ring.style.strokeDasharray = `${Math.min(100, (state.xp / E.xpForLevel(state.playerLevel)) * 100)} 100`;
    hud.boost.disabled = performance.now() < boostCooldownUntil || state.boostLeft >= E.BOOST_MAX_SECONDS - 1;
    hud.boost.classList.toggle('on', state.boostLeft > 0);
    hud.boostLbl.textContent = state.boostLeft > 0 ? clock(state.boostLeft) : '▶ +5 min';
    setBadge(hud.badgeUp, E.availableUpgrades(state).filter((u) => u.cost <= state.coins).length);
    setBadge(hud.badgeChest, E.totalChests(state));
    setBadge(hud.badgeItems, Object.keys(state.items).filter((id) => E.canUpgradeItem(state, id)).length);
    hud.gemPlus.classList.toggle('ready', E.POWERUPS.some((p) => { const c = E.powerCost(state, p.id); return c !== null && state.gems >= c; }));
    hud.badgeRen.hidden = !E.canRenovate(state);
  }

  // ------------------------------------------------------------ Toasts and purchase results
  function showToast(html, ms = 2600) {
    toast.innerHTML = html;
    toast.hidden = false;
    toast.style.animation = 'none';
    void toast.offsetWidth;
    toast.style.animation = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, ms);
  }

  /** Handles a purchase result: sound, level-up celebration, saving. */
  function handleResult(result, sound = 'buy') {
    if (!result) { audio.play('error'); return false; }
    audio.play(sound);
    const gained = result.levelsGained || [];
    if (gained.length) {
      const chests = {};
      for (const g of gained) for (const c of g.rewards) chests[c] = (chests[c] || 0) + 1;
      const txt = Object.entries(chests).map(([k, n]) => `${n}× ${E.CHESTS[k].name}`).join(' + ');
      showToast(`LEVEL ${gained[gained.length - 1].level}!<small>You got: ${txt}</small>`);
      setTimeout(() => audio.play('unlock'), 150);
    }
    onChange();
    return true;
  }

  // ------------------------------------------------------------ Station card
  const card = {
    el: $('#card'), icon: $('#scIcon').getContext('2d'), name: $('#scName'), level: $('#scLevel'), stars: $('#scStars'),
    bar: $('#scBar'), next: $('#scNext'), profit: $('#scProfit'), time: $('#scTime'), buy: $('#scBuy'),
  };
  let cardK = -1;
  let cardKey = '';
  let holdTimer = 0;

  function openCard(k) {
    if (cardK === k) { closeCard(); return; }
    cardK = k;
    cardKey = '';
    card.icon.setTransform(2, 0, 0, 2, 0, 0);
    card.el.hidden = false;
    updateCard();
    placeCard();
    audio.play('tap');
  }

  function closeCard() { cardK = -1; stopHold(); card.el.hidden = true; }

  function placeCard() {
    const st = game.layout.stations[cardK];
    const p = renderer.toScreen(st.x, stationBox(st).y - 24);
    const w = card.el.offsetWidth;
    const x = E.clamp(p.x - w / 2, 8, $('#app').clientWidth - w - 8);
    card.el.style.left = `${x}px`;
    card.el.style.top = `${Math.max(60, p.y - card.el.offsetHeight - 6)}px`;
    card.el.style.setProperty('--tail', `${E.clamp(p.x - x, 24, w - 24)}px`);
  }

  function updateCard() {
    if (cardK < 0) return;
    const level = state.stations[cardK];
    const maxed = level >= E.MAX_STATION_LEVEL;
    const cost = E.stationUpgradeCost(game.defs[cardK], level);
    const can = !maxed && state.coins >= cost;
    const food = game.defs[cardK].food;
    const key = [food, level, can, state.bought.length].join();
    if (key === cardKey) return;
    if (!cardKey.startsWith(`${food},`)) { // the restaurant changed under an open card
      card.icon.clearRect(0, 0, 36, 36);
      drawFood(card.icon, food, 18, 18, 26);
      card.name.textContent = game.defs[cardK].name;
    }
    cardKey = key;
    const stars = E.starsAt(level);
    card.level.textContent = `Level ${level}`;
    card.stars.innerHTML = `<i>${'★'.repeat(stars)}</i>${'★'.repeat(E.STARS.length - stars)}`;
    card.bar.style.width = `${E.starProgress(level) * 100}%`;
    card.next.textContent = maxed ? 'MAX' : `Lv ${E.nextStar(level)}: profit ×2 + gem`;
    card.profit.textContent = fmt(E.effectiveProfit(state, cardK));
    card.time.textContent = `${E.effectiveCookTime(state, cardK).toFixed(1)}s`;
    card.buy.classList.toggle('off', !can);
    card.buy.innerHTML = maxed ? 'MAX' : `<i class="coin"></i>${fmt(cost)}`;
  }

  function buyLevel() {
    if (cardK < 0) return false;
    const k = cardK;
    const r = E.upgradeStation(state, k);
    if (!r) return false;
    handleResult(r);
    const st = game.layout.stations[k];
    if (r.star) {
      game.burst(st.x, st.y - 20, 22);
      audio.play('unlock');
      if (!r.levelsGained.length) showToast(`${game.defs[k].name} profit ×2!<small>+1 gem${E.stationCapacity(state.stations[k]) > E.stationCapacity(state.stations[k] - 1) ? ' and an extra machine' : ''}</small>`, 1900);
    }
    update();
    return true;
  }

  // Holding the button keeps upgrading.
  function stopHold() { clearTimeout(holdTimer); holdTimer = 0; }
  card.buy.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    audio.unlock();
    if (!buyLevel()) { audio.play('error'); return; }
    stopHold();
    let wait = 110;
    const again = () => { if (buyLevel()) { wait = Math.max(45, wait - 5); holdTimer = setTimeout(again, wait); } };
    holdTimer = setTimeout(again, 380);
  });
  for (const e of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(e, stopHold);
  card.buy.addEventListener('click', (ev) => { if (ev.detail === 0) buyLevel(); }); // klavye

  /** A button in the scene was tapped. */
  function sceneTap(hit) {
    audio.unlock();
    if (hit.type === 'tip') { if (game.collectTip(hit.tip)) onChange(); return; }
    if (hit.type === 'card') { openCard(hit.k); return; }
    closeCard();
    if (handleResult(E.unlockStation(state, hit.k), 'unlock')) {
      const st = game.layout.stations[hit.k];
      game.burst(st.x, st.y - 10, 26);
      showToast(`${game.defs[hit.k].name} is on the menu!`, 1800);
    } else {
      showToast(`Need ${fmt(game.defs[hit.k].unlockCost)} coins`, 1200);
    }
    update();
  }

  // ------------------------------------------------------------ Menus
  function openSheet(kind) {
    closeCard();
    const views = { upgrades: upgradesView, items: itemsView, chests: chestsView, renovate: renovateView, powerups: powerupsView };
    view = views[kind]();
    wrap.hidden = false;
    view.update();
  }

  function closeSheet() {
    view = null;
    wrap.hidden = true;
  }

  function mount(title, html) {
    sheetTitle.textContent = title;
    body.onclick = null;
    body.innerHTML = html;
    const refs = {};
    body.querySelectorAll('[data-r]').forEach((el) => { refs[el.dataset.r] = el; });
    return refs;
  }

  $('#sheetClose').addEventListener('click', closeSheet);
  wrap.addEventListener('click', (ev) => { if (ev.target === wrap) closeSheet(); });
  window.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { closeSheet(); closeCard(); } });
  for (const b of document.querySelectorAll('button[data-open]')) {
    b.addEventListener('click', () => { audio.unlock(); audio.play('tap'); openSheet(b.dataset.open); });
  }

  // ------------------------------------------------------------ Upgrades
  function upgradesView() {
    const r = mount('Upgrades', '<div class="list" data-r="list"></div>');
    let key = '';
    let rows = [];
    return {
      kind: 'upgrades',
      update() {
        const avail = E.availableUpgrades(state);
        const k = avail.map((u) => u.id).join() || 'none';
        if (k !== key) {
          key = k;
          r.list.replaceChildren();
          rows = avail.map((u) => {
            const row = document.createElement('div');
            row.className = 'row';
            row.innerHTML = `<div class="ico"></div><div><b>${u.name}</b><small>${u.desc}</small></div>
              <button class="btn btn-green" type="button"><span class="cost"><i class="coin"></i>${fmt(u.cost)}</span></button>`;
            const ico = $('.ico', row);
            if (u.food) ico.append(foodCanvas(u.food, 36));
            else ico.innerHTML = GLYPHS[{ worker: 'chef', walk: 'speed', customer: 'mkt' }[u.kind]];
            const btn = $('button', row);
            btn.onclick = () => {
              if (handleResult(E.buyUpgrade(state, u.id))) { game.syncWorkers(); update(); }
            };
            r.list.append(row);
            return { u, btn };
          });
          if (!avail.length) r.list.innerHTML = '<p class="empty">All upgrades bought!<br>Time to renovate.</p>';
        }
        for (const { u, btn } of rows) btn.disabled = state.coins < u.cost;
      },
    };
  }

  // ------------------------------------------------------------ Renovasyon
  function rewardHtml(host, reward) {
    host.replaceChildren(chestCanvas(reward.chest, 46));
    host.insertAdjacentHTML('beforeend', `<span>${E.CHESTS[reward.chest].name}</span><span><i class="gem"></i>+${reward.gems}</span>`);
  }

  function renovateView() {
    const now = E.stageDef(state.stage);
    const next = E.stageDef(state.stage + 1);
    const r = mount('Renovate', `
      <div class="ren"><div data-r="a"></div><span class="arrow">➜</span><div data-r="b"></div></div>
      <div class="need" data-r="need"></div>
      <div class="reward" data-r="reward"></div>
      <button type="button" class="btn btn-green wide" data-r="go">Renovate!</button>`);
    r.a.append(shopCanvas(now.id, 118), now.name);
    r.b.append(shopCanvas(next.id, 118), next.city === now.city ? next.name : `${next.name}, ${next.cityName}`);
    rewardHtml(r.reward, E.renovateReward(state.stage));
    const rows = game.defs.map((d) => {
      const row = document.createElement('div');
      row.append(foodCanvas(d.food, 28));
      row.insertAdjacentHTML('beforeend', '<span class="bar"><i></i></span><em></em>');
      r.need.append(row);
      return row;
    });
    r.go.onclick = () => {
      const res = E.renovate(state);
      if (!handleResult(res, 'unlock')) return;
      closeSheet();
      toast.hidden = true;
      game.startStage();
      applyStage();
      showOpening(res.reward);
    };
    return {
      kind: 'renovate',
      update() {
        rows.forEach((row, k) => {
          const lv = state.stations[k];
          row.classList.toggle('ok', lv >= now.need);
          $('i', row).style.width = `${Math.min(100, (lv / now.need) * 100)}%`;
          $('em', row).textContent = lv >= now.need ? '✓' : `Lv ${lv}/${now.need}`;
        });
        r.go.disabled = !E.canRenovate(state);
        r.go.textContent = r.go.disabled ? `Reach level ${now.need} everywhere` : 'Renovate!';
      },
    };
  }

  function showOpening(reward) {
    const st = E.stageDef(state.stage);
    const o = $('#opening');
    const ctx = $('#openCanvas').getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 220, 220);
    drawShopThumb(ctx, st.id, 110, 110, 210);
    $('#openCity').textContent = st.cityName;
    $('#openName').textContent = st.name;
    rewardHtml($('#openReward'), reward);
    o.hidden = false;
    $('#openGo').onclick = () => { o.hidden = true; audio.play('buy'); update(); };
  }

  // ------------------------------------------------------------ Items
  function itemsView() {
    function render() {
      const r = mount('Items', `
        <div class="bonus-chips" data-r="chips"></div>
        <div class="section-title">Equipped (${state.equipped.filter(Boolean).length}/${E.EQUIP_SLOTS})</div>
        <div class="slots" data-r="slots"></div>
        <div data-r="detail"></div>
        <div class="section-title">Collection (${Object.keys(state.items).length}/${E.ITEMS.length})</div>
        <div class="grid" data-r="grid"></div>`);

      const b = E.bonuses(state);
      const chips = Object.entries(b).filter(([, v]) => v > 0).map(([k, v]) => `<span class="chip">${E.BONUS_TYPES[k].fmt(v)}</span>`);
      r.chips.innerHTML = chips.length ? chips.join('') : '<span class="chip none">No bonuses yet — open chests and equip items!</span>';

      state.equipped.forEach((id) => {
        if (id) {
          const it = state.items[id];
          r.slots.append(itemTile(id, { level: it.level, upgradable: E.canUpgradeItem(state, id), selected: id === selectedItem }));
        } else {
          const e = document.createElement('div');
          e.className = 'item empty-slot';
          e.textContent = '+';
          r.slots.append(e);
        }
      });

      const order = ['legendary', 'epic', 'rare', 'common'];
      [...E.ITEMS].sort((a, c) => order.indexOf(a.rarity) - order.indexOf(c.rarity)).forEach((def) => {
        const it = state.items[def.id];
        r.grid.append(itemTile(def.id, it
          ? { level: it.level, equipped: state.equipped.includes(def.id), upgradable: E.canUpgradeItem(state, def.id), selected: def.id === selectedItem }
          : { unknown: true }));
      });

      if (selectedItem && state.items[selectedItem]) renderDetail(r.detail, selectedItem);

      body.onclick = (ev) => {
        const t = ev.target.closest('button.item[data-item]');
        if (!t) return;
        selectedItem = selectedItem === t.dataset.item ? null : t.dataset.item;
        audio.play('tap');
        render();
      };
    }

    function renderDetail(host, id) {
      const def = E.itemDef(id);
      const it = state.items[id];
      const rar = E.rarityDef(def.rarity);
      const need = E.copiesNeeded(it.level);
      const equipped = state.equipped.includes(id);
      const maxed = it.level >= E.MAX_ITEM_LEVEL;
      host.innerHTML = `
        <div class="detail">
          <div data-r="tile"></div>
          <div>
            <h4>${def.name}</h4>
            <span class="rar-tag" style="background:${rar.color}">${rar.name}</span>
            ${def.perk ? `<p class="perk">⚡ ${E.BONUS_TYPES[def.perk.type].fmt(def.perk.value)}</p>` : ''}
            <p>${E.BONUS_TYPES[def.type].fmt(E.itemBonus(def, it.level))}${maxed ? '' : ` <span class="next">→ ${Math.round(E.itemBonus(def, it.level + 1) * 100)}%</span>`}</p>
            <div class="copies"><i style="width:${maxed ? 100 : Math.min(100, (it.copies / need) * 100)}%"></i><span>${maxed ? 'MAX' : `Copies ${it.copies}/${need}`}</span></div>
          </div>
          <div class="actions">
            <button type="button" class="btn ${equipped ? 'btn-white' : 'btn-blue'}" data-act="equip">${equipped ? 'Unequip' : 'Equip'}</button>
            <button type="button" class="btn btn-green" data-act="up" ${E.canUpgradeItem(state, id) ? '' : 'disabled'}>Upgrade</button>
          </div>
        </div>`;
      $('[data-r="tile"]', host).append(itemTile(id, { level: it.level }));
      const eqBtn = $('[data-act="equip"]', host);
      if (!equipped && !state.equipped.includes(null)) {
        eqBtn.disabled = true;
        eqBtn.textContent = 'Slots full';
      }
      eqBtn.onclick = (ev) => {
        ev.stopPropagation();
        const ok = equipped ? E.unequipItem(state, id) : E.equipItem(state, id);
        audio.play(ok ? 'buy' : 'error');
        if (ok) onChange();
        render();
      };
      $('[data-act="up"]', host).onclick = (ev) => {
        ev.stopPropagation();
        const ok = E.upgradeItem(state, id);
        audio.play(ok ? 'unlock' : 'error');
        if (ok) onChange();
        render();
      };
    }

    render();
    return { kind: 'items', update() {}, refresh: render };
  }

  // ------------------------------------------------------------ Power-ups (gems)
  const POWER_ICONS = { profit: '💰', start: '💼', cook: '🔥', tips: '🫙', offline: '🌙' };
  function powerupsView() {
    const r = mount('Power-ups', `
      <p class="hint-box">Power-ups are bought with <b>gems</b> and last forever: they carry over to every restaurant and city.
        Get gems from station stars and renovations.</p>
      <div class="list" data-r="list"></div>`);
    const rows = E.POWERUPS.map((p) => {
      const row = document.createElement('div');
      row.className = 'row';
      row.innerHTML = `<div class="ico power">${POWER_ICONS[p.id]}</div><div><b></b><small></small></div>
        <button class="btn btn-green" type="button"></button>`;
      const btn = $('button', row);
      btn.onclick = () => {
        if (!E.buyPower(state, p.id)) { audio.play('error'); return; }
        audio.play('unlock');
        if (p.id === 'tips' || p.id === 'cook' || p.id === 'profit') showToast(`${p.name} Lv ${E.powerLevel(state, p.id)}!`, 1200);
        onChange();
        update();
      };
      r.list.append(row);
      return { p, row, btn };
    });
    return {
      kind: 'powerups',
      update() {
        for (const { p, row, btn } of rows) {
          const l = E.powerLevel(state, p.id);
          const cost = E.powerCost(state, p.id);
          $('b', row).textContent = `${p.name} · Lv ${l}/${p.max}`;
          $('small', row).textContent = cost === null ? `Maxed: ${p.desc(l)}` : `Next: ${p.desc(l + 1)}`;
          btn.innerHTML = cost === null ? 'MAX' : `<i class="gem"></i>${cost}`;
          btn.disabled = cost === null || state.gems < cost;
        }
      },
    };
  }

  // ------------------------------------------------------------ Chests and the gem shop
  function chestsView() {
    const r = mount('Chests', `
      <div class="chests" data-r="cards"></div>
      <div class="hint-box"><b>Free chests:</b> level up, or renovate your restaurant.<br>
        <b>Gems:</b> every star on a station gives one.</div>`);
    const cards = E.CHEST_ORDER.map((type) => {
      const c = E.CHESTS[type];
      const el = document.createElement('div');
      el.className = 'chest-card';
      el.append(chestCanvas(type, 72));
      el.insertAdjacentHTML('beforeend', `<b>${c.name}</b><small>${c.items} items</small><span class="count">×0</span>
        <button type="button" class="btn btn-green">Open</button>
        <button type="button" class="btn btn-white" aria-label="Buy with gems"><i class="gem"></i>${E.GEM_PRICES[type]}</button>`);
      const [open, buy] = el.querySelectorAll('button');
      open.onclick = () => openChestModal(type);
      buy.onclick = () => {
        if (E.buyChest(state, type)) { audio.play('buy'); onChange(); update(); } else audio.play('error');
      };
      r.cards.append(el);
      return { type, count: $('.count', el), open, buy };
    });
    return {
      kind: 'chests',
      update() {
        for (const c of cards) {
          c.count.textContent = `×${state.chests[c.type]}`;
          c.open.disabled = state.chests[c.type] <= 0;
          c.buy.disabled = state.gems < E.GEM_PRICES[c.type];
        }
      },
    };
  }

  // ------------------------------------------------------------ Chest opening screen
  const cm = {
    overlay: $('#chestModal'), title: $('#chestTitle'), canvas: $('#chestCanvas'), hint: $('#chestHint'),
    items: $('#chestItems'), actions: $('#chestActions'), again: $('#chestAgain'), done: $('#chestDone'),
  };
  const cctx = cm.canvas.getContext('2d');
  let chestType = null;
  let chestPhase = 'closed';

  function drawBigChest(open) {
    cctx.setTransform(1, 0, 0, 1, 0, 0);
    cctx.clearRect(0, 0, cm.canvas.width, cm.canvas.height);
    cctx.setTransform(2, 0, 0, 2, 0, 0);
    drawChest(cctx, chestType, 110, 128, 170, open);
  }

  function openChestModal(type) {
    if (state.chests[type] <= 0) return;
    audio.unlock();
    chestType = type;
    chestPhase = 'closed';
    cm.title.textContent = E.CHESTS[type].name;
    cm.items.replaceChildren();
    cm.actions.hidden = true;
    cm.hint.hidden = false;
    cm.canvas.classList.remove('shake');
    drawBigChest(false);
    cm.overlay.hidden = false;
  }

  cm.canvas.addEventListener('click', () => {
    if (chestPhase !== 'closed') return;
    chestPhase = 'opening';
    cm.hint.hidden = true;
    cm.canvas.classList.add('shake');
    audio.play('tap');
    setTimeout(() => {
      const got = E.openChest(state, chestType);
      chestPhase = 'open';
      drawBigChest(true);
      audio.play('unlock');
      onChange();
      (got || []).forEach((g, k) => {
        const def = E.itemDef(g.id);
        const rar = E.rarityDef(def.rarity);
        const wrap = document.createElement('div');
        wrap.className = 'reveal';
        wrap.style.animationDelay = `${k * 0.18}s`;
        wrap.append(itemTile(g.id, { level: state.items[g.id].level }));
        wrap.insertAdjacentHTML('beforeend', `<b style="color:${rar.id === 'common' ? '#fff' : rar.color}">${def.name}</b>
          <span class="tag ${g.isNew ? '' : 'dup'}">${g.isNew ? 'NEW!' : '+1 copy'}</span>`);
        cm.items.append(wrap);
      });
      const left = state.chests[chestType];
      cm.again.hidden = left <= 0;
      cm.again.textContent = `Open another (${left})`;
      setTimeout(() => { cm.actions.hidden = false; }, (got || []).length * 180 + 250);
    }, 650);
  });

  cm.again.onclick = () => openChestModal(chestType);
  cm.done.onclick = () => {
    cm.overlay.hidden = true;
    if (view && view.refresh) view.refresh();
    if (view) view.update();
  };

  // ------------------------------------------------------------ 2× boost and sound
  hud.boost.addEventListener('click', async () => {
    audio.unlock();
    hud.boost.disabled = true;
    const watched = await sdk.showRewardedAd('boost-2x-5min');
    if (watched && E.addBoost(state)) {
      audio.play('unlock');
      showToast('2× INCOME!<small>Everything earns double for 5 minutes</small>', 2000);
      onChange();
    }
    boostCooldownUntil = performance.now() + 20_000;
    updateHud();
  });

  const soundBtn = $('#soundBtn');
  // On YouTube the player's own mute button is the only overall mute (certification requirement).
  if (sdk.inPlayables()) soundBtn.hidden = true;
  function refreshSound() {
    const on = audio.isUserEnabled();
    soundBtn.classList.toggle('muted', !on);
    soundBtn.setAttribute('aria-label', on ? 'Mute sound' : 'Unmute sound');
  }
  soundBtn.addEventListener('click', () => {
    audio.unlock();
    audio.setUserEnabled(!audio.isUserEnabled());
    refreshSound();
  });
  refreshSound();

  // ------------------------------------------------------------ Offline earnings
  function showOffline(amount, seconds) {
    return new Promise((resolve) => {
      const modal = $('#modal');
      $('#offlineAmount', modal).textContent = fmt(amount);
      $('#offlineTime', modal).textContent = duration(seconds);
      $('#offlineDouble .v', modal).textContent = fmt(amount * 2);
      modal.hidden = false;
      const close = (mult) => {
        modal.hidden = true;
        E.earn(state, amount * mult);
        audio.unlock();
        audio.play('coin');
        onChange();
        update();
        resolve();
      };
      $('#offlineTake', modal).onclick = () => close(1);
      $('#offlineDouble', modal).onclick = async () => {
        const ok = await sdk.showRewardedAd('offline-earnings-2x');
        close(ok ? 2 : 1);
      };
    });
  }

  function update() {
    updateHud();
    updateCard();
    if (view) view.update();
  }

  applyStage();
  update();
  return { update, showOffline, showToast, sceneTap, closeCard, layout: () => { if (cardK >= 0) placeCard(); } };
}

function clock(secs) {
  const s = Math.ceil(secs);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function duration(secs) {
  const m = Math.floor(secs / 60);
  if (m < 60) return `${Math.max(1, m)} min`;
  const h = Math.floor(m / 60);
  return `${h} h ${m % 60} min`;
}
