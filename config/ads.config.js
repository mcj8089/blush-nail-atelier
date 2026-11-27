/**
 * BLUSH NAIL ATELIER · 广告位配置
 * ------------------------------------------------------------------
 * 线上 SDK：https://pipygames.com/sdk/pipysdk.min.js（本地 src/sdk 为源码兜底）
 * 未配置广告账号时 enabled:false，所有调用自动降级为「不发广告、不阻塞、不报错」。
 * 与本作流程的映射：
 *   stageClear   —— 每 N 关揭幕后插屏
 *   doubleStars  —— 结算页激励视频，本关星级 ×2
 *   unlockDecor  —— 激励视频，提前解锁高定饰品组
 *   gameOver     —— 本作无失败态，保留接口占位
 */
export const ADS_CONFIG = {
  enabled: false,
  provider: "mock",
  testMode: true,

  global: {
    pauseGameDuringAd: true,
    muteAudioDuringAd: true,
    fillTimeoutMs: 9000,
    simulateMs: 1300
  },

  placements: {
    stageClear:  { enabled: true,  id: "blushnail_clear",  everyN: 4 },
    doubleStars: { enabled: true,  id: "blushnail_double" },
    unlockDecor: { enabled: true,  id: "blushnail_unlock" },
    revive:      { enabled: false, id: "blushnail_revive" },
    gameOver:    { enabled: false, id: "blushnail_over" }
  },

  mockText: "A little sparkle break…",
  mockTextZh: "稍等，珠光加载中…"
};

export default ADS_CONFIG;
