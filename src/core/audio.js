/**
 * 音频：轻量 HTMLAudio 池 + 循环音效（打磨 / 上色）
 * ------------------------------------------------------------------
 * 所有文件来自 assets/audio/（本地素材挑选 + AI 合成，无任何原作抓取）。
 * 音量、文件映射集中在 config/game.config.js 的 audio 段。
 */
import { GAME_CONFIG } from "../../config/game.config.js";

const CFG = GAME_CONFIG.audio;
const pool = {};
let muted = false;
let unlocked = false;

export function init() {
  if (!CFG.enabled) return;
  Object.entries(CFG.files).forEach(([id, src]) => {
    const a = new Audio(src);
    a.preload = "auto";
    a.volume = (CFG.master || 1) * (CFG.sfx || 1);
    pool[id] = a;
  });
}

/** 首次用户交互时解锁（移动端自动播放策略） */
export function unlock() {
  if (unlocked || !CFG.enabled) return;
  unlocked = true;
  Object.values(pool).forEach(a => { try { a.load(); } catch (e) { /* ignore */ } });
}

export function play(id, loop = false, volume = 1) {
  if (!CFG.enabled || muted) return null;
  const a = pool[id];
  if (!a) return null;
  try {
    if (loop && a.loop) return a; // 已在循环播放
    a.loop = loop;
    a.volume = Math.max(0, Math.min(1, (CFG.master || 1) * (CFG.sfx || 1) * volume));
    a.currentTime = 0;
    const p = a.play();
    if (p && p.catch) p.catch(() => {});
    return a;
  } catch (e) { return null; }
}

/** 循环音效：文件较短时用 setInterval 续播，保证按住期间连续 */
export function startLoop(id) {
  const a = play(id, true, 0.55);
  return a;
}

export function stop(id) {
  const a = pool[id];
  if (!a) return;
  try { a.pause(); a.currentTime = 0; a.loop = false; } catch (e) { /* ignore */ }
}

export function stopAll() { Object.keys(pool).forEach(stop); }
export function setMuted(v) { muted = !!v; if (muted) stopAll(); }
export function isMuted() { return muted; }

export default { init, unlock, play, startLoop, stop, stopAll, setMuted, isMuted };
