// Thin wrapper around the YouTube Playables SDK (ytgame).
// Outside Playables (local dev, other portals) it falls back to localStorage and silent no-ops.
// Note: API names follow the Playables docs; check them against the current docs before release.

const SAVE_KEY = 'cooktown-save-v1';

function yt() {
  return typeof window !== 'undefined' && window.ytgame ? window.ytgame : null;
}

export function inPlayables() {
  const g = yt();
  return !!(g && g.IN_PLAYABLES_ENV);
}

function safe(fn, fallback) {
  try {
    return fn();
  } catch (err) {
    console.warn('[sdk]', err);
    return fallback;
  }
}

export function firstFrameReady() {
  if (inPlayables()) safe(() => yt().game.firstFrameReady());
}

export function gameReady() {
  if (inPlayables()) safe(() => yt().game.gameReady());
}

const LOAD_TIMEOUT_MS = 20000;

// In iframes outside Playables (e.g. other game portals) the SDK may report IN_PLAYABLES_ENV=true
// and loadData may never resolve. If the cloud save cannot be read we start a fresh game and do NOT
// save for that session: otherwise a slow connection could overwrite the player's real save.
// Inside Playables, cloud save is the only save mechanism (certification requirement): no localStorage.
let cloudOk = true;
let loaded = false; // saveData must only be called after loadData has succeeded

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);
}

function parse(str) {
  if (!str) return null;
  try {
    return JSON.parse(str);
  } catch (err) {
    console.warn('[sdk] save data is not valid JSON, starting fresh', err);
    return null;
  }
}

function readLocal() {
  try {
    return parse(localStorage.getItem(SAVE_KEY));
  } catch {
    return null;
  }
}

export async function loadData() {
  if (!inPlayables()) return readLocal();
  try {
    const str = await withTimeout(Promise.resolve(yt().game.loadData()), LOAD_TIMEOUT_MS);
    loaded = true;
    return parse(str);
  } catch (err) {
    console.warn('[sdk] cloud save unavailable; this session will not be saved', err);
    logWarning();
    cloudOk = false;
    return null;
  }
}

export async function saveData(obj) {
  const str = JSON.stringify(obj);
  try {
    if (inPlayables()) {
      if (!cloudOk || !loaded) return false;
      if (typeof str.isWellFormed === 'function' && !str.isWellFormed()) return false;
      await yt().game.saveData(str);
    } else {
      localStorage.setItem(SAVE_KEY, str);
    }
    return true;
  } catch (err) {
    console.warn('[sdk] could not write save', err);
    return false;
  }
}

export function clearLocalSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}

export function logError() {
  if (inPlayables()) safe(() => yt().health.logError());
}

export function logWarning() {
  if (inPlayables()) safe(() => yt().health.logWarning());
}

export function onPause(cb) {
  if (inPlayables()) safe(() => yt().system.onPause(cb));
}

export function onResume(cb) {
  if (inPlayables()) safe(() => yt().system.onResume(cb));
}

export function isAudioEnabled() {
  if (!inPlayables()) return true;
  return safe(() => yt().system.isAudioEnabled(), true);
}

export function onAudioEnabledChange(cb) {
  if (inPlayables()) safe(() => yt().system.onAudioEnabledChange(cb));
}

export function sendScore(value) {
  if (!inPlayables()) return;
  const v = Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(value)));
  safe(() => yt().engagement.sendScore({ value: v }));
}

/**
 * Shows a rewarded ad. rewardId names the reward type (same id for the same reward, no user data).
 * Resolves true only if the player earned the reward. Outside Playables (local/test) the reward is free.
 */
export function hasRewardedAds() {
  return inPlayables() && !!safe(() => yt().ads && yt().ads.requestRewardedAd, null);
}

export async function showRewardedAd(rewardId) {
  if (!hasRewardedAds()) return true;
  try {
    return (await yt().ads.requestRewardedAd(rewardId)) === true;
  } catch (err) {
    console.warn('[sdk] could not show ad', err);
    return false;
  }
}
