/**
 * BLUSH NAIL ATELIER · 全局配置（所有可调参数集中于此）
 * ------------------------------------------------------------------
 * 只放参数，不放逻辑。改这一个文件即可调整语言、配色、判定阈值、
 * 分享平台、引导步骤、甲型 / 饰品类目、音频音量与 50 关章节。
 *
 * 核心循环（严格对齐参考原作，勿改）：
 *   FILE（TAP AND HOLD 打磨 + 右侧竖直进度）
 *     → POLISH（选色 + 涂抹覆盖）
 *     → DECOR（底部类目栏 + 拖放饰品 + 右下绿色确认）
 *     → REVEAL（整手展示 + "Awesome!" + TAP TO CONTINUE）
 *     → 下一关，共 50 关。
 */
export const GAME_CONFIG = {

  /* ======================= 游戏身份 ======================= */
  meta: {
    id: "blush-nail-atelier",
    title: "Blush Nail Atelier",
    titleZh: "绯色美甲工坊",
    version: "1.0.0",
    tagline: "Shape, polish & jewel 50 signature sets",
    taglineZh: "打磨、上色、镶饰，完成 50 套高定美甲",
    brand: "PIPYGAMES.COM",
    gameUrl: "https://pipygames.com/games/blush-nail-atelier",
    shareHashtags: ["NailArt", "BlushNailAtelier", "PipyGames"]
  },

  /* 语言：'en' | 'zh'。默认英文；游戏内不渲染任何语言切换按钮。 */
  lang: "en",

  /* ======================= 三步 + 判定阈值 ======================= */
  steps: {
    order: ["file", "polish", "decor"],
    dots: 3,
    revealDelayMs: 620
  },

  judge: {
    // 打磨：按住累积，松开暂停、不回退；进度 >= 1 进入下一步
    fileProgressMax: 1,
    fileDustPerTick: 3,
    // 上色：网格采样覆盖率，达标即过关；色板选错只影响星级，不阻塞流程
    polishGridCols: 16,
    polishGridRows: 22,
    polishCoverageTarget: 0.90,
    polishBrushRadius: 30,
    // 饰品：落点必须落在指甲路径内，放满 count 个后确认按钮点亮
    decorInsideNailOnly: true,
    decorMinSpacing: 16,
    // 星级：综合「上色匹配 / 落点精度 / 打磨连贯」的准确度
    starThresholds: [0.55, 0.78, 0.93]
  },

  /* ======================= 视觉配色 ======================= */
  palette: {
    blush:      "#f6d9e4",
    rose:       "#e7a8c4",
    deepRose:   "#b8608c",
    roseGold:   "#d9a37a",
    goldLight:  "#f4dcb6",
    pearl:      "#fff8f4",
    lilac:      "#cdb4e8",
    mauve:      "#7b4a6b",
    ink:        "#4a2c40",
    mint:       "#bfe3d8",
    sky:        "#bcd8f2",
    champagne:  "#f0e2c8"
  },

  /* 甲型（全部由有机曲线路径绘制，不使用几何拼装） */
  shapes: [
    { id: "almond",    en: "Almond",    zh: "杏仁甲" },
    { id: "stiletto",  en: "Stiletto",  zh: "尖形甲" },
    { id: "coffin",    en: "Coffin",    zh: "棺形甲" },
    { id: "oval",      en: "Oval",      zh: "椭圆甲" },
    { id: "squoval",   en: "Squoval",   zh: "方圆形" },
    { id: "ballerina", en: "Ballerina", zh: "芭蕾甲" }
  ],

  /* 底部饰品栏：12 个全新绘制的珠宝类目 */
  decorCategories: [
    { id: "pearls",    en: "Pearl Cluster",  zh: "珍珠簇",   tint: "#fff4ee" },
    { id: "ribbons",   en: "Satin Bow",      zh: "缎带结",   tint: "#f3b9d0" },
    { id: "roses",     en: "Enamel Rose",    zh: "珐琅玫瑰", tint: "#e89ab4" },
    { id: "crystals",  en: "Crystal Drop",   zh: "水晶坠",   tint: "#bfe6f2" },
    { id: "moons",     en: "Rose-Gold Moon", zh: "玫瑰金月", tint: "#e9c39c" },
    { id: "chains",    en: "Filigree Chain", zh: "花丝链",   tint: "#e8d3a9" },
    { id: "crowns",    en: "Tiara Crest",    zh: "冠冕纹",   tint: "#f6dca8" },
    { id: "hearts",    en: "Gem Heart",      zh: "心形宝石", tint: "#f19cb9" },
    { id: "shells",    en: "Mother of Pearl",zh: "贝母片",   tint: "#e2dcf3" },
    { id: "starbursts",en: "Star Spark",     zh: "星芒",     tint: "#fff0c9" },
    { id: "goldleaf",  en: "Gold Leaf",      zh: "金箔",     tint: "#e6bd76" },
    { id: "cameo",     en: "Cameo Jewel",    zh: "浮雕宝石", tint: "#bdcfe8" }
  ],

  /* 甲油色板（关卡用色 + 色板随机干扰色） */
  lacquers: [
    "#f7dfe8", "#f2c1d6", "#e89ab7", "#d97fa6", "#c76a95",
    "#f6e3c8", "#efc9a4", "#e8b48f", "#d99a72", "#c6815e",
    "#e5d2f2", "#cdb4e8", "#b595da", "#9a7ac7", "#7f62b0",
    "#cfe9e1", "#a9d9ce", "#83c6b9", "#5fae9f", "#438d80",
    "#cbdff5", "#a8c8ec", "#82aede", "#628fc6", "#3f6fa8",
    "#f3c9cd", "#e89aa0", "#d9737f", "#b9546a", "#8c3c56",
    "#fff6f0", "#f0e0d0", "#d8b9b0", "#a88288", "#6b4a5c"
  ],

  /* ======================= 分享 ======================= */
  share: {
    defaultNickname: "Guest",
    invitePhrase: "invites you to play Blush Nail Atelier",
    invitePhraseZh: "邀请你来玩绯色美甲工坊",
    cardWidth: 1200,
    cardHeight: 675,
    platforms: [
      { id: "facebook",  label: "Facebook",  type: "web"  },
      { id: "x",         label: "X",         type: "web"  },
      { id: "reddit",    label: "Reddit",    type: "web"  },
      { id: "discord",   label: "Discord",   type: "web"  },
      { id: "whatsapp",  label: "WhatsApp",  type: "web"  },
      { id: "telegram",  label: "Telegram",  type: "web"  },
      { id: "linkedin",  label: "LinkedIn",  type: "web"  },
      { id: "youtube",   label: "YouTube",   type: "card" },
      { id: "tiktok",    label: "TikTok",    type: "card" },
      { id: "instagram", label: "Instagram", type: "card" }
    ]
  },

  /* ======================= 首玩引导 ======================= */
  guide: {
    enabled: true,
    storageKey: "bna_guide_done",
    skipLabelKey: "guide_skip",
    steps: ["file_hold", "polish_drag", "decor_place"],
    replayButtonTopRight: true
  },

  /* ======================= 音频 ======================= */
  audio: {
    enabled: true,
    master: 0.65,
    sfx: 0.8,
    music: 0.28,
    files: {
      click:  "assets/audio/click.wav",
      file:   "assets/audio/filing.wav",
      polish: "assets/audio/polish.wav",
      place:  "assets/audio/place.wav",
      sparkle:"assets/audio/sparkle.wav",
      win:    "assets/audio/win.wav",
      open:   "assets/audio/open.wav"
    }
  },

  /* ======================= 存档 ======================= */
  save: {
    key: "bna_save_v1",
    version: 1
  }
};

export default GAME_CONFIG;
