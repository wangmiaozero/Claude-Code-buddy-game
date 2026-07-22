/**
 * 星铁式 7 属性：物理 / 火 / 冰 / 雷 / 风 / 量子 / 虚数
 * 旧版 6 元素（含水/光/暗）兼容映射，读档时统一迁移。
 */

export const SR7_ELEMENTS = ['physical', 'fire', 'ice', 'thunder', 'wind', 'quantum', 'imaginary'];

/** 旧配置键 → 7 属性规范键 */
export const LEGACY_TO_CANONICAL = {
  fire: 'fire',
  water: 'ice',
  wind: 'wind',
  thunder: 'thunder',
  light: 'quantum',
  dark: 'imaginary',
  physical: 'physical',
  ice: 'ice',
  quantum: 'quantum',
  imaginary: 'imaginary',
};

export const ELEMENT_LABELS_SR7 = {
  physical: '物理',
  fire: '火',
  ice: '冰',
  thunder: '雷',
  wind: '风',
  quantum: '量子',
  imaginary: '虚数',
};

/**
 * @param {string} [raw]
 * @returns {string} 规范键，未知时回退为 fire
 */
export function migrateElement(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return 'fire';
  const k = raw.trim();
  if (SR7_ELEMENTS.includes(k)) return k;
  return LEGACY_TO_CANONICAL[k] || 'fire';
}

export function getElementLabel(el) {
  const c = migrateElement(el);
  return ELEMENT_LABELS_SR7[c] || c;
}
