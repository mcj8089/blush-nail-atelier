/**
 * SDK 封装（线上 pipysdk.min.js 优先，本地 src/sdk/gamesdk.js 兜底）
 * ------------------------------------------------------------------
 * 负责：初始化、域名锁、广告、埋点、存档透传、反调试暂停。
 * 域名锁永远由本模块按 config/domains.config.js 独立执行一遍，
 * 即使线上 SDK 加载失败也保证「非白名单域名 → 加载完成 3 秒后跳转」。
 */
import { DOMAIN_CONFIG } from "../../config/domains.config.js";
import { ADS_CONFIG } from "../../config/ads.config.js";

let sdk = null;
let locked = false;

export function init() {
  // 线上托管 SDK 与本地源码版都把「完整实例」挂在 window.GameSDK
  // （线上脚本后加载会覆盖本地实例）；window.PipyGames 只是快捷 API，仅在缺少完整实例时兜底。
  const full = window.GameSDK;
  const quick = window.PipyGames;
  sdk = (full && full.ads && typeof full.track === "function") ? full
      : (quick && quick.ads ? quick : (full || quick || null));
  if (sdk && typeof sdk.init === "function") {
    try { sdk.init({ domain: DOMAIN_CONFIG, ads: ADS_CONFIG }); }
    catch (e) { console.warn("[BNA] SDK.init 降级:", e); }
  }
  if (sdk && sdk.protect && typeof sdk.protect.onPauseRequest === "function") {
    try { sdk.protect.onPauseRequest(() => window.dispatchEvent(new CustomEvent("bna:pause-request"))); }
    catch (e) { /* ignore */ }
  }
  return sdk;
}

export function getSDK() { return sdk; }

function isAllowedHost() {
  const proto = location.protocol;
  if (proto === "file:" && DOMAIN_CONFIG.allowFileProtocol) return true;
  const host = String(location.hostname || "").toLowerCase().replace(/\.$/, "");
  return (DOMAIN_CONFIG.allowedHosts || []).some(p => {
    const pat = String(p).toLowerCase();
    return host === pat || host.endsWith("." + pat);
  });
}

/**
 * 域名校验。cb: { onLock(ms), onTick(msLeft), onRedirect(url) }
 * 返回 true 表示已锁定（调用方应展示遮罩并停止交互）。
 */
export function guardDomain(cb = {}) {
  if (!DOMAIN_CONFIG.enabled) return false;
  if (isAllowedHost()) {
    // 白名单内仍交给 SDK 做 iframe / 调试器保护
    if (sdk && sdk.protect && typeof sdk.protect.guardDomain === "function") {
      try { sdk.protect.guardDomain(cb); } catch (e) { /* ignore */ }
    }
    return false;
  }
  locked = true;
  const delay = DOMAIN_CONFIG.redirectDelayMs || 3000;
  if (cb.onLock) cb.onLock(delay);
  const start = Date.now();
  const timer = setInterval(() => {
    const left = Math.max(0, delay - (Date.now() - start));
    if (cb.onTick) cb.onTick(left);
    if (left <= 0) {
      clearInterval(timer);
      if (cb.onRedirect) cb.onRedirect(DOMAIN_CONFIG.redirectUrl);
      try { location.replace(DOMAIN_CONFIG.redirectUrl); } catch (e) { location.href = DOMAIN_CONFIG.redirectUrl; }
    }
  }, 200);
  return true;
}

export function isLocked() { return locked; }

/* ------------------------------- 埋点 ------------------------------- */
export function track(event, payload = {}) {
  try { if (sdk && typeof sdk.track === "function") sdk.track(event, payload); } catch (e) { /* ignore */ }
}
export function trackCustom(name, payload = {}) {
  try { if (sdk && typeof sdk.trackCustom === "function") sdk.trackCustom(name, payload); } catch (e) { /* ignore */ }
}
export function trackLevelStart(level) { track("start", { level, set: level }); }
export function trackLevelWin(level, payload = {}) { track("win", { level, set: level, ...payload }); }

/* ------------------------------- 广告 ------------------------------- */
export function canShow(name) {
  try { return !!(sdk && sdk.ads && sdk.ads.canShow && sdk.ads.canShow(name)); }
  catch (e) { return false; }
}

/** 激励视频：SDK 关闭 / 未加载 / 超时 / 返回 false 时降级为 true，绝不阻塞奖励发放 */
export async function showRewarded(name) {
  if (!sdk || !sdk.ads || typeof sdk.ads.showRewarded !== "function") return true;
  try {
    const r = await Promise.race([
      sdk.ads.showRewarded(name),
      new Promise(res => setTimeout(() => res(false), 9000))
    ]);
    return r !== false;
  } catch (e) { return true; }
}

/** 插屏：失败或超时静默降级，不阻塞关卡推进 */
export async function showInterstitial(name, ctx = {}) {
  if (!sdk || !sdk.ads || typeof sdk.ads.showInterstitial !== "function") return false;
  try {
    return await Promise.race([
      sdk.ads.showInterstitial(name, ctx),
      new Promise(res => setTimeout(() => res(false), 3500))
    ]);
  } catch (e) { return false; }
}

export function onAdStart(fn) { try { if (sdk && sdk.ads) sdk.ads.onAdStart = fn; } catch (e) { /* ignore */ } }
export function onAdEnd(fn) { try { if (sdk && sdk.ads) sdk.ads.onAdEnd = fn; } catch (e) { /* ignore */ } }
export function onLevelCleared() { try { if (sdk && sdk.ads && sdk.ads.onLevelCleared) sdk.ads.onLevelCleared(); } catch (e) { /* ignore */ } }

/* ---------------------------- SDK 存档透传 ---------------------------- */
export function cloudSave(key, value) {
  try {
    if (sdk && sdk.save && typeof sdk.save.set === "function") return sdk.save.set(key, value);
  } catch (e) { /* ignore */ }
  return null;
}
export function cloudLoad(key) {
  try {
    if (sdk && sdk.save && typeof sdk.save.get === "function") return sdk.save.get(key);
  } catch (e) { /* ignore */ }
  return null;
}

export default {
  init, getSDK, guardDomain, isLocked, track, trackCustom, trackLevelStart, trackLevelWin,
  canShow, showRewarded, showInterstitial, onAdStart, onAdEnd, onLevelCleared, cloudSave, cloudLoad
};
