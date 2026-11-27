/**
 * 指针交互（按住打磨 / 拖动上色 / 拖放饰品）
 * ------------------------------------------------------------------
 * 全部使用 Pointer Events，鼠标与触屏一致；坐标统一换算到 1280×720 舞台逻辑坐标。
 * 手感严格对齐原作：按住持续、松开暂停；刷子轨迹连续；饰品必须落在指甲内。
 */
import { GAME_CONFIG } from "../../config/game.config.js";
import { nailPath, NAIL_ORIGIN, FILE_TOOL_ORIGIN } from "../art/art.js";
import { decorSVG } from "../art/decor.js";
import * as state from "./state.js";
import * as audio from "../core/audio.js";
import * as particles from "../core/particles.js";

let stageEl = null;
let polishCanvas = null;
let pctx = null;
let dpr = 1;
let raf = 0;
let lastTs = 0;
let painting = false;
let ghost = null;
let dragCat = null;
let lastPaint = null;
let nail2d = new Path2D(nailPath("almond"));

const W = 1280, H = 720;

export function attach(els) {
  stageEl = els.stage;
  polishCanvas = els.polishCanvas;
  pctx = polishCanvas ? polishCanvas.getContext("2d") : null;
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  stageEl.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  stageEl.addEventListener("contextmenu", e => e.preventDefault());

  state.on("step", s => {
    nail2d = new Path2D(nailPath(state.state.level.shape));
    // 离开「上色」步即停甲油循环音（覆盖涂满即过关时指针仍按住的情景）
    if (s !== state.STEP.POLISH) { clearPaint(); audio.stop("polish"); painting = false; lastPaint = null; }
    // 离开「打磨」步即停锉刀循环音（覆盖按住中自动过关的情景）
    if (s !== state.STEP.FILE) audio.stop("filing");
  });
  state.on("level", () => clearPaint());

  raf = requestAnimationFrame(loop);
}

function resizeCanvas() {
  if (!polishCanvas || !pctx) return;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  polishCanvas.width = Math.round(W * dpr);
  polishCanvas.height = Math.round(H * dpr);
  pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

export function clearPaint() {
  if (pctx) pctx.clearRect(0, 0, W, H);
  painting = false;
  lastPaint = null;
}

/* --------------------------- 坐标换算 --------------------------- */
export function clientToStage(e) {
  const svg = document.getElementById("stage-art");
  if (!svg || !svg.getScreenCTM) return { x: 0, y: 0 };
  const m = svg.getScreenCTM();
  if (!m) return { x: 0, y: 0 };
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}

/** 落点是否在指甲路径内（用 SVG 原生 isPointInFill，任意旋转都准确） */
export function isInsideNail(e) {
  const hit = document.getElementById("nail-hit");
  if (!hit || !hit.isPointInFill || !hit.getScreenCTM) {
    const p = clientToStage(e);
    const l = state.toNailLocal(p.x, p.y);
    return l.x > 12 && l.x < 188 && l.y > 30 && l.y < 410;
  }
  const m = hit.getScreenCTM();
  if (!m) return false;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return hit.isPointInFill(new DOMPoint(p.x, p.y));
}

/* ----------------------------- 上色绘制 ----------------------------- */
function applyNailTransform(c) {
  const o = NAIL_ORIGIN;
  c.translate(o.x + o.cx, o.y + o.cy);
  c.rotate(o.rot * Math.PI / 180);
  c.translate(-o.cx, -o.cy);
}

function paintStroke(x, y, radius, color) {
  if (!pctx) return;
  const p = state.toNailLocal(x, y);
  pctx.save();
  pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  applyNailTransform(pctx);
  pctx.clip(nail2d);
  const g = pctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, radius);
  g.addColorStop(0, color);
  g.addColorStop(0.62, color);
  g.addColorStop(1, color + "00");
  pctx.globalAlpha = 0.62;
  pctx.fillStyle = g;
  pctx.beginPath();
  pctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
  pctx.fill();
  // 珠光高光笔触
  pctx.globalAlpha = 0.22;
  pctx.strokeStyle = "#ffffff";
  pctx.lineWidth = 3;
  pctx.beginPath();
  pctx.moveTo(p.x - radius * 0.5, p.y - radius * 0.28);
  pctx.quadraticCurveTo(p.x, p.y - radius * 0.5, p.x + radius * 0.5, p.y - radius * 0.24);
  pctx.stroke();
  pctx.restore();
}

/* --------------------------- 饰品拖放 --------------------------- */
export function beginDrag(cat, e) {
  dragCat = cat;
  state.selectTray(cat);
  showGhost(cat, e.clientX, e.clientY);
  audio.play("click", false, 0.6);
}

function showGhost(cat, cx, cy) {
  removeGhost();
  ghost = document.createElement("div");
  ghost.className = "drag-ghost";
  ghost.innerHTML = decorSVG(cat, 88, (GAME_CONFIG.decorCategories.find(c => c.id === cat) || {}).tint);
  ghost.style.left = cx + "px";
  ghost.style.top = cy + "px";
  document.body.appendChild(ghost);
}

function moveGhost(e) {
  if (!ghost) return;
  ghost.style.left = e.clientX + "px";
  ghost.style.top = e.clientY + "px";
  const ok = isInsideNail(e);
  ghost.classList.toggle("is-valid", ok);
}

function removeGhost() {
  if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
  ghost = null;
}

/* ------------------------------ 事件 ------------------------------ */
function onDown(e) {
  if (state.state.phase !== state.PHASE.PLAY || state.state.paused) return;
  audio.unlock();
  const step = state.state.step;
  const p = clientToStage(e);

  if (step === state.STEP.FILE) {
    state.setHolding(true);
    audio.startLoop("filing");
    state.emit("guide_action", "file_hold");
    try { stageEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  } else if (step === state.STEP.POLISH) {
    painting = true;
    audio.startLoop("polish");
    doPaint(e, p);
    state.emit("guide_action", "polish_drag");
  } else if (step === state.STEP.DECOR) {
    if (ghost && dragCat) return; // 拖放中，等 pointerup
    const cat = state.state.dragCat || state.state.selectedTray || state.state.level.decor;
    tryPlace(e, cat);
  }
}

function doPaint(e, p) {
  const lv = state.state.level;
  const color = state.state.polishColor || lv.polish;
  if (lastPaint) {
    // 插值补点，快速拖动也不留缝
    const dist = Math.hypot(p.x - lastPaint.x, p.y - lastPaint.y);
    const steps = Math.min(12, Math.max(1, Math.ceil(dist / (lv.brushRadius * 0.5))));
    for (let i = 1; i <= steps; i++) {
      const x = lastPaint.x + (p.x - lastPaint.x) * i / steps;
      const y = lastPaint.y + (p.y - lastPaint.y) * i / steps;
      paintStroke(x, y, lv.brushRadius, color);
      state.paintAt(x, y, lv.brushRadius);
    }
  } else {
    paintStroke(p.x, p.y, lv.brushRadius, color);
    state.paintAt(p.x, p.y, lv.brushRadius);
  }
  lastPaint = p;
  if (Math.random() < 0.3) particles.emit("glitter", p.x, p.y, 2);
  const brush = document.getElementById("brush-tool");
  if (brush) brush.setAttribute("transform", `translate(${p.x - 60},${p.y - 404}) rotate(-24 60 404)`);
}

function onMove(e) {
  if (ghost) { moveGhost(e); return; }
  if (state.state.phase !== state.PHASE.PLAY || state.state.paused) return;
  if (state.state.step === state.STEP.POLISH && painting) {
    doPaint(e, clientToStage(e));
  }
}

function onUp(e) {
  if (state.state.step === state.STEP.FILE && state.state.holding) {
    state.setHolding(false);
    audio.stop("filing");
  }
  if (painting) {
    painting = false;
    lastPaint = null;
    audio.stop("polish");
  }
  if (ghost && dragCat) {
    const cat = dragCat;
    const ok = tryPlace(e, cat);
    removeGhost();
    dragCat = null;
    if (!ok) audio.play("click", false, 0.35);
  }
}

function tryPlace(e, cat) {
  if (state.state.phase !== state.PHASE.PLAY || state.state.step !== state.STEP.DECOR) return false;
  const p = clientToStage(e);
  const inside = isInsideNail(e);
  if (!state.canPlaceJewel(p.x, p.y, inside)) {
    if (!inside) particles.emit("dust", p.x, p.y, 4);
    return false;
  }
  const ok = state.placeJewel(p.x, p.y, cat, inside);
  if (ok) {
    audio.play("place", false, 0.85);
    audio.play("sparkle", false, 0.45);
    particles.emit("sparkle", p.x, p.y, 12);
    state.emit("guide_action", "decor_place");
  }
  return ok;
}

/* --------------------------- 主循环 / 打磨动效 --------------------------- */
function loop(ts) {
  const dt = Math.min(64, lastTs ? ts - lastTs : 16);
  lastTs = ts;
  if (state.state.phase === state.PHASE.PLAY && state.state.step === state.STEP.FILE) {
    state.tick(dt);
    const tool = document.getElementById("file-tool");
    if (tool) {
      const a = state.state.holding ? Math.sin(ts / 62) * 13 : Math.sin(ts / 420) * 2.5;
      const f = FILE_TOOL_ORIGIN;
      tool.setAttribute("transform", `translate(${f.x + a},${f.y - a * 0.7}) rotate(${f.rot + a * 0.12})`);
    }
    if (state.state.holding && Math.random() < 0.55) {
      particles.emit("dust", 640 + (Math.random() - 0.5) * 90, 470 + (Math.random() - 0.5) * 60, GAME_CONFIG.judge.fileDustPerTick);
    }
  }
  raf = requestAnimationFrame(loop);
}

export function destroy() {
  if (raf) cancelAnimationFrame(raf);
  removeGhost();
}

export default { attach, beginDrag, isInsideNail, clientToStage, clearPaint, destroy };
