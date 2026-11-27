/**
 * BLUSH NAIL ATELIER · 启动入口
 * ------------------------------------------------------------------
 * 顺序：SDK 初始化 → 音频 / 存档 / 状态机 → UI → 资源预载 → 域名锁 → 开屏结束。
 * 域名锁按需求「加载完成后再等 3 秒跳转」，因此放在预载之后执行。
 */
import { GAME_CONFIG } from "../config/game.config.js";
import * as sdk from "./core/sdk.js";
import * as audio from "./core/audio.js";
import * as state from "./game/state.js";
import * as ui from "./ui/ui.js";
import * as input from "./game/input.js";
import * as share from "./core/share.js";

const ROOT = document.getElementById("app-root");

/** 等待线上托管 SDK（离线时由 src/sdk/gamesdk.js 兜底，不阻塞游戏） */
function waitHostedSDK(ms = 1400) {
  // 线上 SDK 只在生产 https 注入；本地调试直接走本地源码版，不浪费等待时间
  if (location.protocol !== "https:" || window.__pipySdkOffline) return Promise.resolve(false);
  return new Promise(resolve => {
    const start = Date.now();
    const timer = setInterval(() => {
      if (window.PipyGames || Date.now() - start >= ms) {
        clearInterval(timer);
        resolve(!!window.PipyGames);
      }
    }, 60);
  });
}

/** 预载背景 / 海报 / 音效，返回 Promise（全部失败也不阻塞） */
function preloadAssets() {
  const imgs = [
    "assets/images/bg-salon.png",
    "assets/images/bg-menu.png",
    "assets/images/bg-reveal.png",
    "assets/images/og-cover.png",
    "assets/images/logo.png"
  ];
  const jobs = imgs.map(src => new Promise(resolve => {
    const im = new Image();
    im.onload = im.onerror = () => resolve();
    im.src = src;
  }));
  return Promise.all(jobs);
}

async function boot() {
  // 1) 本地 SDK / 配置 / 音频先就绪
  audio.init();
  state.init();
  ui.initUI(ROOT);

  // 自动化验收 / GIF 录制钩子（只读状态 + 受控推进，不改变玩法规则）
  window.__BNA = { state, sdk, ui, input, audio, share, config: GAME_CONFIG };

  // 2) 等线上 SDK（最多 1.4s），然后统一 init（域名锁配置由 domains.config.js 注入）
  await waitHostedSDK();
  sdk.init();
  sdk.track("load", { game: GAME_CONFIG.meta.id, version: GAME_CONFIG.meta.version, lang: GAME_CONFIG.lang });
  sdk.trackCustom("game_load", { sets: 50, lang: GAME_CONFIG.lang });

  // 3) 资源加载完成后再判定域名（非白名单：显示遮罩 → 3 秒后跳转）
  await Promise.race([preloadAssets(), new Promise(r => setTimeout(r, 2200))]);

  const locked = sdk.guardDomain({
    onLock: (ms) => ui.showDomainLock(ms),
    onTick: (ms) => ui.updateDomainCountdown(ms),
    onRedirect: (url) => sdk.trackCustom("domain_redirect", { to: url })
  });

  if (locked) {
    // 游戏内容与开屏照常呈现，3 秒后由 SDK 封装跳转
    return;
  }

  // 4) 开屏动画收尾 → 首页
  setTimeout(() => ui.finishLoading(), 620);
  window.addEventListener("pointerdown", () => audio.unlock(), { once: true });
  window.addEventListener("keydown", () => audio.unlock(), { once: true });
}

boot().catch(err => {
  console.error("[BNA] boot failed", err);
  try { ui.finishLoading(); } catch (e) { /* ignore */ }
});
