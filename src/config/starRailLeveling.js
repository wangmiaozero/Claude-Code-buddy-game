/**
 * 星铁式等级结构（v1.0.47+）：宠物/光锥 1–80，晋阶节点 20/30/40/50/60/70；遗器按稀有度上限强化
 */

/** 宠物 / 光锥等级上限 */
export const PET_LC_MAX_LEVEL = 80;

/** breakthroughStage 0..6 → 当前可达最高等级（晋阶前最高 20，满晋阶 80） */
export const PET_LEVEL_CAP_BY_STAGE = [20, 30, 40, 50, 60, 70, 80];

/** 与星铁一致的晋阶节点（达到该级后需晋阶才能继续升） */
export const ASCENSION_REQUIRED_AT_LEVEL = [20, 30, 40, 50, 60, 70];

export function getMaxPetOrLcLevel(breakthroughStage) {
  const s = Math.min(6, Math.max(0, breakthroughStage | 0));
  return PET_LEVEL_CAP_BY_STAGE[s];
}

/** 遗器最大强化等级（+0 起步，每 3 级副词条成长） */
export const RELIC_MAX_LEVEL_BY_STARS = {
  2: 6,
  3: 9,
  4: 12,
  5: 15,
};

export function getRelicMaxLevel(stars) {
  return RELIC_MAX_LEVEL_BY_STARS[Math.min(5, Math.max(2, stars))] ?? 15;
}

/**
 * 升到 level 所需的累计经验（Lv.1 为 0）
 * 推断：平滑幂曲线，满 80 约 48 万累计（可调）
 */
export function expToPetLevel(level) {
  if (level <= 1) return 0;
  const L = Math.min(PET_LC_MAX_LEVEL, Math.max(2, level));
  const n = L - 1;
  return Math.floor(12 * n + 4.2 * Math.pow(n, 1.92));
}

export function expForNextPetLevel(currentLevel) {
  if (currentLevel >= PET_LC_MAX_LEVEL) return Infinity;
  return expToPetLevel(currentLevel + 1) - expToPetLevel(currentLevel);
}

/**
 * 根据总经验得到等级（先按经验算理论等级，再按晋阶上限截断）
 */
export function calcPetLevelFromExp(totalExp, breakthroughStage = 6) {
  const cap = getMaxPetOrLcLevel(breakthroughStage);
  if (totalExp <= 0) {
    const needed = expForNextPetLevel(1);
    return { level: 1, currentExp: 0, neededExp: needed, progress: 0 };
  }
  let lo = 1;
  let hi = PET_LC_MAX_LEVEL;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (expToPetLevel(mid) <= totalExp) lo = mid;
    else hi = mid - 1;
  }
  let level = lo;
  if (level > cap) level = cap;
  const curFloor = expToPetLevel(level);
  const nextCeil = level >= cap ? Infinity : expToPetLevel(level + 1);
  const currentExp = totalExp - curFloor;
  const neededExp = level >= cap ? 0 : nextCeil - curFloor;
  const progress = neededExp > 0 ? Math.min(1, currentExp / neededExp) : 1;
  return { level, currentExp, neededExp, progress };
}

export function addPetExp(currentTotalExp, gainedExp, breakthroughStage = 6) {
  const before = calcPetLevelFromExp(currentTotalExp, breakthroughStage);
  const newTotalExp = currentTotalExp + gainedExp;
  const after = calcPetLevelFromExp(newTotalExp, breakthroughStage);
  return {
    newTotalExp,
    leveledUp: after.level > before.level,
    oldLevel: before.level,
    newLevel: after.level,
  };
}

/** 光锥：与宠物共用累计经验曲线与晋阶档位 */
export const expToLcLevel = expToPetLevel;
export const calcLcLevelFromExp = calcPetLevelFromExp;

/** 光锥每级消耗（推断）：遗器尘埃 + 信用点，随稀有度与等级略增 */
export function calcLcLevelUpCost(lc, fromLevel, toLevel) {
  const stars = lc.stars || 3;
  const dustBase = { 3: 4, 4: 8, 5: 12 };
  const goldBase = { 3: 200, 4: 400, 5: 800 };
  let dust = 0;
  let gold = 0;
  for (let lv = fromLevel + 1; lv <= toLevel; lv++) {
    const tier = Math.ceil(lv / 10);
    dust += (dustBase[stars] || 4) * tier;
    gold += (goldBase[stars] || 200) * tier;
  }
  return { relicDust: dust, gold };
}
