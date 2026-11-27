/**
 * 主舞台矢量美术（全新重构，绝不临摹参考图造型）
 * ------------------------------------------------------------------
 * 坐标系：viewBox 0 0 1280 720（固定横屏）。所有层共用此逻辑坐标。
 *   · 特写手指：从画面上方斜入，指甲居中偏上，甲尖朝下
 *   · 水晶进度管：右侧竖直，功能等价于原作进度条
 *   · 顶部三步珍珠圆点：贯穿打磨 / 上色 / 镶饰
 *   · 工具：贝母玫瑰金锉刀、水晶甲油刷（均为曲线造型）
 *   · 揭幕：扇形展开的整手，五甲同款
 * 所有角色 / 道具 / 饰品均由贝塞尔曲线 + 多层渐变 + 光影滤镜绘制。
 */
import { GAME_CONFIG } from "../../config/game.config.js";
import { decorSVG } from "./decor.js";

export const VB_W = 1280;
export const VB_H = 720;

/* 特写手指组的变换（canvas 上色层与命中判定共用）
   斜向入画，让顶部中央留给三步珍珠指示器，构图节奏对齐原作 */
export const NAIL_ORIGIN = { x: 540, y: 110, rot: -22, cx: 100, cy: 210 };
/* 贝母锉刀的基准位姿（input.js 的按住抖动动画共用） */
export const FILE_TOOL_ORIGIN = { x: 820, y: 50, rot: 8 };

/** 颜色明度调整 */
export function shade(hex, amt) {
  const h = String(hex || "#e7a8c4").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (amt >= 0) { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
  else { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
  return "#" + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
}

/* ============================================================
   6 种甲型：局部坐标 200 × 420，全部有机曲线
   ============================================================ */
export const NAIL_PATHS = {
  almond:    "M24,74 C24,20 176,20 176,74 C179,150 181,250 172,318 C164,383 128,414 100,416 C72,414 36,383 28,318 C19,250 21,150 24,74 Z",
  stiletto:  "M22,70 C22,18 178,18 178,70 C181,160 177,270 160,340 C145,396 108,420 100,420 C92,420 55,396 40,340 C23,270 19,160 22,70 Z",
  coffin:    "M20,68 C20,18 180,18 180,68 C183,150 184,240 182,302 C181,352 170,388 148,404 L52,404 C30,388 19,352 18,302 C16,240 17,150 20,68 Z",
  oval:      "M26,72 C26,22 174,22 174,72 C178,160 178,270 160,340 C145,398 118,418 100,418 C82,418 55,398 40,340 C22,270 22,160 26,72 Z",
  squoval:   "M22,64 C22,24 178,24 178,64 C180,150 180,240 178,310 C177,368 152,400 100,402 C48,400 23,368 22,310 C20,240 20,150 22,64 Z",
  ballerina: "M26,70 C26,20 174,20 174,70 C178,160 179,250 178,320 C177,362 165,390 142,406 L58,406 C35,390 23,362 22,320 C21,250 22,160 26,70 Z"
};
export function nailPath(shape) { return NAIL_PATHS[shape] || NAIL_PATHS.almond; }

/* 手指轮廓（局部 200 宽，从 -240 延伸到 440） */
const FINGER_PATH =
  "M14,-240 C10,-140 8,-40 14,66 C17,140 16,240 22,318 C27,382 58,430 100,432 " +
  "C142,430 173,382 178,318 C184,240 183,140 186,66 C192,-40 190,-140 186,-240 Z";

/* ============================================================
   主舞台 defs（动态甲油色）
   ============================================================ */
export function stageDefs(level, opts = {}) {
  const polish = opts.polishColor || level.polish;
  const accent = level.accent || GAME_CONFIG.palette.rose;
  const isOld = opts.step === "file";
  const main = isOld ? "#4c4652" : polish;
  return `
  <defs>
    <linearGradient id="bna-skin" x1="0" y1="0" x2="1" y2=".35">
      <stop offset="0" stop-color="#f6cbb4"/><stop offset=".18" stop-color="#ffe6d6"/>
      <stop offset=".46" stop-color="#ffeede"/><stop offset=".74" stop-color="#f8cdb6"/>
      <stop offset="1" stop-color="#dca289"/>
    </linearGradient>
    <linearGradient id="bna-skin-side" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#c98f78" stop-opacity=".55"/>
      <stop offset=".35" stop-color="#c98f78" stop-opacity="0"/>
      <stop offset=".7" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="1" stop-color="#b97c6c" stop-opacity=".5"/>
    </linearGradient>
    <linearGradient id="bna-lacquer" x1=".1" y1="0" x2=".9" y2="1">
      <stop offset="0" stop-color="${shade(main, 0.52)}"/>
      <stop offset=".28" stop-color="${shade(main, 0.24)}"/>
      <stop offset=".58" stop-color="${main}"/>
      <stop offset=".84" stop-color="${shade(main, -0.18)}"/>
      <stop offset="1" stop-color="${shade(main, -0.34)}"/>
    </linearGradient>
    <!-- 揭幕甲面板用：饱和度更高、避免顶部过白发虚 -->
    <linearGradient id="bna-lacquer2" x1=".2" y1="0" x2=".8" y2="1">
      <stop offset="0" stop-color="${shade(main, 0.3)}"/>
      <stop offset=".38" stop-color="${shade(main, 0.1)}"/>
      <stop offset=".68" stop-color="${main}"/>
      <stop offset="1" stop-color="${shade(main, -0.22)}"/>
    </linearGradient>
    <linearGradient id="bna-sheen" x1="0" y1="0" x2="1" y2=".6">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".82"/>
      <stop offset=".42" stop-color="#ffffff" stop-opacity=".12"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="bna-metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff2d6"/><stop offset=".25" stop-color="#e6c398"/>
      <stop offset=".5" stop-color="#b98156"/><stop offset=".72" stop-color="#f4d9ac"/>
      <stop offset="1" stop-color="#8d5c3c"/>
    </linearGradient>
    <radialGradient id="bna-pearl" cx=".32" cy=".26" r=".8">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#fff7f1"/>
      <stop offset=".75" stop-color="#eed9df"/><stop offset="1" stop-color="#c9a6b8"/>
    </radialGradient>
    <linearGradient id="bna-mother" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fffaf4"/><stop offset=".22" stop-color="#f3e2e8"/>
      <stop offset=".45" stop-color="#d9e3ec"/><stop offset=".62" stop-color="#f7ead9"/>
      <stop offset=".82" stop-color="#e6d3e4"/><stop offset="1" stop-color="#c9aebc"/>
    </linearGradient>
    <linearGradient id="bna-glass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".72"/>
      <stop offset=".25" stop-color="#ffffff" stop-opacity=".12"/>
      <stop offset=".72" stop-color="#ffffff" stop-opacity=".06"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity=".6"/>
    </linearGradient>
    <linearGradient id="bna-liquid" x1="0" y1="0" x2=".4" y2="1">
      <stop offset="0" stop-color="${shade(accent, 0.5)}"/>
      <stop offset=".5" stop-color="${accent}"/>
      <stop offset="1" stop-color="${shade(accent, -0.3)}"/>
    </linearGradient>
    <radialGradient id="bna-halo" cx=".5" cy=".42" r=".62">
      <stop offset="0" stop-color="#fff8f2" stop-opacity=".75"/>
      <stop offset=".55" stop-color="#ffdcea" stop-opacity=".22"/>
      <stop offset="1" stop-color="#ffdcea" stop-opacity="0"/>
    </radialGradient>
    <!-- 真实肤色：手指横向渐变（受光面偏左上，两侧收暗） -->
    <linearGradient id="bna-skin-f" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#d19072"/>
      <stop offset=".15" stop-color="#f0bf9f"/>
      <stop offset=".42" stop-color="#ffeadb"/>
      <stop offset=".6" stop-color="#fff3e9"/>
      <stop offset=".86" stop-color="#eab091"/>
      <stop offset="1" stop-color="#c07a5e"/>
    </linearGradient>
    <!-- 掌背：中央受光、四周收暗的径向渐变 -->
    <radialGradient id="bna-skin-p" cx=".45" cy=".26" r=".95">
      <stop offset="0" stop-color="#ffeadb"/>
      <stop offset=".45" stop-color="#fbd9c2"/>
      <stop offset=".78" stop-color="#eeb295"/>
      <stop offset="1" stop-color="#cf9073"/>
    </radialGradient>
    <!-- 指缝/关节环境光遮蔽 -->
    <radialGradient id="bna-ao" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#7a4433" stop-opacity=".4"/>
      <stop offset=".65" stop-color="#7a4433" stop-opacity=".14"/>
      <stop offset="1" stop-color="#7a4433" stop-opacity="0"/>
    </radialGradient>
    <filter id="bna-soft" x="-40%" y="-30%" width="180%" height="170%">
      <feDropShadow dx="6" dy="14" stdDeviation="14" flood-color="#7b4a6b" flood-opacity=".32"/>
    </filter>
    <filter id="bna-glow" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="7" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="bna-tool-shadow" x="-40%" y="-30%" width="190%" height="170%">
      <feDropShadow dx="8" dy="12" stdDeviation="9" flood-color="#5d2f4b" flood-opacity=".36"/>
    </filter>
    <filter id="bna-jewel-sh" x="-80%" y="-80%" width="260%" height="260%">
      <feDropShadow dx="0" dy="1.6" stdDeviation="1.6" flood-color="#5d2f4b" flood-opacity=".6"/>
    </filter>
  </defs>`;
}

/* ============================================================
   画面装饰：柔光、四角卷草、顶部绸带、珍珠链
   ============================================================ */
export function frameArt() {
  const corner = (x, y, sx, sy) => `<g transform="translate(${x},${y}) scale(${sx},${sy})">
    <path d="M0,0 C42,4 76,18 92,52 C66,44 44,48 30,68 C36,38 24,16 0,0 Z" fill="url(#bna-metal)" fill-opacity=".55"/>
    <path d="M4,8 C36,16 60,28 72,50" fill="none" stroke="#fff3dc" stroke-opacity=".7" stroke-width="2"/>
    <path d="M18,72 C26,52 44,40 68,38" fill="none" stroke="url(#bna-metal)" stroke-width="3" stroke-linecap="round"/>
    <path d="M12,20 C8,28 12,36 20,36 C28,36 32,28 26,22 C22,18 16,17 12,20 Z" fill="url(#bna-pearl)"/>
  </g>`;
  return `
  <g pointer-events="none">
    <ellipse cx="640" cy="330" rx="470" ry="360" fill="url(#bna-halo)"/>
    <path d="M0,0 L1280,0 L1280,72 C980,44 300,44 0,72 Z" fill="#7b4a6b" fill-opacity=".14"/>
    <path d="M0,720 L1280,720 L1280,646 C980,674 300,674 0,646 Z" fill="#7b4a6b" fill-opacity=".14"/>
    ${corner(24, 26, 1, 1)}${corner(1256, 26, -1, 1)}
    ${corner(24, 694, 1, -1)}${corner(1256, 694, -1, -1)}
    <path d="M60,96 C220,112 420,104 560,88" fill="none" stroke="#ffffff" stroke-opacity=".25" stroke-width="2"/>
    <path d="M720,88 C880,104 1060,112 1220,96" fill="none" stroke="#ffffff" stroke-opacity=".25" stroke-width="2"/>
  </g>`;
}

/* ============================================================
   顶部三步珍珠指示器（对应原作三个圆点）
   ============================================================ */
export function stepDots(step) {
  const order = GAME_CONFIG.steps.order;
  const idx = Math.max(0, order.indexOf(step));
  const dot = (i) => {
    const x = 640 + (i - 1) * 52;
    const on = i === idx, done = i < idx;
    return `<g transform="translate(${x},46)">
      ${on ? `<circle cx="0" cy="0" r="21" fill="#fff6e8" opacity=".45" filter="url(#bna-glow)"/>` : ""}
      <circle cx="0" cy="0" r="${on ? 15 : 12}" fill="url(#bna-pearl)" stroke="url(#bna-metal)" stroke-width="${on ? 3.2 : 2}"/>
      ${done ? `<path d="M-6,0 C-2,4 1,7 6,-5" fill="none" stroke="#b8608c" stroke-width="3" stroke-linecap="round"/>` : ""}
      <ellipse cx="-4" cy="-5" rx="4.2" ry="2.8" fill="#ffffff" opacity=".8"/>
      ${on ? `<circle cx="0" cy="0" r="21" fill="none" stroke="#d9a37a" stroke-width="1.6" stroke-dasharray="3 5"/>` : ""}
    </g>`;
  };
  return `<g id="step-dots" pointer-events="none">${[0, 1, 2].map(dot).join("")}</g>`;
}

/* ============================================================
   右侧竖直水晶进度管（功能等价于原作进度条）
   ============================================================ */
export function progressVial(progress = 0, visible = true) {
  const p = Math.max(0, Math.min(1, progress));
  const top = 608 - 462 * p;
  const body = "M1188,132 C1184,132 1180,142 1180,156 L1180,594 C1180,616 1190,626 1206,626 C1222,626 1232,616 1232,594 L1232,156 C1232,142 1228,132 1224,132 Z";
  return `<g id="progress-vial" opacity="${visible ? 1 : 0.35}" pointer-events="none">
    <defs><clipPath id="bna-vial-clip"><path d="${body}"/></clipPath></defs>
    <path d="${body}" fill="url(#bna-glass)" opacity=".55"/>
    <g clip-path="url(#bna-vial-clip)">
      <path d="M1178,${top} C1192,${top - 7} 1206,${top + 7} 1220,${top} C1228,${top - 4} 1234,${top} 1236,${top} L1236,632 L1178,632 Z" fill="url(#bna-liquid)" opacity=".92"/>
      <path d="M1178,${top} C1192,${top - 8} 1208,${top + 8} 1236,${top}" fill="none" stroke="#ffffff" stroke-opacity=".75" stroke-width="2.4"/>
    </g>
    <path d="${body}" fill="none" stroke="url(#bna-metal)" stroke-width="4"/>
    <path d="M1190,150 L1190,590" fill="none" stroke="#ffffff" stroke-opacity=".62" stroke-width="3" stroke-linecap="round"/>
    ${[190, 280, 370, 460, 550].map(y => `<path d="M1220,${y} L1230,${y}" stroke="#fff3dc" stroke-opacity=".5" stroke-width="2"/>`).join("")}
    <path d="M1182,126 C1182,110 1192,102 1206,102 C1220,102 1230,110 1230,126 Z" fill="url(#bna-metal)"/>
    <ellipse cx="1206" cy="104" rx="13" ry="6" fill="url(#bna-pearl)"/>
    <path d="M1180,632 C1180,644 1190,650 1206,650 C1222,650 1232,644 1232,632 Z" fill="url(#bna-metal)"/>
  </g>`;
}

/* ============================================================
   特写手指 + 指甲
   ============================================================ */
export function fingerArt(level, opts = {}) {
  const step = opts.step || "file";
  const d = nailPath(level.shape);
  const o = NAIL_ORIGIN;
  const polish = opts.polishColor || level.polish;
  return `<g id="finger-group" transform="translate(${o.x},${o.y}) rotate(${o.rot} ${o.cx} ${o.cy})">
    <path d="${FINGER_PATH}" fill="url(#bna-skin)" filter="url(#bna-soft)"/>
    <path d="${FINGER_PATH}" fill="url(#bna-skin-side)"/>
    <path d="M30,-220 C24,-100 26,10 34,92" fill="none" stroke="#ffffff" stroke-opacity=".46" stroke-width="9" stroke-linecap="round"/>
    <path d="M172,-220 C178,-100 176,10 168,92" fill="none" stroke="#b77967" stroke-opacity=".3" stroke-width="8" stroke-linecap="round"/>
    <path d="M18,72 C42,48 76,42 100,42 C124,42 158,48 182,72 C176,88 150,96 100,96 C50,96 24,88 18,72 Z" fill="#e8b49c" opacity=".62"/>
    <path d="M22,70 C46,50 76,45 100,45 C124,45 154,50 178,70" fill="none" stroke="#ffffff" stroke-opacity=".58" stroke-width="3" stroke-linecap="round"/>

    <!-- 珍珠戒指（新增的珠宝工坊细节） -->
    <g transform="translate(0,-64)">
      <path d="M12,26 C12,10 52,2 100,2 C148,2 188,10 188,26 C188,42 148,50 100,50 C52,50 12,42 12,26 Z" fill="none" stroke="url(#bna-metal)" stroke-width="11"/>
      <path d="M100,-10 C88,-10 80,-2 80,8 C80,18 88,24 100,24 C112,24 120,18 120,8 C120,-2 112,-10 100,-10 Z" fill="url(#bna-pearl)" stroke="url(#bna-metal)" stroke-width="3"/>
      <ellipse cx="94" cy="1" rx="5" ry="3" fill="#ffffff" opacity=".85"/>
    </g>

    <!-- 指甲 -->
    <g id="nail-group">
      <path id="nail-base" d="${d}" fill="url(#bna-lacquer)" stroke="url(#bna-metal)" stroke-width="3"/>
      <path d="M40,86 C58,66 82,60 100,60 C118,60 142,66 160,86 C142,102 118,108 100,108 C82,108 58,102 40,86 Z" fill="#ffffff" opacity=".2"/>
      <path d="M34,96 C30,170 34,260 52,330 C64,372 82,394 100,400 C74,388 52,350 42,296 C32,230 30,150 34,96 Z" fill="url(#bna-sheen)" opacity=".72"/>
      <path d="M166,96 C172,170 168,260 150,330 C138,372 120,394 100,400 C128,388 150,350 160,296 C170,230 172,150 166,96 Z" fill="#ffffff" opacity=".14"/>
      <path d="${d}" fill="none" stroke="#ffffff" stroke-opacity=".5" stroke-width="2"/>
      <path id="nail-hit" d="${d}" fill="transparent" stroke="none"/>
    </g>

    ${step === "file" ? `
      <g id="old-polish-marks" opacity=".55">
        <path d="M46,140 C70,126 130,126 154,140" fill="none" stroke="#1f1c26" stroke-opacity=".45" stroke-width="9" stroke-linecap="round"/>
        <path d="M40,206 C68,194 132,194 160,206" fill="none" stroke="#1f1c26" stroke-opacity=".35" stroke-width="7" stroke-linecap="round"/>
        <path d="M48,272 C72,262 128,262 152,272" fill="none" stroke="#ffffff" stroke-opacity=".12" stroke-width="5" stroke-linecap="round"/>
      </g>` : ""}
  </g>`;
}

/* ============================================================
   工具：贝母玫瑰金锉刀 / 水晶甲油刷
   ============================================================ */
export function fileArt() {
  return `<g id="file-tool" transform="translate(${FILE_TOOL_ORIGIN.x},${FILE_TOOL_ORIGIN.y}) rotate(${FILE_TOOL_ORIGIN.rot})" filter="url(#bna-tool-shadow)">
    <path d="M52,4 C92,10 126,52 140,124 C158,222 128,400 74,556 C60,586 24,580 20,548 C56,410 72,258 56,152 C44,70 30,26 52,4 Z" fill="url(#bna-mother)" stroke="url(#bna-metal)" stroke-width="7"/>
    <path d="M52,18 C82,32 108,68 120,132 C136,224 110,388 66,534 C56,556 38,554 34,538 C66,400 82,250 66,150 C54,78 44,40 52,18 Z" fill="url(#bna-sheen)" opacity=".62"/>
    <path d="M40,60 C64,124 76,236 58,366" fill="none" stroke="#b98c9a" stroke-opacity=".45" stroke-width="3"/>
    <path d="M92,74 C118,158 118,282 92,404" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="3"/>
    <path d="M28,536 C36,566 62,574 74,548" fill="none" stroke="url(#bna-metal)" stroke-width="9" stroke-linecap="round"/>
    <path d="M42,516 C52,504 66,508 70,520 C74,532 62,542 52,536 C46,532 42,526 42,516 Z" fill="url(#bna-pearl)" stroke="url(#bna-metal)" stroke-width="3"/>
  </g>`;
}

export function brushArt(color) {
  return `<g id="brush-tool" transform="translate(792,150) rotate(-24)" filter="url(#bna-tool-shadow)">
    <path d="M30,0 C46,-8 74,-8 90,0 L94,34 C94,48 84,56 60,56 C36,56 26,48 26,34 Z" fill="url(#bna-metal)"/>
    <path d="M34,52 C34,68 42,78 42,96 L42,300 C42,320 78,320 78,300 L78,96 C78,78 86,68 86,52 Z" fill="url(#bna-glass)" stroke="url(#bna-metal)" stroke-width="4"/>
    <path d="M46,80 L46,286" fill="none" stroke="#ffffff" stroke-opacity=".65" stroke-width="4" stroke-linecap="round"/>
    <path d="M42,150 C42,200 78,200 78,150 C78,190 42,196 42,240 C42,262 78,262 78,240 C78,278 42,270 42,300 C60,310 78,302 78,300" fill="none" stroke="${color}" stroke-opacity=".55" stroke-width="12"/>
    <path d="M42,300 C42,332 34,372 46,404 C52,420 68,420 74,404 C86,372 78,332 78,300 C66,312 54,312 42,300 Z" fill="${color}" stroke="url(#bna-metal)" stroke-width="3"/>
    <path d="M52,316 C48,346 48,376 56,398" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
  </g>`;
}

/** 把一个饰品作为嵌套 SVG 放进舞台（自带 defs，id 不冲突） */
export function placedJewel(catId, x, y, size = 72, tint) {
  const svg = decorSVG(catId, size, tint);
  return svg.replace("<svg ", `<svg class="placed-jewel" x="${x - size / 2}" y="${y - size / 2}" `);
}

/* ============================================================
   揭幕：卡通纤纤玉指（全矢量手绘）
   · 指甲与甲油共用同一局部坐标系（中心 + 旋转角完全一致），
     从根本上杜绝「甲油错位」问题。
   · 肤色走粉瓷玉指质感渐变，五指纤细、扇形展开展示美甲。
   ============================================================ */

/* 单根手指：从掌基 base 到指尖 tip 的锥形 + 圆润指尖 */
function fingerBody(bx, by, tx, ty, bw, tw) {
  const dx = tx - bx, dy = ty - by;
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L;          // 沿手指方向
  const nx = -uy, ny = ux;                 // 法线
  const hb = bw / 2, ht = tw / 2;
  const b1x = bx + nx * hb, b1y = by + ny * hb;
  const b2x = bx - nx * hb, b2y = by - ny * hb;
  const t1x = tx + nx * ht, t1y = ty + ny * ht;
  const t2x = tx - nx * ht, t2y = ty - ny * ht;
  return `M${b1x.toFixed(1)},${b1y.toFixed(1)} `
       + `L${t1x.toFixed(1)},${t1y.toFixed(1)} `
       + `Q${(tx + nx * ht * 2.6).toFixed(1)},${(ty + ny * ht * 2.6).toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)} `
       + `Q${(tx - nx * ht * 2.6).toFixed(1)},${(ty - ny * ht * 2.6).toFixed(1)} ${t2x.toFixed(1)},${t2y.toFixed(1)} `
       + `L${b2x.toFixed(1)},${b2y.toFixed(1)} Z`;
}

/* 单片指甲：自然甲床 + 本关甲油 + 高光条 + 同款珠宝 + 星芒
   自然甲床与甲油板共用同一 nailD / 中心 / 旋转角 => 永远对齐 */
function cartoonNail(cx, cy, alpha, w, h, level) {
  const jw = Math.max(9, w * 0.5);
  const decorId = level.decor || "pearls";
  const T = `translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${alpha.toFixed(1)})`;
  const nailD  = `M0,${-h * 0.5} C${w * 0.5},${-h * 0.32} ${w * 0.5},${h * 0.46} 0,${h * 0.5} C${-w * 0.5},${h * 0.46} ${-w * 0.5},${-h * 0.32} 0,${-h * 0.5} Z`;
  const plateD = `M0,${-h * 0.5} C${w * 0.54},${-h * 0.34} ${w * 0.54},${h * 0.5} 0,${h * 0.58} C${-w * 0.54},${h * 0.5} ${-w * 0.54},${-h * 0.34} 0,${-h * 0.5} Z`;
  return `
  <g transform="${T}">
    <path d="${nailD}" fill="#f6ddcf" opacity=".92"/>
    <path d="${nailD}" fill="none" stroke="#d3a594" stroke-width="1" opacity=".55"/>
    <path d="${plateD}" fill="url(#bna-lacquer2)" opacity=".97"/>
    <path d="${plateD}" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="1.2"/>
    <path d="M${-w * 0.18},${-h * 0.3} C${-w * 0.26},${-h * 0.04} ${-w * 0.24},${h * 0.2} ${-w * 0.14},${h * 0.34}" fill="none" stroke="#ffffff" stroke-opacity=".5" stroke-width="${Math.max(1.5, w * 0.1)}" stroke-linecap="round"/>
    <g filter="url(#bna-jewel-sh)">${decorSVG(decorId, jw, level.accent).replace("<svg ", `<svg x="${-jw / 2}" y="${-jw / 2 + h * 0.04}" `)}</g>
    <path d="M${w * 0.24},${-h * 0.36} L${w * 0.3},${-h * 0.24} L${w * 0.42},${-h * 0.18} L${w * 0.3},${-h * 0.12} L${w * 0.24},${h * 0.02} L${w * 0.18},${-h * 0.12} L${w * 0.06},${-h * 0.18} L${w * 0.18},${-h * 0.24} Z" fill="#ffffff" opacity=".85"/>
  </g>`;
}

export function revealHandArt(level) {
  /* 五指：base(掌基) / tip(指尖) / 掌基宽 bw / 指尖宽 tw / 甲长 len */
  const F = [
    { b: [560, 556], t: [430, 402], bw: 50, tw: 27, len: 50 }, // 拇指
    { b: [588, 512], t: [548, 250], bw: 54, tw: 28, len: 56 }, // 食指
    { b: [640, 500], t: [650, 212], bw: 60, tw: 30, len: 62 }, // 中指
    { b: [694, 512], t: [742, 248], bw: 56, tw: 28, len: 58 }, // 无名指
    { b: [752, 540], t: [838, 336], bw: 44, tw: 22, len: 46 }  // 尾指
  ];
  const nails = F.map(g => {
    const dx = g.t[0] - g.b[0], dy = g.t[1] - g.b[1];
    const L = Math.hypot(dx, dy) || 1;
    // 指甲自由缘精确落在指尖（仅留 1% 余量，自然嵌在甲床内）
    const f = 1 - (g.len / 2) / L - 0.01;
    const cx = g.b[0] + dx * f, cy = g.b[1] + dy * f;
    const ang = Math.atan2(dy, dx) * 180 / Math.PI + 90; // 指甲长轴对齐手指方向
    return {
      cx, cy, ang,
      w: g.tw * 1.04, h: g.len,
      body: fingerBody(g.b[0], g.b[1], g.t[0], g.t[1], g.bw, g.tw)
    };
  });
  const palm  = "M522,556 C520,498 574,478 640,478 C706,478 760,498 758,556 C762,632 726,694 640,696 C554,694 526,632 522,556 Z";
  const wrist = "M572,692 C572,726 566,758 640,760 C714,758 708,726 708,692 Z";
  return `
  <g id="reveal-hand" transform="translate(648,540) scale(0.9) translate(-648,-476)">
    <defs>
      <linearGradient id="bna-hand-skin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffead9"/><stop offset=".5" stop-color="#f8c8b0"/><stop offset="1" stop-color="#e3a78b"/>
      </linearGradient>
      <radialGradient id="bna-hand-palm" cx=".5" cy=".32" r=".85">
        <stop offset="0" stop-color="#ffe6d6"/><stop offset=".55" stop-color="#f6c4aa"/><stop offset="1" stop-color="#dc9c7f"/>
      </radialGradient>
      <linearGradient id="bna-hand-side" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#cf8d72" stop-opacity=".5"/>
        <stop offset=".5" stop-color="#ffffff" stop-opacity="0"/>
        <stop offset="1" stop-color="#c5856a" stop-opacity=".45"/>
      </linearGradient>
    </defs>
    <ellipse cx="648" cy="476" rx="392" ry="322" fill="url(#bna-halo)"/>
    <ellipse cx="640" cy="712" rx="190" ry="44" fill="#7b4a6b" opacity=".18" filter="url(#bna-glow)"/>
    <path d="${wrist}" fill="url(#bna-hand-palm)"/>
    ${nails.map(n => `<path d="${n.body}" fill="url(#bna-hand-skin)"/>`).join("")}
    ${nails.map(n => `<path d="${n.body}" fill="url(#bna-hand-side)" opacity=".5"/>`).join("")}
    <path d="${palm}" fill="url(#bna-hand-palm)"/>
    <path d="${palm}" fill="url(#bna-hand-side)" opacity=".5"/>
    <path d="M512,476 C560,448 720,448 770,476" fill="none" stroke="#ffffff" stroke-opacity=".4" stroke-width="4" stroke-linecap="round"/>
    ${nails.map(n => cartoonNail(n.cx, n.cy, n.ang, n.w, n.h, level)).join("")}
  </g>`;
}

/* ============================================================
   完整舞台 SVG
   ============================================================ */
export function stageSVG(level, opts = {}) {
  const step = opts.step || "file";
  const progress = opts.progress || 0;
  return `<svg id="stage-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VB_W} ${VB_H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    ${stageDefs(level, opts)}
    ${frameArt()}
    ${stepDots(step)}
    ${fingerArt(level, opts)}
    ${step === "file" ? fileArt() : ""}
    ${step === "polish" ? brushArt(opts.polishColor || level.polish) : ""}
    ${progressVial(progress, step !== "decor")}
    ${(opts.jewels || []).map(j => placedJewel(j.cat, j.x, j.y, j.size || 70, level.accent)).join("")}
  </svg>`;
}

export function revealSVG(level, opts = {}) {
  return `<svg id="stage-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VB_W} ${VB_H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    ${stageDefs(level, { step: "decor", polishColor: opts.polishColor || level.polish })}
    ${frameArt()}
    ${revealHandArt(level)}
  </svg>`;
}

/* ============================================================
   开屏动画：珠光甲油瓶 + 旋转珍珠环（非静态进度条）
   ============================================================ */
export function loaderSVG() {
  return `<svg class="loader-art" viewBox="0 0 260 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="ld-metal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff2d6"/><stop offset=".45" stop-color="#d9a37a"/><stop offset="1" stop-color="#8d5c3c"/>
      </linearGradient>
      <radialGradient id="ld-pearl" cx=".32" cy=".26" r=".8">
        <stop offset="0" stop-color="#ffffff"/><stop offset=".65" stop-color="#f6e2e8"/><stop offset="1" stop-color="#c9a6b8"/>
      </radialGradient>
      <linearGradient id="ld-liquid" x1="0" y1="0" x2=".6" y2="1">
        <stop offset="0" stop-color="#ffe8f1"/><stop offset=".5" stop-color="#e7a8c4"/><stop offset="1" stop-color="#a85583"/>
      </linearGradient>
    </defs>
    <g class="ld-ring">
      <circle cx="130" cy="130" r="106" fill="none" stroke="url(#ld-metal)" stroke-width="2" stroke-dasharray="3 9"/>
      ${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<g transform="rotate(${a} 130 130)"><ellipse cx="130" cy="24" rx="8" ry="8" fill="url(#ld-pearl)" stroke="url(#ld-metal)" stroke-width="1.6"/></g>`).join("")}
    </g>
    <g class="ld-bottle">
      <path d="M112,72 C112,64 148,64 148,72 L148,88 C148,94 158,100 164,112 C172,128 172,178 166,194 C160,208 100,208 94,194 C88,178 88,128 96,112 C102,100 112,94 112,88 Z" fill="url(#ld-liquid)" stroke="url(#ld-metal)" stroke-width="4"/>
      <path d="M104,120 C100,146 100,176 106,190" fill="none" stroke="#ffffff" stroke-opacity=".62" stroke-width="6" stroke-linecap="round"/>
      <path d="M108,58 C108,50 152,50 152,58 L152,72 C152,78 108,78 108,72 Z" fill="url(#ld-metal)"/>
      <ellipse cx="130" cy="52" rx="16" ry="7" fill="url(#ld-pearl)"/>
    </g>
    <g class="ld-drops">
      <path d="M196,96 C192,106 188,112 196,118 C204,112 200,106 196,96 Z" fill="url(#ld-liquid)"/>
      <path d="M64,150 C60,160 56,166 64,172 C72,166 68,160 64,150 Z" fill="url(#ld-pearl)"/>
      <path d="M190,178 C186,188 182,194 190,200 C198,194 194,188 190,178 Z" fill="url(#ld-liquid)"/>
    </g>
  </svg>`;
}

export default {
  VB_W, VB_H, NAIL_ORIGIN, FILE_TOOL_ORIGIN, nailPath, shade, stageSVG, revealSVG,
  fingerArt, fileArt, brushArt, placedJewel, loaderSVG, progressVial, stepDots
};
