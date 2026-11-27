/**
 * BLUSH NAIL ATELIER · 域名锁配置（唯一权威来源）
 * ------------------------------------------------------------------
 * 仅 allowedHosts 内的域名（含子域）与本地 file:// 可正常游玩；
 * 其他域名：页面照常加载完成 → 等待 redirectDelayMs（3 秒）→ 跳转 redirectUrl。
 * 通过 SDK.init({ domain: DOMAIN_CONFIG }) 覆盖 SDK 默认配置。
 */
export const DOMAIN_CONFIG = {
  enabled: true,

  allowedHosts: [
    "localhost",
    "127.0.0.1",
    "::1",
    "pipygames.com",
    "www.pipygames.com"
  ],

  redirectUrl: "https://pipygames.com",
  redirectDelayMs: 3000,

  // 本地双击 single.html（file://）调试放行
  allowFileProtocol: true,
  allowIframe: true,
  debug: false
};

export default DOMAIN_CONFIG;
