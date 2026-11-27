/**
 * 珠宝饰品 & UI 图标（全新绘制，无任何几何拼装）
 * ------------------------------------------------------------------
 * 所有造型均由贝塞尔曲线 path + 多层渐变 + 高光 / 投影滤镜构成，
 * 输出为透明背景 SVG（矢量 => 透明通道天然干净、无马赛克噪点）。
 * 每个实例使用唯一 uid，避免同页 12 个托盘图标的渐变 id 冲突。
 */
let SEED = 0;
function uid() { return "bna" + (++SEED); }

function defs(u, tint) {
  return `
  <defs>
    <linearGradient id="${u}-metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff1d2"/><stop offset=".28" stop-color="#e8c79b"/>
      <stop offset=".55" stop-color="#c08a5f"/><stop offset=".78" stop-color="#f6ddb4"/>
      <stop offset="1" stop-color="#9c6844"/>
    </linearGradient>
    <radialGradient id="${u}-pearl" cx=".34" cy=".28" r=".78">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".38" stop-color="#fff6f0"/>
      <stop offset=".72" stop-color="#f0dfe0"/><stop offset="1" stop-color="#cfb2bd"/>
    </radialGradient>
    <radialGradient id="${u}-gem" cx=".32" cy=".24" r=".82">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="${tint || "#f8d5e6"}"/>
      <stop offset=".62" stop-color="#d99ab7"/><stop offset="1" stop-color="#8c486e"/>
    </radialGradient>
    <linearGradient id="${u}-silk" x1="0" y1="0" x2=".9" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".95"/>
      <stop offset=".35" stop-color="${tint || "#f3b9d0"}" stop-opacity=".9"/>
      <stop offset="1" stop-color="#b8608c" stop-opacity=".95"/>
    </linearGradient>
    <linearGradient id="${u}-sheen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".9"/>
      <stop offset=".5" stop-color="#ffffff" stop-opacity=".08"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity=".55"/>
    </linearGradient>
    <filter id="${u}-sh" x="-40%" y="-40%" width="180%" height="180%">
      <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#6b324f" flood-opacity=".42"/>
    </filter>
    <filter id="${u}-glow" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="2.6" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>`;
}

/** 高光弧线（让每个饰品都有珠光反射细节） */
function glint(d, w = 2.6, o = 0.85) {
  return `<path d="${d}" fill="none" stroke="#ffffff" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round"/>`;
}

/* ============================================================
   12 类饰品造型（viewBox 0 0 100 100）
   ============================================================ */
const DRAW = {
  pearls: (u) => `
    <g filter="url(#${u}-sh)">
      <path d="M26,72 C36,86 66,86 78,68" fill="none" stroke="url(#${u}-metal)" stroke-width="5" stroke-linecap="round"/>
      <path d="M24,70 C28,84 40,88 48,78 C40,80 32,76 30,66 Z" fill="url(#${u}-metal)"/>
      <path d="M76,68 C72,82 60,86 52,76 C60,78 68,74 70,64 Z" fill="url(#${u}-metal)"/>
      <path d="M24,52 C20,38 28,26 40,26 C52,26 60,36 58,48 C56,62 44,68 34,64 C28,62 25,58 24,52 Z" fill="url(#${u}-pearl)"/>
      <path d="M46,40 C44,28 54,18 66,20 C78,22 84,34 80,46 C76,58 62,62 54,56 C48,52 47,46 46,40 Z" fill="url(#${u}-pearl)"/>
      <path d="M56,68 C54,58 62,50 72,52 C82,54 86,64 82,72 C78,80 66,82 60,76 Z" fill="url(#${u}-pearl)"/>
      ${glint("M31,36 C27,42 28,50 32,54")}
      ${glint("M54,30 C50,35 51,42 55,46")}
      ${glint("M64,60 C61,64 62,69 66,72", 1.8)}
    </g>`,

  ribbons: (u) => `
    <g filter="url(#${u}-sh)">
      <path d="M48,50 C32,30 12,28 12,44 C12,58 30,64 48,58 Z" fill="url(#${u}-silk)"/>
      <path d="M52,50 C68,30 88,28 88,44 C88,58 70,64 52,58 Z" fill="url(#${u}-silk)"/>
      <path d="M46,56 C36,70 26,80 16,88 C28,90 40,84 52,64 Z" fill="url(#${u}-silk)"/>
      <path d="M54,56 C64,70 74,80 84,88 C72,90 60,84 48,64 Z" fill="url(#${u}-silk)"/>
      <path d="M42,42 C42,34 58,34 58,42 C63,50 58,62 50,62 C42,62 37,50 42,42 Z" fill="url(#${u}-gem)"/>
      <path d="M20,42 C30,40 38,48 46,54" fill="none" stroke="#ffffff" stroke-opacity=".6" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M80,42 C70,40 62,48 54,54" fill="none" stroke="#ffffff" stroke-opacity=".6" stroke-width="2.4" stroke-linecap="round"/>
      ${glint("M45,40 C44,46 46,52 50,55", 2)}
      <path d="M30,74 C26,80 22,84 18,86" fill="none" stroke="url(#${u}-metal)" stroke-width="2" stroke-linecap="round"/>
    </g>`,

  roses: (u) => `
    <g filter="url(#${u}-sh)">
      ${[0, 72, 144, 216, 288].map(a => `
        <g transform="rotate(${a} 50 50)">
          <path d="M50,50 C32,48 24,32 34,22 C46,12 62,18 62,32 C62,42 58,48 50,50 Z" fill="url(#${u}-silk)"/>
          <path d="M38,26 C46,22 54,26 56,34" fill="none" stroke="#fff7fa" stroke-opacity=".65" stroke-width="2" stroke-linecap="round"/>
        </g>`).join("")}
      <path d="M50,50 C40,48 38,38 46,34 C54,30 62,38 58,46 C56,50 53,51 50,50 Z" fill="url(#${u}-gem)"/>
      <path d="M46,42 C50,38 54,40 55,44" fill="none" stroke="#ffffff" stroke-opacity=".8" stroke-width="2" stroke-linecap="round"/>
      <path d="M50,84 C48,72 50,66 50,60" fill="none" stroke="url(#${u}-metal)" stroke-width="3" stroke-linecap="round"/>
      <path d="M50,72 C58,66 66,68 70,74 C62,78 54,78 50,72 Z" fill="url(#${u}-metal)"/>
    </g>`,

  crystals: (u) => `
    <g filter="url(#${u}-sh)">
      <path d="M50,10 C57,10 68,22 76,32 C83,41 78,60 67,76 C59,88 41,88 33,76 C22,60 17,41 24,32 C32,22 43,10 50,10 Z" fill="url(#${u}-gem)"/>
      <path d="M24,34 C38,30 62,30 76,34" fill="none" stroke="#ffffff" stroke-opacity=".72" stroke-width="2.2"/>
      <path d="M33,76 C40,52 44,36 50,10 C56,36 60,52 67,76" fill="none" stroke="#ffffff" stroke-opacity=".36" stroke-width="1.8"/>
      <path d="M24,34 C32,44 38,52 42,60 C46,52 48,42 50,10 C42,22 32,28 24,34 Z" fill="#ffffff" fill-opacity=".22"/>
      ${glint("M35,30 C40,24 44,20 47,16", 2.6)}
      <path d="M50,8 C46,4 54,2 50,8 Z" fill="#ffffff" fill-opacity=".8"/>
    </g>`,

  moons: (u) => `
    <g filter="url(#${u}-sh)">
      <path d="M64,12 C42,16 26,34 28,56 C30,78 48,90 68,88 C54,80 46,66 48,50 C50,34 56,20 64,12 Z" fill="url(#${u}-metal)"/>
      <path d="M60,18 C44,24 34,38 34,54 C34,70 44,82 60,86 C50,76 46,64 48,50 C50,36 54,26 60,18 Z" fill="url(#${u}-sheen)" fill-opacity=".55"/>
      <path d="M76,20 C78,28 82,32 88,34 C82,36 78,40 76,48 C74,40 70,36 64,34 C70,32 74,28 76,20 Z" fill="url(#${u}-pearl)"/>
      <path d="M82,58 C83,62 85,64 88,65 C85,66 83,68 82,72 C81,68 79,66 76,65 C79,64 81,62 82,58 Z" fill="url(#${u}-pearl)"/>
      ${glint("M40,38 C36,46 36,56 40,64", 2)}
    </g>`,

  chains: (u) => `
    <g filter="url(#${u}-sh)">
      <path d="M18,64 C18,46 34,34 48,42 C60,49 56,64 44,66 C34,68 30,58 36,52 C41,47 48,50 48,56"
            fill="none" stroke="url(#${u}-metal)" stroke-width="5" stroke-linecap="round"/>
      <path d="M82,36 C82,54 66,66 52,58 C40,51 44,36 56,34 C66,32 70,42 64,48 C59,53 52,50 52,44"
            fill="none" stroke="url(#${u}-metal)" stroke-width="5" stroke-linecap="round"/>
      <path d="M28,30 C24,24 28,16 36,16 C43,16 47,22 44,28 C41,34 32,35 28,30 Z" fill="url(#${u}-pearl)"/>
      <path d="M72,70 C68,76 72,84 80,84 C87,84 91,78 88,72 C85,66 76,65 72,70 Z" fill="url(#${u}-gem)"/>
      <path d="M48,76 C44,82 48,90 54,90 C60,90 63,85 61,80" fill="none" stroke="url(#${u}-metal)" stroke-width="3.5" stroke-linecap="round"/>
      ${glint("M22,56 C22,48 26,42 32,40", 1.8)}
    </g>`,

  crowns: (u) => `
    <g filter="url(#${u}-sh)">
      <path d="M16,66 C20,48 28,32 34,42 C40,20 50,18 50,38 C56,18 66,20 70,42 C76,32 84,48 86,66 C72,74 30,74 16,66 Z" fill="url(#${u}-metal)"/>
      <path d="M16,66 C34,72 68,72 86,66 L84,76 C68,82 34,82 18,76 Z" fill="url(#${u}-metal)"/>
      <path d="M34,42 C40,32 46,32 50,38 C56,32 62,32 66,42 C58,48 42,48 34,42 Z" fill="#ffffff" fill-opacity=".28"/>
      <path d="M50,56 C45,52 45,45 50,42 C55,45 55,52 50,56 Z" fill="url(#${u}-gem)"/>
      <path d="M34,20 C30,14 38,10 40,16 C42,22 36,25 34,20 Z" fill="url(#${u}-pearl)"/>
      <path d="M66,20 C62,14 70,10 72,16 C74,22 68,25 66,20 Z" fill="url(#${u}-pearl)"/>
      ${glint("M24,60 C26,52 30,46 33,46", 2)}
    </g>`,

  hearts: (u) => `
    <g filter="url(#${u}-sh)">
      <path d="M50,88 C30,72 14,56 16,38 C18,22 36,18 50,34 C64,18 82,22 84,38 C86,56 70,72 50,88 Z" fill="url(#${u}-gem)"/>
      <path d="M16,38 C34,34 66,34 84,38" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="2"/>
      <path d="M50,34 C42,46 40,62 50,88 C60,62 58,46 50,34 Z" fill="#ffffff" fill-opacity=".18"/>
      <path d="M22,36 C24,28 32,24 40,28 C34,30 28,34 26,42 Z" fill="#ffffff" fill-opacity=".4"/>
      ${glint("M26,40 C26,32 32,28 38,28", 2.6)}
      <path d="M50,14 C46,10 54,8 50,14 Z" fill="#ffffff" fill-opacity=".7"/>
    </g>`,

  shells: (u) => `
    <g filter="url(#${u}-sh)">
      <path d="M50,86 C24,80 12,54 20,28 C34,34 42,26 50,14 C58,26 66,34 80,28 C88,54 76,80 50,86 Z" fill="url(#${u}-pearl)"/>
      <path d="M50,84 C46,64 44,44 50,14" fill="none" stroke="#c9a9bd" stroke-opacity=".55" stroke-width="1.6"/>
      <path d="M50,84 C38,66 30,48 26,32" fill="none" stroke="#c9a9bd" stroke-opacity=".45" stroke-width="1.4"/>
      <path d="M50,84 C62,66 70,48 74,32" fill="none" stroke="#c9a9bd" stroke-opacity=".45" stroke-width="1.4"/>
      <path d="M50,84 C30,72 22,58 20,44" fill="none" stroke="#c9a9bd" stroke-opacity=".35" stroke-width="1.2"/>
      <path d="M50,84 C70,72 78,58 80,44" fill="none" stroke="#c9a9bd" stroke-opacity=".35" stroke-width="1.2"/>
      <path d="M22,30 C34,36 42,30 50,18 C58,30 66,36 78,30" fill="none" stroke="url(#${u}-metal)" stroke-width="2.4"/>
      ${glint("M32,40 C30,52 34,64 42,72", 2.4)}
    </g>`,

  starbursts: (u) => `
    <g filter="url(#${u}-glow)">
      <path d="M50,6 C54,28 58,34 78,20 C70,40 70,46 94,50 C70,54 70,60 78,80 C58,66 54,72 50,94 C46,72 42,66 22,80 C30,60 30,54 6,50 C30,46 30,40 22,20 C42,34 46,28 50,6 Z" fill="url(#${u}-metal)"/>
      <path d="M50,24 C52,40 54,44 68,34 C60,48 60,50 76,50 C60,52 60,54 68,68 C54,60 52,62 50,78 C48,62 46,60 32,68 C40,54 40,52 24,50 C40,48 40,46 32,34 C46,44 48,40 50,24 Z" fill="url(#${u}-pearl)"/>
      <path d="M50,42 C48,46 48,48 50,50 C52,48 52,46 50,42 Z" fill="#ffffff"/>
      ${glint("M44,32 C46,38 46,42 44,46", 1.6)}
    </g>`,

  goldleaf: (u) => `
    <g filter="url(#${u}-sh)">
      <path d="M26,24 C42,12 62,18 70,30 C82,42 78,62 64,72 C50,82 30,78 24,62 C18,48 16,32 26,24 Z" fill="url(#${u}-metal)"/>
      <path d="M30,28 C44,22 58,26 64,36 C70,46 66,58 58,66 C46,74 34,68 30,58 C26,48 24,34 30,28 Z" fill="url(#${u}-sheen)" fill-opacity=".5"/>
      <path d="M34,32 C42,44 48,54 58,66" fill="none" stroke="#fff5d8" stroke-opacity=".7" stroke-width="2"/>
      <path d="M40,26 C44,38 52,48 64,54" fill="none" stroke="#8a5a38" stroke-opacity=".4" stroke-width="1.4"/>
      <path d="M22,70 C18,76 20,84 26,88" fill="none" stroke="url(#${u}-metal)" stroke-width="3" stroke-linecap="round"/>
      ${glint("M32,34 C30,42 32,50 36,56", 2.2)}
    </g>`,

  cameo: (u) => `
    <g filter="url(#${u}-sh)">
      <path d="M50,10 C76,10 90,28 90,50 C90,72 76,90 50,90 C24,90 10,72 10,50 C10,28 24,10 50,10 Z" fill="url(#${u}-metal)"/>
      <path d="M50,17 C72,17 83,30 83,50 C83,70 72,83 50,83 C28,83 17,70 17,50 C17,30 28,17 50,17 Z" fill="url(#${u}-pearl)"/>
      <path d="M43,72 C35,66 33,57 36,48 C39,39 47,35 54,38 C58,31 68,33 68,43 C68,49 64,52 61,54 C63,60 59,67 53,69 L53,74 Z" fill="#b98aa2" fill-opacity=".82"/>
      <path d="M40,48 C43,40 51,38 56,42" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M22,34 C28,24 38,20 48,20" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>
      <path d="M50,86 C40,86 32,82 26,76" fill="none" stroke="url(#${u}-metal)" stroke-width="2.4" stroke-linecap="round"/>
    </g>`
};

/** 饰品内部图形（供托盘圆章复用以同一套渐变定义） */
export function decorInner(id, u) {
  return (DRAW[id] || DRAW.pearls)(u);
}

/** 输出一个透明背景的饰品 SVG */
export function decorSVG(id, size = 76, tint) {
  const u = uid();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}" class="jewel-svg" aria-hidden="true">
    ${defs(u, tint)}${decorInner(id, u)}
  </svg>`;
}

/* ============================================================
   UI 图标（成套：玫瑰金立体圆章 + 曲线图标）
   ============================================================ */
const ICON_PATHS = {
  check:   `<path d="M26,52 C34,58 40,66 46,74 C58,58 68,42 76,28" fill="none" stroke="url(#U-metal)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`,
  star:    `<path d="M50,14 C55,36 60,40 82,42 C64,50 60,56 62,80 C52,64 46,62 24,72 C36,54 36,48 28,28 C42,38 46,36 50,14 Z" fill="url(#U-metal)"/>`,
  share:   `<path d="M34,52 C46,46 58,38 70,26 M58,26 L72,24 L70,38" fill="none" stroke="url(#U-metal)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M26,44 C26,34 34,28 44,28 L44,74 C34,74 26,68 26,58 Z" fill="none" stroke="url(#U-metal)" stroke-width="6"/><path d="M62,34 C70,32 76,38 76,50 C76,62 70,68 62,66" fill="none" stroke="url(#U-metal)" stroke-width="6"/>`,
  guide:   `<path d="M34,34 C34,22 44,16 52,16 C62,16 70,24 70,34 C70,44 62,48 58,56 C56,62 56,66 56,70 L46,70 C46,62 46,60 48,54 C50,48 42,46 38,42 C35,39 34,37 34,34 Z" fill="none" stroke="url(#U-metal)" stroke-width="7" stroke-linecap="round"/><path d="M51,84 C47,84 45,81 45,78 C45,75 47,73 51,73 C55,73 57,75 57,78 C57,81 55,84 51,84 Z" fill="url(#U-metal)"/>`,
  home:    `<path d="M20,50 C34,38 44,28 50,20 C56,28 66,38 80,50" fill="none" stroke="url(#U-metal)" stroke-width="7" stroke-linecap="round"/><path d="M28,48 L28,78 C42,82 58,82 72,78 L72,48" fill="none" stroke="url(#U-metal)" stroke-width="7" stroke-linejoin="round"/>`,
  restart: `<path d="M74,42 C70,28 58,20 44,22 C30,24 20,36 22,50" fill="none" stroke="url(#U-metal)" stroke-width="7" stroke-linecap="round"/><path d="M74,26 L76,44 L58,44 Z" fill="url(#U-metal)"/><path d="M26,58 C30,72 42,80 56,78 C70,76 80,64 78,50" fill="none" stroke="url(#U-metal)" stroke-width="7" stroke-linecap="round"/><path d="M26,74 L24,56 L42,56 Z" fill="url(#U-metal)"/>`,
  lock:    `<path d="M34,48 L34,38 C34,26 42,18 50,18 C58,18 66,26 66,38 L66,48" fill="none" stroke="url(#U-metal)" stroke-width="7" stroke-linecap="round"/><path d="M28,48 C28,42 38,40 50,40 C62,40 72,42 72,48 L72,76 C72,82 62,84 50,84 C38,84 28,82 28,76 Z" fill="url(#U-metal)"/>`,
  chevron: `<path d="M36,30 C44,26 58,44 66,50 C58,56 44,74 36,70" fill="none" stroke="url(#U-metal)" stroke-width="8" stroke-linecap="round"/>`,
  close:   `<path d="M30,30 C40,40 60,60 70,70 M70,30 C60,40 40,60 30,70" fill="none" stroke="url(#U-metal)" stroke-width="8" stroke-linecap="round"/>`,
  sound:   `<path d="M24,42 C30,38 36,38 42,42 C48,46 52,46 56,40 L56,64 C52,58 48,58 42,62 C36,66 30,66 24,62 Z" fill="url(#U-metal)"/><path d="M66,36 C74,44 74,60 66,68" fill="none" stroke="url(#U-metal)" stroke-width="6" stroke-linecap="round"/>`,
  link:    `<path d="M42,58 C36,64 36,72 42,78 C48,84 56,84 62,78 L72,68 C78,62 78,54 72,48" fill="none" stroke="url(#U-metal)" stroke-width="7" stroke-linecap="round"/><path d="M58,42 C64,36 64,28 58,22 C52,16 44,16 38,22 L28,32 C22,38 22,46 28,52" fill="none" stroke="url(#U-metal)" stroke-width="7" stroke-linecap="round"/>`,
  gift:    `<path d="M24,44 C24,38 34,36 50,36 C66,36 76,38 76,44 L76,78 C62,82 38,82 24,78 Z" fill="url(#U-metal)"/><path d="M50,36 L50,80" fill="none" stroke="#fff3dc" stroke-width="5"/><path d="M50,36 C40,22 26,22 28,32 C30,40 42,38 50,36 C58,22 72,22 70,32 C68,40 56,38 50,36 Z" fill="url(#U-gem)"/>`
};

export function iconSVG(name, size = 30) {
  const u = uid();
  let d = defs(u, "#f0c6dc").replace(/U-/g, `${u}-`);
  const body = (ICON_PATHS[name] || ICON_PATHS.check).replace(/U-/g, `${u}-`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${d}${body}</svg>`;
}

/** 托盘圆章：珐琅底 + 双层玫瑰金圈 + 珠光高光 + 卷草刻纹 */
export function trayIconSVG(cat, size = 74, active = false) {
  const u = uid();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}" class="tray-medal ${active ? "is-active" : ""}" aria-hidden="true">
    ${defs(u, cat.tint)}
    <path d="M50,3 C76,3 97,24 97,50 C97,76 76,97 50,97 C24,97 3,76 3,50 C3,24 24,3 50,3 Z" fill="url(#${u}-silk)" filter="url(#${u}-sh)"/>
    <path d="M50,8 C73,8 92,27 92,50 C92,73 73,92 50,92 C27,92 8,73 8,50 C8,27 27,8 50,8 Z" fill="none" stroke="url(#${u}-metal)" stroke-width="3.4"/>
    <path d="M50,13 C70,13 87,30 87,50 C87,70 70,87 50,87 C30,87 13,70 13,50 C13,30 30,13 50,13 Z" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="1.4"/>
    <path d="M22,34 C28,22 38,16 50,16" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>
    <path d="M78,66 C72,78 62,84 50,84" fill="none" stroke="#7b4a6b" stroke-opacity=".28" stroke-width="2.4" stroke-linecap="round"/>
    <g transform="translate(11,11) scale(0.78)">${decorInner(cat.id, u)}</g>
  </svg>`;
}

export default { decorSVG, iconSVG, trayIconSVG };
