/**
 * 本地存档（localStorage + 内存兜底，file:// 双击也可玩）
 * ------------------------------------------------------------------
 * SDK 存档能力由 core/sdk.js 透传；这里保存纯游戏进度。
 */
import { GAME_CONFIG } from "../../config/game.config.js";

const KEY = GAME_CONFIG.save.key;
const DEFAULT = {
  version: GAME_CONFIG.save.version,
  level: 1,
  stars: {},          // { [levelId]: 1..3 }
  totalStars: 0,
  bestAccuracy: 0,
  guideDone: false,
  setsDone: 0
};

let memory = null;

function clone(o) { return JSON.parse(JSON.stringify(o)); }

export function load() {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      memory = Object.assign(clone(DEFAULT), parsed);
      memory.stars = parsed.stars || {};
      return memory;
    }
  } catch (e) { /* file:// / 隐私模式下降级为内存存档 */ }
  memory = clone(DEFAULT);
  return memory;
}

export function save(patch) {
  const s = load();
  Object.assign(s, patch || {});
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
  return s;
}

export function recordClear(levelId, stars, accuracy) {
  const s = load();
  const prev = s.stars[levelId] || 0;
  s.stars[levelId] = Math.max(prev, stars);
  s.totalStars = Object.values(s.stars).reduce((a, b) => a + b, 0);
  s.bestAccuracy = Math.max(s.bestAccuracy || 0, accuracy || 0);
  s.level = Math.max(s.level, Math.min(levelId + 1, 50));
  s.setsDone = Object.keys(s.stars).length;
  return save({});
}

export function isGuideDone() { return !!load().guideDone; }
export function setGuideDone(v) { return save({ guideDone: !!v }); }

export function reset() {
  memory = clone(DEFAULT);
  try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  return memory;
}

export default { load, save, recordClear, isGuideDone, setGuideDone, reset };
