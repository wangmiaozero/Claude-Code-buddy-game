/**
 * 国际化核心模块
 * 提供 t() 翻译函数、setLang/getLang 语言状态管理
 */

import { zh } from './zh.js';
import { en } from './en.js';

const DICTS = { zh, en };
let currentLang = 'zh';

/** 设置当前语言 */
export function setLang(lang) {
  if (DICTS[lang]) currentLang = lang;
}

/** 获取当前语言 */
export function getLang() {
  return currentLang;
}

/** 是否为中文 */
export function isZh() {
  return currentLang === 'zh';
}

/**
 * 翻译函数，支持变量插值
 * @param {string} key - 字典 key，如 'menu.main.exit'
 * @param {Record<string, string|number>} [vars] - 插值变量
 * @returns {string}
 */
export function t(key, vars) {
  const dict = DICTS[currentLang] || DICTS.zh;
  let text = dict[key] ?? DICTS.zh[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}
