/**
 * 粒子特效层（星尘 / 粉尘 / 花瓣 / 珠光）
 * ------------------------------------------------------------------
 * 逻辑坐标固定 1280 × 720，随容器 CSS 缩放；所有粒子以曲线路径绘制，
 * 不使用方块 / 多边形占位图形。
 */
let canvas = null;
let ctx = null;
let raf = 0;
const W = 1280, H = 720;
const parts = [];
let dpr = 1;

const TYPES = {
  dust:    { life: 620, size: [2, 5],   vy: [-0.5, -1.6], color: "#fff6ee" },
  sparkle: { life: 900, size: [4, 12],  vy: [-0.4, -1.5], color: "#ffe9b8" },
  petal:   { life: 2100, size: [7, 15], vy: [0.5, 1.3],   color: "#f7c6d9" },
  glitter: { life: 1100, size: [2, 6],  vy: [-0.2, 0.9],  color: "#ffffff" }
};

function rnd(a, b) { return a + Math.random() * (b - a); }

export function init(el) {
  canvas = el;
  ctx = canvas.getContext("2d");
  resize();
  window.addEventListener("resize", resize);
  if (!raf) raf = requestAnimationFrame(frame);
}

export function resize() {
  if (!canvas || !ctx) return;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

export function emit(type, x, y, count = 10) {
  const cfg = TYPES[type] || TYPES.sparkle;
  for (let i = 0; i < count; i++) {
    parts.push({
      type,
      x: x + rnd(-14, 14), y: y + rnd(-14, 14),
      vx: rnd(-1.5, 1.5), vy: rnd(cfg.vy[0], cfg.vy[1]),
      size: rnd(cfg.size[0], cfg.size[1]),
      age: 0, life: cfg.life * rnd(0.7, 1.25),
      spin: rnd(0, Math.PI * 2), spinV: rnd(-0.05, 0.05),
      color: cfg.color,
      alpha: rnd(0.55, 1)
    });
  }
  if (!raf) raf = requestAnimationFrame(frame);
}

export function clear() { parts.length = 0; }

function starPath(c, cx, cy, r) {
  c.beginPath();
  const inner = r * 0.28;
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 4;
    const rr = i % 2 === 0 ? r : inner;
    const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath();
}

function petalPath(c, cx, cy, r, rot) {
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.beginPath();
  c.moveTo(0, -r);
  c.bezierCurveTo(r * 0.9, -r * 0.55, r * 0.75, r * 0.65, 0, r);
  c.bezierCurveTo(-r * 0.75, r * 0.65, -r * 0.9, -r * 0.55, 0, -r);
  c.closePath();
  c.restore();
}

function draw(p) {
  const k = 1 - p.age / p.life;
  ctx.globalAlpha = Math.max(0, k) * p.alpha;
  if (p.type === "petal") {
    ctx.fillStyle = p.color;
    petalPath(ctx, p.x, p.y, p.size, p.spin);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.55)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  } else if (p.type === "dust" || p.type === "glitter") {
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2.2);
    g.addColorStop(0, p.color);
    g.addColorStop(0.45, "rgba(255,240,225,.55)");
    g.addColorStop(1, "rgba(255,240,225,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.shadowColor = "rgba(255,226,170,.9)";
    ctx.shadowBlur = 12;
    ctx.fillStyle = p.color;
    starPath(ctx, p.x, p.y, p.size);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;
}

function frame(ts) {
  if (!ctx) { raf = 0; return; }
  ctx.clearRect(0, 0, W, H);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.age += 16.6;
    if (p.age >= p.life) { parts.splice(i, 1); continue; }
    p.x += p.vx; p.y += p.vy;
    p.vy += p.type === "petal" ? 0.006 : -0.004;
    p.spin += p.spinV;
    draw(p);
  }
  raf = parts.length ? requestAnimationFrame(frame) : 0;
}

export default { init, resize, emit, clear };
