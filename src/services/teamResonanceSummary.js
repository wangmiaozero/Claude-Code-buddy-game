/**
 * 编队羁绊 / 共鸣摘要（用于菜单与构筑分析）
 */

import { calcBonds } from './BondService.js';

export function summarizeTeamBonds(teamPets) {
  const { activeBonds, totalBonus } = calcBonds(teamPets || []);
  const tips = [];
  const elCount = new Set((teamPets || []).map(p => p.element)).size;
  if ((teamPets || []).length >= 3 && elCount >= 3) {
    tips.push('元素种类较多，可尝试凑「元素幻彩」或同元素「纯系爆发」。');
  }
  if ((teamPets || []).length < 3) {
    tips.push('编队满员后羁绊与共鸣条目会显著增加，优先补满 4 只。');
  }
  return { activeBonds, totalBonus, tips };
}
