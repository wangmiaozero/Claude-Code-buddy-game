/**
 * 玩家等级经验曲线（与宠物 expToLevel 完全独立）
 *
 * 公式：expToPlayerLevel(L) = floor( 18*(L-1) + 6.5*(L-1)^1.75 )
 * - 前期比宠物曲线更平缓，便于账号等级追赶
 * - 中后期用幂次 1.75 与宠物的 2.45 区隔成长节奏
 */

import { MAX_PLAYER_LEVEL } from '../services/PlayerProgressionConstants.js';

/**
 * 升到指定玩家等级所需的累计总经验
 */
export function expToPlayerLevel(level) {
  if (level <= 1) return 0;
  const n = level - 1;
  return Math.floor(18 * n + 6.5 * Math.pow(n, 1.75));
}

/**
 * 根据总经验值计算玩家当前等级及进度
 */
export function calcPlayerLevelFromTotalExp(totalExp) {
  if (totalExp <= 0) {
    return { level: 1, currentExp: 0, neededExp: expToPlayerLevel(2), progress: 0 };
  }

  let lo = 1, hi = MAX_PLAYER_LEVEL;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (expToPlayerLevel(mid) <= totalExp) lo = mid;
    else hi = mid - 1;
  }

  const level = lo;
  const currentLevelExp = expToPlayerLevel(level);
  const nextLevelExp = level >= MAX_PLAYER_LEVEL ? Infinity : expToPlayerLevel(level + 1);
  const currentExp = totalExp - currentLevelExp;
  const neededExp = level >= MAX_PLAYER_LEVEL ? 0 : nextLevelExp - currentLevelExp;
  const progress = neededExp > 0 ? Math.min(1, currentExp / neededExp) : 1;

  return { level, currentExp, neededExp, progress };
}

/**
 * 添加玩家经验
 */
export function addPlayerExpFromTotal(currentTotalExp, gainedExp) {
  const before = calcPlayerLevelFromTotalExp(currentTotalExp);
  const newTotalExp = currentTotalExp + gainedExp;
  const after = calcPlayerLevelFromTotalExp(newTotalExp);
  return {
    newTotalExp,
    leveledUp: after.level > before.level,
    oldLevel: before.level,
    newLevel: after.level,
  };
}

/**
 * 生成最近若干级的“曲线预览”点（用于数据面板）
 */
export function getPlayerLevelCurvePoints(centerLevel, radius = 3) {
  const lo = Math.max(1, centerLevel - radius);
  const hi = Math.min(MAX_PLAYER_LEVEL, centerLevel + radius);
  const rows = [];
  for (let L = lo; L <= hi; L++) {
    const need = L >= MAX_PLAYER_LEVEL ? 0 : expToPlayerLevel(L + 1) - expToPlayerLevel(L);
    rows.push({ level: L, totalExpAtLevel: expToPlayerLevel(L), expToNext: need });
  }
  return rows;
}
