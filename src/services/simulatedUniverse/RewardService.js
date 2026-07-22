/**
 * 模拟宇宙 — 奖励计算 & 位面饰品生成
 */
import { randInt, pickRandom, chance } from '../../utils/random.js';
import { createRelic } from '../../logic/Equipment.js';
import { PLANAR_ORNAMENT_SETS, SU_REWARD_TABLES } from '../../config/simulatedUniverse/rewards.js';
import { getDifficulty, DEFAULT_DIFFICULTY_ID } from '../../config/simulatedUniverse/difficulty.js';

/**
 * 生成位面饰品（orb 或 rope 槽位的遗器）
 * @param {number} worldIndex - 世界索引（影响星级）
 */
export function generatePlanarOrnament(worldIndex = 0) {
  const set = pickRandom(PLANAR_ORNAMENT_SETS);
  const slot = chance(0.5) ? 'orb' : 'rope';
  const stars = worldIndex >= 2 ? (chance(0.6) ? 5 : 4) : worldIndex >= 1 ? (chance(0.4) ? 5 : 4) : (chance(0.15) ? 5 : chance(0.5) ? 4 : 3);
  const relic = createRelic(slot, set.id, stars);
  relic.isPlanar = true;
  relic.planarSetName = set.name;
  return relic;
}

/**
 * 计算节点奖励
 * @param {string} nodeType - battle/elite/boss/event/rest/trade
 * @param {Object} curioEffects - 奇物效果聚合
 * @param {number} worldIndex - 世界索引
 */
export function calculateNodeReward(nodeType, curioEffects = {}, worldIndex = 0, opts = {}) {
  const table = SU_REWARD_TABLES[nodeType];
  if (!table) return { gold: 0, exp: 0, suPoints: 0, items: [] };

  const diff = getDifficulty(opts.difficultyId || DEFAULT_DIFFICULTY_ID);
  const goldBonus = (1 + (curioEffects.goldBonus || 0)) * diff.rewardMult;
  const expBonus = (1 + (curioEffects.expBonus || 0)) * diff.rewardMult;
  const planarChance = (table.planarChance || 0) + (diff.planarDropBonus || 0);

  const gold = table.gold ? Math.floor(randInt(...table.gold) * goldBonus) : 0;
  const exp = table.exp ? Math.floor(randInt(...table.exp) * expBonus) : 0;
  const suPoints = Math.floor((table.suPoints || 0) * diff.suPointMult);
  const items = [];

  if (planarChance > 0 && chance(planarChance)) {
    items.push(generatePlanarOrnament(worldIndex));
  }

  return { gold, exp, suPoints, items };
}

/**
 * 计算通关总奖励
 */
export function calculateClearReward(worldsCleared, bossCleared, curioEffects = {}, opts = {}) {
  const diff = getDifficulty(opts.difficultyId || DEFAULT_DIFFICULTY_ID);
  const rewardMult = diff.rewardMult || 1;
  const base = {
    gold: Math.floor(worldsCleared * 200 * rewardMult),
    exp: Math.floor(worldsCleared * 100 * rewardMult),
    crystals: Math.floor((bossCleared ? 60 : 20) * rewardMult),
    suPoints: Math.floor((bossCleared ? 500 : worldsCleared * 100) * (diff.suPointMult || 1)),
  };
  const goldBonus = 1 + (curioEffects.goldBonus || 0);
  base.gold = Math.floor(base.gold * goldBonus);

  const items = [];
  if (bossCleared) {
    items.push(generatePlanarOrnament(2));
    // 高难度额外多给 1 件位面饰品
    if (diff.planarDropBonus >= 0.2) items.push(generatePlanarOrnament(2));
  }
  return { ...base, items, difficultyId: diff.id };
}
