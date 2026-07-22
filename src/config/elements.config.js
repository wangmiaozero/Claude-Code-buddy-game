/**
 * 元素系统配置（7 属性 + 旧键兼容）
 */

import { migrateElement, ELEMENT_LABELS_SR7 } from '../core/elementRegistry.js';
import { getLang } from '../i18n/index.js';

export const ELEMENTS = {
  FIRE: 'fire',
  WATER: 'water',
  WIND: 'wind',
  THUNDER: 'thunder',
  LIGHT: 'light',
  DARK: 'dark',
};

/** @deprecated 展示请用 ELEMENT_DISPLAY_NAMES */
export const ELEMENT_NAMES = {
  fire: '火',
  water: '水',
  wind: '风',
  thunder: '雷',
  light: '光',
  dark: '暗',
  physical: '物理',
  ice: '冰',
  quantum: '量子',
  imaginary: '虚数',
};

export const ELEMENT_DISPLAY_NAMES = { ...ELEMENT_NAMES, ...ELEMENT_LABELS_SR7 };

export const ELEMENT_DISPLAY_NAMES_EN = {
  fire: 'Fire',
  water: 'Water',
  wind: 'Wind',
  thunder: 'Lightning',
  light: 'Light',
  dark: 'Dark',
  physical: 'Physical',
  ice: 'Ice',
  quantum: 'Quantum',
  imaginary: 'Imaginary',
};

export function getElementLabel(element) {
  const labelMap = getLang() === 'en' ? ELEMENT_DISPLAY_NAMES_EN : ELEMENT_DISPLAY_NAMES;
  return labelMap[element] || element;
}

export const ELEMENT_COLORS = {
  fire: '#FF4500',
  water: '#1E90FF',
  wind: '#90EE90',
  thunder: '#FFD700',
  light: '#FFFACD',
  dark: '#9400D3',
  physical: '#C0C0C0',
  ice: '#87CEEB',
  quantum: '#E066FF',
  imaginary: '#D4AF37',
};

/**
 * 克制：attacker 对 defender 若属克制链则 1.5x；被克 0.67x
 * 7 属性环：火→风→雷→冰→火；量子↔虚数；物理独立
 */
export const ELEMENT_COUNTER = {
  physical: [],
  fire: ['wind'],
  wind: ['thunder'],
  thunder: ['ice'],
  ice: ['fire'],
  quantum: ['imaginary'],
  imaginary: ['quantum'],
  // 旧键保留
  water: ['fire'],
  light: ['dark'],
  dark: ['light'],
};

/** 计算元素伤害倍率（双方先规范化到 7 属性再判克制） */
export function getElementMultiplier(attackerElement, defenderElement) {
  const a = migrateElement(attackerElement || 'fire');
  const d = migrateElement(defenderElement || 'fire');

  const counters = ELEMENT_COUNTER[a] || [];
  if (counters.includes(d)) return 1.5;

  const defenderCounters = ELEMENT_COUNTER[d] || [];
  if (defenderCounters.includes(a)) return 0.67;

  return 1.0;
}
