/**
 * 社媒分享（10 个海外主流平台）
 * ------------------------------------------------------------------
 * 移动端：优先 navigator.share 系统面板（一键）。
 * 桌面端：web 类平台打开官方分享 URL，自动带入游戏链接与文案。
 * card 类（YouTube / TikTok / Instagram）：Canvas 截取当前画面，
 *   叠加昵称、logo、pipygames.com，导出 PNG 分享卡片 + 复制链接。
 * 分享前统一收集可选昵称，生成分裂文案 "@{昵称} invites you to play …"。
 * 每次分享触发 SDK 埋点。
 */
import { GAME_CONFIG } from "../../config/game.config.js";
import { shareInvite, t, IS_ZH } from "./i18n.js";
import * as sdk from "./sdk.js";

const GAME_URL = GAME_CONFIG.meta.gameUrl;
const enc = encodeURIComponent;

const URL_BUILDERS = {
  facebook:  (u, tx) => `https://www.facebook.com/sharer/sharer.php?u=${enc(u)}&quote=${enc(tx)}`,
  x:         (u, tx) => `https://twitter.com/intent/tweet?url=${enc(u)}&text=${enc(tx)}&hashtags=${enc(GAME_CONFIG.meta.shareHashtags.join(","))}`,
  reddit:    (u, tx) => `https://www.reddit.com/submit?url=${enc(u)}&title=${enc(tx)}`,
  whatsapp:  (u, tx) => `https://api.whatsapp.com/send?text=${enc(tx + " " + u)}`,
  telegram:  (u, tx) => `https://t.me/share/url?url=${enc(u)}&text=${enc(tx)}`,
  linkedin:  (u, tx) => `https://www.linkedin.com/sharing/share-offsite/?url=${enc(u)}&summary=${enc(tx)}`,
  discord:   (u, tx) => `https://discord.com/channels/@me?url=${enc(u)}`
};

export function getGameUrl() { return GAME_URL; }

export function buildPayload(nickname) {
  return {
    title: IS_ZH ? GAME_CONFIG.meta.titleZh : GAME_CONFIG.meta.title,
    text: shareInvite(nickname),
    url: GAME_URL
  };
}

export function isMobile() {
  return /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(navigator.userAgent) ||
         (navigator.maxTouchPoints > 1 && window.innerWidth < 900);
}

/** 移动端系统分享；失败返回 false 由调用方回退到平台按钮 */
export async function webShare(payload) {
  if (!navigator.share) return false;
  try {
    await navigator.share({ title: payload.title, text: payload.text, url: payload.url });
    return true;
  } catch (e) { return false; }
}

/** 桌面端：官方分享 URL */
export function openWebShare(platformId, payload) {
  const build = URL_BUILDERS[platformId];
  if (!build) return false;
  const w = 640, h = 560;
  const left = Math.max(0, (screen.width - w) / 2);
  const top = Math.max(0, (screen.height - h) / 2);
  const win = window.open(build(payload.url, payload.text), "_blank",
    `width=${w},height=${h},left=${left},top=${top},noopener,noreferrer`);
  return !!win;
}

export function copyLink(url = GAME_URL) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(url).then(() => true).catch(() => fallbackCopy(url));
  }
  return Promise.resolve(fallbackCopy(url));
}

function fallbackCopy(url) {
  try {
    const ta = document.createElement("textarea");
    ta.value = url;
    ta.style.cssText = "position:fixed;opacity:0;top:0;left:0;";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch (e) { return false; }
}

function loadImage(src) {
  return new Promise(resolve => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = src;
  });
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

/** 把当前舞台的矢量画面截取到 Canvas（不依赖任何第三方库） */
async function captureStage(stageEl, canvas, c) {
  if (!stageEl) return false;
  const svg = stageEl.querySelector("svg");
  if (!svg) return false;
  try {
    const clone = svg.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", String(clone.viewBox.baseVal.width || 1280));
    clone.setAttribute("height", String(clone.viewBox.baseVal.height || 720));
    const str = new XMLSerializer().serializeToString(clone);
    const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(str);
    const im = await loadImage(url);
    if (!im) return false;
    const cw = canvas.width, ch = canvas.height;
    const s = Math.max(cw / (clone.viewBox.baseVal.width || 1280), ch / (clone.viewBox.baseVal.height || 720));
    const dw = 1280 * s, dh = 720 * s;
    c.save();
    c.globalAlpha = 0.92;
    c.drawImage(im, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    c.restore();
    return true;
  } catch (e) { return false; }
}

/**
 * 生成分享卡片 PNG（1200×675），返回 dataURL。
 * 叠加：昵称文案、logo、pipygames.com 网址、玫瑰金画框。
 */
export async function renderShareCard(nickname, stageEl) {
  const W = GAME_CONFIG.share.cardWidth;
  const H = GAME_CONFIG.share.cardHeight;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d");

  // file:// 下加载本地图片会污染 canvas（toDataURL 抛错），改用纯绘制兜底
  const isFile = location.protocol === "file:";

  // 1) 底图：沙龙背景（离线或失败时用渐变兜底）
  const bg = isFile ? null : await loadImage("assets/images/bg-salon.png");
  if (bg) {
    const s = Math.max(W / bg.width, H / bg.height);
    c.drawImage(bg, (W - bg.width * s) / 2, (H - bg.height * s) / 2, bg.width * s, bg.height * s);
  } else {
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#f9e4ec"); g.addColorStop(0.42, "#e7a8c4");
    g.addColorStop(0.75, "#cdb4e8"); g.addColorStop(1, "#b8608c");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) {
      const x = (i * 197) % W, y = (i * 83) % H;
      const r = 26 + (i % 5) * 24;
      const gl = c.createRadialGradient(x, y, 0, x, y, r);
      gl.addColorStop(0, "rgba(255,255,255,.24)"); gl.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = gl; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
  }

  // 2) 截取当前游戏画面
  const captured = await captureStage(stageEl, canvas, c);

  // 若截取失败（例如离线且舞台为空），用海报兜底；file:// 下改为纯绘制
  if (!captured) {
    const poster = isFile ? null : await loadImage("assets/images/og-cover.png");
    if (poster) {
      c.save(); c.globalAlpha = 0.9;
      roundRect(c, 60, 60, W - 120, H - 190, 34); c.clip();
      c.drawImage(poster, 60, 60, W - 120, H - 190);
      c.restore();
    } else {
      c.save();
      c.globalAlpha = .55;
      const pg = c.createLinearGradient(60, 60, W - 60, H - 190);
      pg.addColorStop(0, "#fff6f0"); pg.addColorStop(1, "#e7a8c4");
      c.fillStyle = pg;
      roundRect(c, 60, 60, W - 120, H - 190, 34); c.fill();
      c.restore();
      c.fillStyle = "rgba(123,74,107,.72)";
      c.font = `bold 74px Georgia, serif`;
      c.textAlign = "center";
      c.fillText(GAME_CONFIG.meta.title, W / 2, H / 2 - 40);
    }
  }

  // 3) 底部信息条（渐变 + 玫瑰金描边）
  const barY = H - 168;
  const grad = c.createLinearGradient(0, barY, W, H);
  grad.addColorStop(0, "rgba(74,44,64,.86)");
  grad.addColorStop(1, "rgba(123,74,107,.72)");
  c.fillStyle = grad;
  roundRect(c, 28, barY, W - 56, 140, 28);
  c.fill();
  c.strokeStyle = "rgba(244,220,182,.85)";
  c.lineWidth = 2;
  c.stroke();

  // 4) logo（离线时用纯绘制的玫瑰金圆章）
  const logo = isFile ? null : await loadImage("assets/images/logo.png");
  if (logo) c.drawImage(logo, 56, barY + 22, 96, 96);
  else {
    const mg = c.createLinearGradient(56, barY + 22, 152, barY + 118);
    mg.addColorStop(0, "#fff2d6"); mg.addColorStop(.5, "#d9a37a"); mg.addColorStop(1, "#8d5c3c");
    c.fillStyle = mg;
    c.beginPath(); c.arc(104, barY + 70, 44, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(255,248,244,.9)";
    c.beginPath(); c.arc(104, barY + 70, 34, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#7b4a6b"; c.font = "bold 48px Georgia, serif";
    c.textAlign = "center"; c.fillText("B", 104, barY + 87);
    c.textAlign = "left";
  }

  // 5) 文案（单语言，绝不混排）
  c.textAlign = "left";
  const fontZh = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  const fontEn = 'Georgia,"Times New Roman",serif';
  const font = IS_ZH ? fontZh : fontEn;
  c.fillStyle = "#fff8f4";
  c.textBaseline = "middle";
  c.font = `bold ${IS_ZH ? 34 : 32}px ${font}`;
  c.fillText(shareInvite(nickname), 172, barY + 48, W - 240);

  c.fillStyle = "#f4dcb6";
  c.font = `${IS_ZH ? 22 : 24}px ${font}`;
  c.fillText("PIPYGAMES.COM", 172, barY + 96, W - 240);

  // 6) 玫瑰金细框
  c.strokeStyle = "rgba(217,163,122,.75)";
  c.lineWidth = 3;
  roundRect(c, 14, 14, W - 28, H - 28, 30);
  c.stroke();

  try {
    return canvas.toDataURL("image/png");
  } catch (e) {
    // 极端情况下 canvas 被污染：导出一张纯色合法 PNG，保证流程不崩
    const fallback = document.createElement("canvas");
    fallback.width = W; fallback.height = H;
    const fc = fallback.getContext("2d");
    fc.fillStyle = "#e7a8c4"; fc.fillRect(0, 0, W, H);
    fc.fillStyle = "#fff8f4"; fc.font = "bold 56px Georgia, serif";
    fc.textAlign = "center"; fc.fillText(GAME_CONFIG.meta.title, W / 2, H / 2);
    return fallback.toDataURL("image/png");
  }
}

export function downloadCard(dataUrl, filename = "blush-nail-atelier-share.png") {
  try {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch (e) { return false; }
}

export function trackShare(platform, nickname, method) {
  sdk.trackCustom("share", {
    platform,
    method,
    nickname: nickname || "",
    game: GAME_CONFIG.meta.id,
    lang: IS_ZH ? "zh" : "en"
  });
  sdk.track("share_click", { platform, method });
}

export default {
  getGameUrl, buildPayload, isMobile, webShare, openWebShare, copyLink,
  renderShareCard, downloadCard, trackShare
};
