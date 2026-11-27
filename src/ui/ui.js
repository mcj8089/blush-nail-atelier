/**
 * UI 层：开屏 / 首页 / HUD / 三步操作栏 / 揭幕 / 分享 / 引导 / 暂停
 * ------------------------------------------------------------------
 * 所有文字一律走 i18n.t()，同页只渲染一种语言。
 * 所有按钮、面板、图标均为成套「珐琅 + 玫瑰金 + 珠光」材质，无占位线条 UI。
 */
import { GAME_CONFIG } from "../../config/game.config.js";
import { ADS_CONFIG } from "../../config/ads.config.js";
import { LEVELS, LEVEL_COUNT } from "../../config/levels.js";
import { t, IS_ZH, levelLabel, lvlName, chapterName, polishName, categoryName, shapeName } from "../core/i18n.js";
import * as art from "../art/art.js";
import { trayIconSVG, iconSVG, decorSVG } from "../art/decor.js";
import * as state from "../game/state.js";
import * as input from "../game/input.js";
import * as audio from "../core/audio.js";
import * as particles from "../core/particles.js";
import * as sdk from "../core/sdk.js";
import * as share from "../core/share.js";
import * as save from "../core/save.js";

let root, el = {};
let shareOpen = false;
let shareNickname = "";
let guideDismissed = false;
let toastTimer = 0;
let interstitialBusy = false;

const LANG_ATTR = IS_ZH ? "zh-CN" : "en";

/* ============================================================
   骨架
   ============================================================ */
export function initUI(rootEl) {
  root = rootEl;
  document.documentElement.lang = LANG_ATTR;
  root.innerHTML = `
    <div id="app">
      <div id="backdrop"></div>
      <div id="backdrop-veil"></div>
      <div id="stage-wrap">
        <div id="stage">
          <div id="stage-art-layer"></div>
          <canvas id="polish-canvas"></canvas>
          <canvas id="fx-canvas"></canvas>
          <div id="stage-hint"></div>
        </div>
      </div>
      <div id="hud"></div>
      <div id="bottom-bar"></div>
      <div id="guide-layer"></div>
      <div id="overlay-root"></div>
      <div id="toast"></div>
    </div>`;

  ["backdrop", "stage", "stage-art-layer", "polish-canvas", "fx-canvas", "stage-hint",
   "hud", "bottom-bar", "guide-layer", "overlay-root", "toast"].forEach(id => {
    el[id] = document.getElementById(id);
  });

  particles.init(el["fx-canvas"]);
  input.attach({ stage: el.stage, polishCanvas: el["polish-canvas"] });
  bindState();
  bindGlobalKeys();
  showLoading();
}

/* ============================================================
   开屏加载（品牌 + 珠光动画，非静态进度条）
   ============================================================ */
export function showLoading() {
  el["overlay-root"].innerHTML = `
    <div id="loading-screen" class="overlay loading-screen">
      <div class="loading-inner">
        ${art.loaderSVG()}
        <div class="ld-brand">${t("loading_brand")}</div>
        <div class="ld-title">${t("game_title")}</div>
        <div class="ld-orbit"><span></span><span></span><span></span></div>
        <div class="ld-text">${t("loading_text")}</div>
        <div class="ld-tip" id="ld-tip">${t("loading_tip_1")}</div>
      </div>
    </div>`;
  let i = 1;
  const tips = ["loading_tip_1", "loading_tip_2", "loading_tip_3", "loading_tip_4"];
  const timer = setInterval(() => {
    const node = document.getElementById("ld-tip");
    if (node) { node.classList.remove("tip-in"); void node.offsetWidth; node.textContent = t(tips[i % tips.length]); node.classList.add("tip-in"); }
    i++;
  }, 1500);
  el["overlay-root"].dataset.tipTimer = String(timer);
}

export function finishLoading() {
  const timer = Number(el["overlay-root"].dataset.tipTimer || 0);
  if (timer) clearInterval(timer);
  const scr = document.getElementById("loading-screen");
  if (scr) { scr.classList.add("fade-out"); setTimeout(() => showMenu(), 520); }
  else showMenu();
}

/* ============================================================
   域名锁
   ============================================================ */
export function showDomainLock(ms) {
  el["overlay-root"].innerHTML = `
    <div class="overlay domain-lock">
      <div class="glass-panel domain-panel">
        <div class="panel-crest">${iconSVG("lock", 54)}</div>
        <h2>${t("domain_lock_title")}</h2>
        <p>${t("domain_lock_msg")} <b id="domain-secs">${Math.ceil(ms / 1000)}</b> ${t("domain_lock_secs")}</p>
        <div class="domain-brand">${t("loading_brand")}</div>
      </div>
    </div>`;
}
export function updateDomainCountdown(msLeft) {
  const n = document.getElementById("domain-secs");
  if (n) n.textContent = String(Math.ceil(msLeft / 1000));
}

/* ============================================================
   首页
   ============================================================ */
export function showMenu() {
  state.goMenu();
  document.getElementById("app").className = "phase-menu";
  el["backdrop"].style.backgroundImage = "url('assets/images/bg-menu.png')";
  el["stage-art-layer"].innerHTML = "";
  input.clearPaint();
  el.hud.innerHTML = "";
  el["bottom-bar"].innerHTML = "";
  el["stage-hint"].innerHTML = "";
  el["guide-layer"].innerHTML = "";

  const s = save.load();
  const hasProgress = s.level > 1 || s.setsDone > 0;
  const lv = LEVELS[Math.min(LEVEL_COUNT, Math.max(1, s.level)) - 1];
  el["overlay-root"].innerHTML = `
    <div class="overlay menu-screen">
      <div class="menu-card glass-panel">
        <div class="menu-crest">${iconSVG("star", 64)}</div>
        <div class="menu-kicker">${t("loading_brand")}</div>
        <h1 class="menu-title">${t("game_title")}</h1>
        <div class="menu-rule"><i></i><span>✦</span><i></i></div>
        <div class="menu-sub">${t("game_sub")}</div>
        <div class="menu-progress">
          <span>${t("menu_chapter")} ${lv.chapter} · ${chapterName(lv)}</span>
          <span>${levelLabel(lv, LEVEL_COUNT)}</span>
          <span>${t("menu_best")} ${s.totalStars || 0} ★</span>
        </div>
        <div class="menu-actions">
          <button class="btn btn-primary" id="btn-play">${iconSVG("star", 26)}<span>${t(hasProgress ? "menu_continue" : "menu_play")}</span></button>
          ${hasProgress ? `<button class="btn btn-ghost" id="btn-new">${iconSVG("restart", 24)}<span>${t("menu_play")}</span></button>` : ""}
        </div>
        <div class="menu-links">
          <button class="link-btn" id="btn-howto">${t("menu_howto")}</button>
          <button class="link-btn" id="btn-share-menu">${t("menu_share")}</button>
        </div>
      </div>
    </div>`;

  document.getElementById("btn-play").onclick = () => {
    audio.unlock(); audio.play("open", false, 0.8);
    state.startLevel(Math.min(LEVEL_COUNT, Math.max(1, s.level)));
  };
  const bn = document.getElementById("btn-new");
  if (bn) bn.onclick = () => { save.reset(); audio.play("open", false, 0.8); state.startLevel(1); };
  document.getElementById("btn-howto").onclick = showTutorial;
  document.getElementById("btn-share-menu").onclick = () => openShare();
}

/* ============================================================
   HUD / 舞台 / 底部操作栏
   ============================================================ */
export function renderPlay() {
  shareOpen = false;
  document.getElementById("app").className = "phase-play step-" + state.state.step;
  el["backdrop"].style.backgroundImage = "url('assets/images/bg-salon.png')";
  el["overlay-root"].innerHTML = "";
  renderStage();
  renderHUD();
  renderBottomBar();
  renderHint();
  maybeGuide();
}

function renderStage() {
  const s = state.state;
  el["stage-art-layer"].innerHTML = art.stageSVG(s.level, {
    step: s.step,
    progress: s.progress,
    polishColor: s.polishColor,
    jewels: s.jewels
  });
}

function renderHUD() {
  const s = state.state;
  const lv = s.level;
  const stepKey = s.step === state.STEP.FILE ? "step_file" : s.step === state.STEP.POLISH ? "step_polish" : "step_decor";
  const trayCat = GAME_CONFIG.decorCategories.find(c => c.id === lv.decor) || GAME_CONFIG.decorCategories[0];
  el.hud.innerHTML = `
    <div class="hud-left">
      <div class="hud-badge">
        <div class="hud-chapter">${t("menu_chapter")} ${lv.chapter} · ${chapterName(lv)} · ${t(stepKey)}</div>
        <div class="hud-level">${levelLabel(lv, LEVEL_COUNT)}</div>
        <div class="hud-name">${lvlName(lv)}</div>
      </div>
      <div class="hud-specs">
        <span>${shapeName(GAME_CONFIG.shapes.find(x => x.id === lv.shape) || GAME_CONFIG.shapes[0])}</span>
        <span>${polishName(lv)}</span>
        <span>${categoryName(trayCat)}</span>
      </div>
    </div>
    <!-- 顶部中央留给 SVG 三步珍珠指示器（对齐原作构图，不放文字） -->
    <div class="hud-center"></div>
    <div class="hud-right">
      <button class="round-btn ${guideDismissed ? "is-on" : ""}" id="btn-guide" title="${t("guide_button")}">${iconSVG("guide", 30)}</button>
      <button class="round-btn" id="btn-sound" title="">${iconSVG("sound", 30)}</button>
      <button class="round-btn" id="btn-share-hud">${iconSVG("share", 30)}</button>
      <button class="round-btn" id="btn-leave">${iconSVG("home", 30)}</button>
    </div>`;

  document.getElementById("btn-guide").onclick = () => {
    guideDismissed = false;
    state.setGuide(true, ["file_hold", "polish_drag", "decor_place"][state.state.guideStep]);
    renderGuide(["file_hold", "polish_drag", "decor_place"][state.state.guideStep]);
  };
  document.getElementById("btn-sound").onclick = (e) => {
    audio.setMuted(!audio.isMuted());
    e.currentTarget.classList.toggle("is-muted", audio.isMuted());
  };
  document.getElementById("btn-share-hud").onclick = () => openShare();
  document.getElementById("btn-leave").onclick = showPause;
}

function renderHint() {
  const s = state.state;
  const main = s.step === state.STEP.FILE ? t("step_file_hint")
             : s.step === state.STEP.POLISH ? t("step_polish_hint")
             : t("step_decor_hint");
  const sub = s.step === state.STEP.FILE ? t("step_file_sub")
            : s.step === state.STEP.POLISH ? t("step_polish_sub")
            : t("step_decor_sub") + ` · ${s.jewels.length} / ${s.level.decorCount}`;
  el["stage-hint"].innerHTML = `
    <div class="hint-main">${main}</div>
    <div class="hint-sub">${sub}</div>`;
}

function renderBottomBar() {
  const s = state.state;
  if (s.step === state.STEP.FILE) {
    el["bottom-bar"].innerHTML = `<div class="bar-caption">${t("hud_progress")} <b id="bar-pct">0%</b></div>`;
    return;
  }
  if (s.step === state.STEP.POLISH) {
    const palette = buildPalette(s.level);
    el["bottom-bar"].innerHTML = `
      <div class="bar-title">${t("palette_title")}</div>
      <div class="palette-row">
        ${palette.map(c => `<button class="lacquer-chip ${c === s.polishColor ? "is-active" : ""}" data-color="${c}" style="--chip:${c}">
            <span class="chip-glass"></span><span class="chip-shine"></span></button>`).join("")}
      </div>
      <div class="bar-caption">${t("hud_progress")} <b id="bar-pct">${Math.round(s.coverage * 100)}%</b></div>`;
    el["bottom-bar"].querySelectorAll(".lacquer-chip").forEach(b => {
      b.onclick = () => {
        state.setPolishColor(b.dataset.color);
        audio.play("click", false, 0.6);
        el["bottom-bar"].querySelectorAll(".lacquer-chip").forEach(x => x.classList.toggle("is-active", x === b));
        const brush = document.getElementById("brush-tool");
        if (brush) brush.setAttribute("fill", b.dataset.color);
      };
    });
    return;
  }
  // DECOR
  const cats = GAME_CONFIG.decorCategories;
  const can = state.canConfirm();
  el["bottom-bar"].innerHTML = `
    <div class="bar-title">${t("decor_title")}</div>
    <div class="tray-scroll">
      <div class="tray-row">
        ${cats.map(c => `<button class="tray-btn ${s.selectedTray === c.id ? "is-active" : ""} ${c.id === s.level.decor ? "is-target" : ""}"
            data-cat="${c.id}" title="${categoryName(c)}">
            ${trayIconSVG(c, 74, s.selectedTray === c.id)}
            <span class="tray-name">${categoryName(c)}</span>
          </button>`).join("")}
      </div>
    </div>
    <div class="bar-caption">${t("hud_progress")} <b id="bar-pct">${s.jewels.length} / ${s.level.decorCount}</b></div>
    <button class="confirm-btn ${can ? "is-ready" : ""}" id="btn-confirm" ${can ? "" : "disabled"}>
      ${iconSVG("check", 44)}
    </button>`;
  el["bottom-bar"].querySelectorAll(".tray-btn").forEach(b => {
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      audio.unlock();
      input.beginDrag(b.dataset.cat, e);
      el["bottom-bar"].querySelectorAll(".tray-btn").forEach(x => x.classList.toggle("is-active", x === b));
    });
    b.addEventListener("click", () => {
      state.selectTray(b.dataset.cat);
      el["bottom-bar"].querySelectorAll(".tray-btn").forEach(x => x.classList.toggle("is-active", x === b));
    });
  });
  const cb = document.getElementById("btn-confirm");
  if (cb) cb.onclick = () => {
    if (!state.canConfirm()) return;
    audio.play("win", false, 0.7);
    particles.emit("sparkle", 640, 340, 36);
    state.completeStep();
  };
}

function buildPalette(level) {
  const pool = GAME_CONFIG.lacquers.filter(c => c !== level.polish);
  const picks = [];
  const step = Math.max(1, Math.floor(pool.length / 7));
  for (let i = 0; i < 6; i++) picks.push(pool[(level.id * 7 + i * step) % pool.length]);
  const all = [level.polish, ...picks];
  // 固定伪随机顺序，保证同一关色板稳定
  return all.sort((a, b) => ((a.charCodeAt(1) + level.id) % 7) - ((b.charCodeAt(1) + level.id) % 7));
}

/* ============================================================
   引导（精细手形光标，非几何占位）
   ============================================================ */
const GUIDE_HAND = `<svg viewBox="0 0 100 130" class="guide-hand" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="gh-skin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0e4"/><stop offset=".55" stop-color="#ffdcc7"/><stop offset="1" stop-color="#d9a086"/></linearGradient>
    <linearGradient id="gh-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2d6"/><stop offset="1" stop-color="#b98156"/></linearGradient>
  </defs>
  <path d="M38,126 C22,108 16,90 20,72 C23,58 30,50 36,44 L36,22 C36,14 42,9 48,10 C55,11 58,17 57,24 L56,44 C60,40 66,39 70,43 C74,46 75,51 74,56 C79,52 85,53 88,58 C91,63 89,69 86,74 C90,72 95,74 96,80 C98,88 92,102 82,112 C70,124 52,132 38,126 Z"
        fill="url(#gh-skin)" stroke="url(#gh-gold)" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M36,44 L36,24 C36,18 40,14 46,14" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>
  <path d="M56,46 C62,42 68,44 70,48 M74,58 C79,55 84,56 86,60 M86,76 C90,74 94,76 95,80" fill="none" stroke="#c98f78" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>
  <path d="M30,118 C40,124 54,124 66,118" fill="none" stroke="url(#gh-gold)" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="43" cy="30" rx="4" ry="6" fill="#ffffff" opacity=".55"/>
</svg>`;

function maybeGuide() {
  if (save.isGuideDone()) {
    guideDismissed = true;
    const g = document.getElementById("btn-guide");
    if (g) g.classList.add("is-on");
    return;
  }
  const g0 = document.getElementById("btn-guide");
  if (g0) g0.classList.remove("is-on");
  const s = state.state;
  const kind = s.step === state.STEP.FILE ? "file_hold" : s.step === state.STEP.POLISH ? "polish_drag" : "decor_place";
  state.setGuide(true, kind);
  renderGuide(kind);
}

function renderGuide(kind) {
  const text = kind === "file_hold" ? t("guide_hold") : kind === "polish_drag" ? t("guide_drag") : t("guide_place");
  const cls = kind === "file_hold" ? "g-hold" : kind === "polish_drag" ? "g-drag" : "g-place";
  el["guide-layer"].innerHTML = `
    <div class="guide-wrap ${cls}" id="guide-wrap">
      <div class="guide-ripple"></div>
      <div class="guide-cursor">${GUIDE_HAND}</div>
      <div class="guide-bubble">${text}</div>
      <button class="guide-skip" id="guide-skip">${t("guide_skip")}</button>
    </div>`;
  document.getElementById("guide-skip").onclick = () => {
    save.setGuideDone(true);
    guideDismissed = true;
    state.setGuide(false);
    el["guide-layer"].innerHTML = "";
    const g = document.getElementById("btn-guide");
    if (g) g.classList.add("is-on");
  };
  guideDismissed = false;
}

function onGuideAction(kind) {
  const wrap = document.getElementById("guide-wrap");
  if (!wrap) return;
  wrap.classList.add("is-done");
  setTimeout(() => { if (wrap.parentNode) wrap.parentNode.innerHTML = ""; }, 460);
  showToast(t("guide_done"), 900);
}

/* ============================================================
   揭幕 / 通关
   ============================================================ */
export function showReveal(data) {
  document.getElementById("app").className = "phase-reveal";
  el["backdrop"].style.backgroundImage = "url('assets/images/bg-reveal.png')";
  el["stage-art-layer"].innerHTML = art.revealSVG(state.state.level, { polishColor: state.state.polishColor });
  el.hud.innerHTML = "";
  el["bottom-bar"].innerHTML = "";
  el["stage-hint"].innerHTML = "";
  el["guide-layer"].innerHTML = "";
  input.clearPaint();
  audio.play("win", false, 0.9);
  particles.emit("petal", 640, 120, 26);
  particles.emit("sparkle", 640, 330, 34);

  const praise = data.stars >= 3 ? t("reveal_awesome") : data.stars === 2 ? t("reveal_great") : t("reveal_good");
  const stars = Array.from({ length: 3 }, (_, i) => `<span class="star ${i < Math.min(3, data.stars) ? "is-lit" : ""}">${iconSVG("star", 46)}</span>`).join("");
  el["overlay-root"].innerHTML = `
    <div class="overlay reveal-screen" id="reveal-screen">
      <div class="reveal-praise">${praise}</div>
      ${data.flawless ? `<div class="reveal-flawless">${t("reveal_flawless")}</div>` : ""}
      <div class="reveal-stars">${stars}</div>
      <div class="reveal-meta">
        <span>${lvlName(data.level)}</span>
        <span>${t("reveal_stars")} ${data.stars}</span>
      </div>
      <div class="reveal-actions">
        <button class="btn btn-ghost btn-sm" id="btn-double">${iconSVG("gift", 24)}<span>${t("reveal_double")}</span></button>
        <button class="btn btn-ghost btn-sm" id="btn-reveal-share">${iconSVG("share", 24)}<span>${t("menu_share")}</span></button>
      </div>
      <button class="reveal-tap" id="reveal-tap">${t("reveal_tap")}</button>
    </div>`;

  document.getElementById("btn-double").onclick = async (e) => {
    const ok = await sdk.showRewarded("doubleStars");
    if (ok && state.doubleStars()) {
      e.currentTarget.classList.add("is-done");
      e.currentTarget.querySelector("span").textContent = t("reveal_doubled");
      showToast(t("reveal_doubled"));
      audio.play("sparkle", false, 0.9);
    }
  };
  document.getElementById("btn-reveal-share").onclick = () => openShare();
  document.getElementById("reveal-tap").onclick = advanceLevel;
  document.getElementById("reveal-screen").onclick = (e) => { if (e.target.id === "reveal-screen") advanceLevel(); };
}

let advanceLock = false;
async function advanceLevel() {
  if (advanceLock || interstitialBusy) return;
  advanceLock = true;
  try {
    const n = ADS_CONFIG.placements.stageClear.everyN || 4;
    if (ADS_CONFIG.placements.stageClear.enabled && state.state.levelId % n === 0) {
      interstitialBusy = true;
      await sdk.showInterstitial("stageClear", { level: state.state.levelId });
      interstitialBusy = false;
    }
    state.nextLevel();
  } finally { advanceLock = false; }
}

export function showComplete() {
  document.getElementById("app").className = "phase-complete";
  el["backdrop"].style.backgroundImage = "url('assets/images/bg-reveal.png')";
  el["stage-art-layer"].innerHTML = art.revealSVG(LEVELS[LEVEL_COUNT - 1], {});
  el.hud.innerHTML = "";
  el["bottom-bar"].innerHTML = "";
  el["stage-hint"].innerHTML = "";
  el["overlay-root"].innerHTML = `
    <div class="overlay">
      <div class="glass-panel complete-panel">
        <div class="panel-crest">${iconSVG("star", 68)}</div>
        <h1>${t("complete_title")}</h1>
        <p>${t("complete_msg")}</p>
        <div class="complete-score">${save.load().totalStars} ★</div>
        <div class="menu-actions">
          <button class="btn btn-primary" id="btn-replay">${iconSVG("restart", 26)}<span>${t("complete_replay")}</span></button>
          <button class="btn btn-ghost" id="btn-complete-share">${iconSVG("share", 26)}<span>${t("complete_share")}</span></button>
        </div>
      </div>
    </div>`;
  document.getElementById("btn-replay").onclick = () => { save.reset(); state.startLevel(1); };
  document.getElementById("btn-complete-share").onclick = () => openShare();
  particles.emit("petal", 640, 100, 40);
  audio.play("win", false, 1);
}

/* ============================================================
   暂停 / 教程 / Toast
   ============================================================ */
export function showPause() {
  state.state.paused = true;
  audio.stopAll();
  el["overlay-root"].insertAdjacentHTML("beforeend", `
    <div class="overlay pause-screen" id="pause-screen">
      <div class="glass-panel pause-panel">
        <div class="panel-crest">${iconSVG("guide", 52)}</div>
        <h2>${t("pause_title")}</h2>
        <button class="btn btn-primary" id="btn-resume">${iconSVG("check", 24)}<span>${t("pause_resume")}</span></button>
        <button class="btn btn-ghost" id="btn-restart">${iconSVG("restart", 24)}<span>${t("pause_restart")}</span></button>
        <button class="btn btn-ghost" id="btn-menu">${iconSVG("home", 24)}<span>${t("pause_menu")}</span></button>
      </div>
    </div>`);
  document.getElementById("btn-resume").onclick = () => {
    state.state.paused = false;
    const p = document.getElementById("pause-screen"); if (p) p.remove();
  };
  document.getElementById("btn-restart").onclick = () => { state.state.paused = false; state.restartLevel(); };
  document.getElementById("btn-menu").onclick = () => { state.state.paused = false; showMenu(); };
}

export function showTutorial() {
  el["overlay-root"].insertAdjacentHTML("beforeend", `
    <div class="overlay tutorial-screen" id="tutorial-screen">
      <div class="glass-panel tutorial-panel">
        <div class="panel-crest">${iconSVG("guide", 56)}</div>
        <h2>${t("tutor_title")}</h2>
        <ol><li>${t("tutor_1")}</li><li>${t("tutor_2")}</li><li>${t("tutor_3")}</li></ol>
        <button class="btn btn-primary" id="btn-tutor-ok">${iconSVG("check", 24)}<span>${t("tutor_ok")}</span></button>
      </div>
    </div>`);
  document.getElementById("btn-tutor-ok").onclick = () => { const p = document.getElementById("tutorial-screen"); if (p) p.remove(); };
}

export function showToast(text, ms = 1500) {
  clearTimeout(toastTimer);
  el.toast.textContent = text;
  el.toast.classList.add("is-on");
  toastTimer = setTimeout(() => el.toast.classList.remove("is-on"), ms);
}

/* ============================================================
   分享面板（展开收起动画 + 10 平台 + 卡片）
   ============================================================ */
export function openShare() {
  if (shareOpen) return;
  shareOpen = true;
  audio.play("open", false, 0.7);
  const mobile = share.isMobile();
  const plats = GAME_CONFIG.share.platforms;
  el["overlay-root"].insertAdjacentHTML("beforeend", `
    <div class="share-backdrop" id="share-backdrop"></div>
    <div class="share-sheet glass-panel" id="share-sheet">
      <button class="share-close" id="share-close">${iconSVG("close", 26)}</button>
      <div class="share-handle"></div>
      <h2>${t("share_title")}</h2>
      <div class="share-sub">${t("share_sub")}</div>
      <label class="share-field">
        <span>${t("share_nickname")}</span>
        <input id="share-nick" type="text" maxlength="20" placeholder="${t("share_placeholder")}" value="${escapeAttr(shareNickname)}" />
      </label>
      <div class="share-preview" id="share-preview">${share.buildPayload(shareNickname).text}</div>
      ${mobile ? `<button class="btn btn-primary share-native" id="btn-native">${iconSVG("share", 26)}<span>${t("share_mobile")}</span></button>` : ""}
      <div class="share-grid">
        ${plats.map((p, i) => `<button class="share-plat ${p.type === "card" ? "is-card" : ""}" data-id="${p.id}" data-type="${p.type}" style="--i:${i}">
            <span class="plat-icon">${iconSVG(p.type === "card" ? "link" : "share", 26)}</span>
            <span class="plat-name">${p.label}</span>
          </button>`).join("")}
      </div>
      <div class="share-note">${t("share_note")}</div>
      <button class="link-btn share-copy" id="btn-copy">${iconSVG("link", 22)} ${t("share_copy")}</button>
    </div>`);

  const sheet = document.getElementById("share-sheet");
  requestAnimationFrame(() => sheet.classList.add("is-open"));
  const close = () => {
    sheet.classList.remove("is-open");
    shareOpen = false;
    setTimeout(() => {
      const s = document.getElementById("share-sheet"); if (s) s.remove();
      const b = document.getElementById("share-backdrop"); if (b) b.remove();
    }, 320);
  };
  document.getElementById("share-close").onclick = close;
  document.getElementById("share-backdrop").onclick = close;

  const nick = document.getElementById("share-nick");
  nick.oninput = () => {
    shareNickname = nick.value;
    document.getElementById("share-preview").textContent = share.buildPayload(shareNickname).text;
  };

  const native = document.getElementById("btn-native");
  if (native) native.onclick = async () => {
    const payload = share.buildPayload(shareNickname);
    const ok = await share.webShare(payload);
    if (ok) { share.trackShare("native", shareNickname, "web_share"); showToast(t("share_copied")); }
    else showToast(t("share_copy"));
  };

  document.querySelectorAll(".share-plat").forEach(b => {
    b.onclick = async () => {
      const id = b.dataset.id, type = b.dataset.type;
      const payload = share.buildPayload(shareNickname);
      if (type === "card") {
        showToast(t("share_card"));
        const dataUrl = await share.renderShareCard(shareNickname, el.stage);
        share.downloadCard(dataUrl, `blush-nail-atelier-${id}.png`);
        await share.copyLink(payload.url);
        share.trackShare(id, shareNickname, "card");
        showToast(t("share_card_hint"), 2200);
      } else {
        if (id === "discord") await share.copyLink(payload.url);
        const ok = share.openWebShare(id, payload);
        if (!ok) await share.copyLink(payload.url);
        share.trackShare(id, shareNickname, "web");
        showToast(id === "discord" ? t("share_copied") : t("share_open"));
      }
    };
  });

  document.getElementById("btn-copy").onclick = async () => {
    await share.copyLink();
    share.trackShare("copy_link", shareNickname, "copy");
    showToast(t("share_copied"));
  };
}

function escapeAttr(s) { return String(s || "").replace(/["&<>]/g, c => ({ '"': "&quot;", "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])); }

/* ============================================================
   状态订阅
   ============================================================ */
function bindState() {
  state.on("phase", p => {
    if (p === state.PHASE.PLAY) renderPlay();
    else if (p === state.PHASE.REVEAL) { /* showReveal 由 reveal 事件驱动 */ }
    else if (p === state.PHASE.COMPLETE) showComplete();
  });
  state.on("level", () => { /* renderPlay 会统一处理 */ });
  state.on("step", () => { if (state.state.phase === state.PHASE.PLAY) { renderPlay(); } });
  state.on("progress", p => {
    const vial = document.getElementById("progress-vial");
    if (vial) vial.outerHTML = art.progressVial(p, state.state.step !== state.STEP.DECOR);
    const pct = document.getElementById("bar-pct");
    if (pct) {
      if (state.state.step === state.STEP.DECOR) pct.textContent = `${state.state.jewels.length} / ${state.state.level.decorCount}`;
      else pct.textContent = `${Math.round(p * 100)}%`;
    }
    if (state.state.step === state.STEP.DECOR) {
      const cb = document.getElementById("btn-confirm");
      if (cb) { const can = state.canConfirm(); cb.disabled = !can; cb.classList.toggle("is-ready", can); }
      renderHint();
    }
  });
  state.on("coverage", c => {
    const pct = document.getElementById("bar-pct");
    if (pct) pct.textContent = `${Math.round(c * 100)}%`;
  });
  state.on("jewel", () => { if (state.state.phase === state.PHASE.PLAY) renderStage(); });
  state.on("reveal", showReveal);
  state.on("guide_action", onGuideAction);
  state.on("stars_doubled", () => { particles.emit("sparkle", 640, 240, 28); });
}

function bindGlobalKeys() {
  window.addEventListener("keydown", e => {
    if (e.key === "Escape" && state.state.phase === state.PHASE.PLAY && !state.state.paused) showPause();
    if (e.key === "Enter" && state.state.phase === state.PHASE.REVEAL) advanceLevel();
  });
  window.addEventListener("bna:pause-request", () => {
    if (state.state.phase === state.PHASE.PLAY && !state.state.paused) showPause();
  });
}

export default { initUI, finishLoading, showMenu, showDomainLock, updateDomainCountdown, openShare, showToast };
