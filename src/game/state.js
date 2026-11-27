/**
 * 核心状态机 & 判定规则（严格对齐参考原作）
 * ------------------------------------------------------------------
 * 循环：FILE → POLISH → DECOR → REVEAL → 下一关（共 50 关）
 *   FILE   : TAP AND HOLD 按住累积，松开暂停、不回退；进度 >= 1 过关
 *            （右侧竖直水晶管等价原作进度条）
 *   POLISH : 选色 + 拖动刷子，覆盖率 >= 0.90 自动过关（选错色只降星级，不阻塞）
 *   DECOR  : 底部托盘选类目 → 拖放到指甲内 → 放满 N 枚 → 绿勾确认
 *   REVEAL : 整手展示 + Awesome! + TAP TO CONTINUE
 * 判定阈值全部集中在 config/game.config.js，逻辑不写死数值。
 */
import { GAME_CONFIG } from "../../config/game.config.js";
import { LEVELS, LEVEL_COUNT, getLevel } from "../../config/levels.js";
import { NAIL_ORIGIN, nailPath } from "../art/art.js";
import * as save from "../core/save.js";
import * as sdk from "../core/sdk.js";

export const PHASE = { LOADING: "loading", MENU: "menu", PLAY: "play", REVEAL: "reveal", COMPLETE: "complete" };
export const STEP = { FILE: "file", POLISH: "polish", DECOR: "decor" };

const J = GAME_CONFIG.judge;

/* ----------------------------- 事件总线 ----------------------------- */
const listeners = new Map();
export function on(evt, fn) {
  if (!listeners.has(evt)) listeners.set(evt, []);
  listeners.get(evt).push(fn);
  return () => off(evt, fn);
}
export function off(evt, fn) {
  const a = listeners.get(evt) || [];
  const i = a.indexOf(fn);
  if (i >= 0) a.splice(i, 1);
}
export function emit(evt, data) {
  (listeners.get(evt) || []).slice().forEach(fn => { try { fn(data); } catch (e) { console.warn("[BNA] listener", evt, e); } });
}

/* ------------------------------- 状态 ------------------------------- */
export const state = {
  phase: PHASE.LOADING,
  levelId: 1,
  level: getLevel(1),
  step: STEP.FILE,
  progress: 0,
  holding: false,
  fileSegments: 0,
  polishColor: null,
  coverage: 0,
  painted: new Set(),
  gridTotal: 0,
  jewels: [],
  selectedTray: null,
  dragCat: null,
  accuracy: 0,
  stars: 0,
  totalStars: 0,
  guideActive: false,
  guideStep: 0,
  paused: false,
  doubled: false
};

/* 指甲网格（覆盖率判定） */
let gridCtx = null;
let nailPath2D = null;
let gridPoints = [];

function buildGrid(level) {
  const c = document.createElement("canvas");
  c.width = 200; c.height = 420;
  gridCtx = c.getContext("2d");
  nailPath2D = new Path2D(nailPath(level.shape));
  gridPoints = [];
  const cols = J.polishGridCols, rows = J.polishGridRows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = (col + 0.5) * (200 / cols);
      const y = (r + 0.5) * (420 / rows);
      if (gridCtx.isPointInPath(nailPath2D, x, y)) gridPoints.push(`${col},${r},${x.toFixed(1)},${y.toFixed(1)}`);
    }
  }
  state.gridTotal = gridPoints.length;
}

/* 舞台坐标 → 指甲局部坐标（与 art.js 的 rotate 变换严格互逆） */
export function toNailLocal(x, y) {
  const o = NAIL_ORIGIN;
  const rad = -o.rot * Math.PI / 180;
  const px = x - o.x, py = y - o.y;
  const dx = px - o.cx, dy = py - o.cy;
  return {
    x: o.cx + dx * Math.cos(rad) - dy * Math.sin(rad),
    y: o.cy + dx * Math.sin(rad) + dy * Math.cos(rad)
  };
}

/* ----------------------------- 流程控制 ----------------------------- */
export function init() {
  const s = save.load();
  state.totalStars = s.totalStars || 0;
  state.levelId = Math.max(1, Math.min(LEVEL_COUNT, s.level || 1));
  state.level = getLevel(state.levelId);
  emit("init", state);
}

export function setPhase(phase) {
  state.phase = phase;
  emit("phase", phase);
}

export function startLevel(id) {
  state.levelId = Math.max(1, Math.min(LEVEL_COUNT, id));
  state.level = getLevel(state.levelId);
  state.step = STEP.FILE;
  state.progress = 0;
  state.holding = false;
  state.fileSegments = 0;
  state.polishColor = state.level.polish;
  state.coverage = 0;
  state.painted = new Set();
  state.jewels = [];
  state.selectedTray = null;
  state.dragCat = null;
  state.accuracy = 0;
  state.stars = 0;
  state.doubled = false;
  state.guideStep = 0;
  buildGrid(state.level);
  setPhase(PHASE.PLAY);
  emit("level", state.level);
  emit("step", state.step);
  sdk.trackLevelStart(state.levelId);
  sdk.trackCustom("set_start", { level: state.levelId, shape: state.level.shape, decor: state.level.decor });
  return state.level;
}

export function restartLevel() { return startLevel(state.levelId); }

/* ------------------------------ 打磨 ------------------------------ */
export function setHolding(v) {
  if (state.step !== STEP.FILE || state.paused) return;
  if (v && !state.holding) {
    state.fileSegments += 1;
    emit("file_start");
  }
  if (!v && state.holding) emit("file_stop");
  state.holding = !!v;
}

/** 每帧推进（dt 毫秒）；只有按住时累积，松开暂停、不回退 */
export function tick(dt) {
  if (state.phase !== PHASE.PLAY || state.step !== STEP.FILE || state.paused || !state.holding) return;
  const before = state.progress;
  state.progress = Math.min(1, state.progress + dt / state.level.fileMs);
  if (state.progress !== before) emit("progress", state.progress);
  if (state.progress >= J.fileProgressMax) completeStep();
}

/* ------------------------------ 上色 ------------------------------ */
export function setPolishColor(color) {
  state.polishColor = color;
  emit("polish_color", color);
}

/** 在 (x,y) 舞台坐标处涂一笔，返回覆盖率 */
export function paintAt(x, y, radius = J.polishBrushRadius) {
  if (state.phase !== PHASE.PLAY || state.step !== STEP.POLISH || state.paused) return state.coverage;
  const p = toNailLocal(x, y);
  let changed = false;
  gridPoints.forEach(g => {
    const [col, r, gx, gy] = g.split(",");
    const dx = Number(gx) - p.x, dy = Number(gy) - p.y;
    if (dx * dx + dy * dy <= radius * radius) {
      const key = `${col},${r}`;
      if (!state.painted.has(key)) { state.painted.add(key); changed = true; }
    }
  });
  if (changed) {
    state.coverage = state.gridTotal ? state.painted.size / state.gridTotal : 0;
    emit("coverage", state.coverage);
    if (state.coverage >= J.polishCoverageTarget) completeStep();
  }
  return state.coverage;
}

/* ------------------------------ 镶饰 ------------------------------ */
export function selectTray(catId) {
  state.selectedTray = catId;
  state.dragCat = catId;
  emit("tray", catId);
}

/** 落点判定：必须在指甲内、与已放饰品保持最小间距、数量未超限 */
export function canPlaceJewel(x, y, insideNail) {
  if (state.phase !== PHASE.PLAY || state.step !== STEP.DECOR) return false;
  if (J.decorInsideNailOnly && !insideNail) return false;
  if (state.jewels.length >= state.level.decorCount) return false;
  return state.jewels.every(j => Math.hypot(j.x - x, j.y - y) >= J.decorMinSpacing);
}

export function placeJewel(x, y, catId, insideNail) {
  if (!canPlaceJewel(x, y, insideNail)) return false;
  const jewel = {
    id: "j" + Date.now() + Math.floor(Math.random() * 1000),
    cat: catId || state.dragCat || state.level.decor,
    x, y,
    size: 62 + Math.round(Math.random() * 16)
  };
  state.jewels.push(jewel);
  emit("jewel", jewel);
  emit("progress", state.jewels.length / state.level.decorCount);
  return true;
}

export function canConfirm() {
  return state.step === STEP.DECOR && state.jewels.length >= state.level.decorCount;
}

/* --------------------------- 步骤推进 / 结算 --------------------------- */
export function completeStep() {
  if (state.guideActive) { state.guideActive = false; emit("guide_done"); }
  if (state.step === STEP.FILE) {
    state.step = STEP.POLISH;
    state.progress = 0;
    emit("step", state.step);
    emit("progress", 0);
    sdk.trackCustom("step_clear", { level: state.levelId, step: "file" });
  } else if (state.step === STEP.POLISH) {
    state.step = STEP.DECOR;
    state.progress = 0;
    emit("step", state.step);
    emit("progress", 0);
    sdk.trackCustom("step_clear", { level: state.levelId, step: "polish", coverage: Number(state.coverage.toFixed(3)) });
  } else if (state.step === STEP.DECOR) {
    finishLevel();
  }
}

/** 结算：准确度 → 星级 → 存档 → 埋点 → 揭幕 */
export function finishLevel() {
  const lv = state.level;
  const colorMatch = state.polishColor === lv.polish ? 1 : 0.55;
  const themeHits = state.jewels.filter(j => j.cat === lv.decor).length;
  const themeRatio = state.jewels.length ? themeHits / state.jewels.length : 0;
  const centerScore = state.jewels.length
    ? state.jewels.reduce((a, j) => {
        const p = toNailLocal(j.x, j.y);
        return a + (1 - Math.min(1, Math.hypot(p.x - 100, p.y - 210) / 210));
      }, 0) / state.jewels.length
    : 0;
  const placement = themeRatio * 0.65 + centerScore * 0.35;
  const fileScore = Math.max(0.55, 1 - Math.max(0, state.fileSegments - 1) * 0.11);

  state.accuracy = colorMatch * 0.34 + placement * 0.33 + fileScore * 0.33;
  const [t1, t2, t3] = J.starThresholds;
  state.stars = state.accuracy >= t3 ? 3 : state.accuracy >= t2 ? 2 : state.accuracy >= t1 ? 1 : 1;

  save.recordClear(state.levelId, state.stars, state.accuracy);
  sdk.trackLevelWin(state.levelId, { stars: state.stars, accuracy: Number(state.accuracy.toFixed(3)) });
  sdk.onLevelCleared();
  sdk.cloudSave("bna_progress", { level: state.levelId, stars: state.stars });
  state.totalStars = save.load().totalStars;

  setPhase(PHASE.REVEAL);
  emit("reveal", {
    level: lv, stars: state.stars, accuracy: state.accuracy,
    flawless: state.accuracy >= t3
  });
}

export function doubleStars() {
  if (state.doubled) return false;
  state.doubled = true;
  state.stars = Math.min(6, state.stars * 2);
  save.recordClear(state.levelId, state.stars, state.accuracy);
  sdk.trackCustom("ad_double_stars", { level: state.levelId, stars: state.stars });
  emit("stars_doubled", state.stars);
  return true;
}

export function nextLevel() {
  if (state.levelId >= LEVEL_COUNT) {
    setPhase(PHASE.COMPLETE);
    emit("complete", { totalStars: state.totalStars });
    sdk.trackCustom("campaign_complete", { totalStars: state.totalStars });
    return null;
  }
  return startLevel(state.levelId + 1);
}

export function goMenu() { setPhase(PHASE.MENU); }

/* ------------------------------- 引导 ------------------------------- */
export function setGuide(active, stepName) {
  state.guideActive = !!active;
  const map = { file_hold: 0, polish_drag: 1, decor_place: 2 };
  state.guideStep = map[stepName] != null ? map[stepName] : state.guideStep;
  emit("guide", { active: state.guideActive, step: state.guideStep });
}

export default {
  PHASE, STEP, state, on, off, emit, init, setPhase, startLevel, restartLevel,
  setHolding, tick, setPolishColor, paintAt, selectTray, canPlaceJewel,
  placeJewel, canConfirm, completeStep, finishLevel, doubleStars, nextLevel,
  goMenu, setGuide, toNailLocal, LEVEL_COUNT
};
