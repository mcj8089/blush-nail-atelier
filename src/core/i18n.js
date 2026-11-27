/**
 * 国际化：单语言渲染（en / zh）
 * ------------------------------------------------------------------
 * 语言只由 config/game.config.js 的 lang 决定，游戏内没有切换按钮。
 * 任一 key 在当前语言缺失时返回空串而非回退英文，杜绝中英混排；
 * tools/verify.mjs 会校验 en/zh 键集合完全一致。
 */
import { GAME_CONFIG } from "../../config/game.config.js";
import { LOCALES } from "../../config/locales.js";

export const LANG = GAME_CONFIG.lang === "zh" ? "zh" : "en";
export const IS_ZH = LANG === "zh";
const DICT = LOCALES[LANG] || LOCALES.en;

export function t(key) {
  const v = DICT[key];
  if (v === undefined) {
    console.warn("[i18n] missing key:", LANG, key);
    return "";
  }
  return v;
}

export function lvlName(level) { return IS_ZH ? level.nameZh : level.nameEn; }
export function chapterName(level) { return IS_ZH ? level.chapterZh : level.chapterEn; }
export function polishName(level) { return IS_ZH ? level.polishZh : level.polishEn; }
export function categoryName(cat) { return IS_ZH ? cat.zh : cat.en; }
export function shapeName(shape) { return IS_ZH ? shape.zh : shape.en; }

export function levelLabel(level, total) {
  if (IS_ZH) return `第 ${level.id} / ${total} 套`;
  return `Set ${level.id} / ${total}`;
}

export function shareInvite(nickname) {
  const who = nickname && nickname.trim() ? "@" + nickname.trim().replace(/^@+/, "") : "";
  const phrase = IS_ZH ? GAME_CONFIG.meta.titleZh : GAME_CONFIG.meta.title;
  const verb = IS_ZH ? "邀请你来玩" : "invites you to play";
  return who ? `${who} ${verb} ${phrase}` : `${verb} ${phrase}`;
}

export default { t, LANG, IS_ZH };
