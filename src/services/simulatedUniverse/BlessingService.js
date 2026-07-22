/**
 * 模拟宇宙 — 祝福管理
 * 负责祝福的选取、获取、聚合效果
 */
import { pickRandom, chance, weightedRandom } from '../../utils/random.js';
import {
  getBlessingsForPath,
  ALL_BLESSINGS,
  BLESSING_TIERS,
} from '../../config/simulatedUniverse/blessings.js';
import { getDifficulty, DEFAULT_DIFFICULTY_ID } from '../../config/simulatedUniverse/difficulty.js';

/**
 * 为玩家生成 3 个祝福选项
 * @param {string} chosenPath - 当前选择的命途
 * @param {string[]} ownedIds - 已拥有的祝福 id
 * @param {Object} curioEffects - 奇物效果聚合
 * @param {Object} [opts]
 * @param {string} [opts.difficultyId]
 */
export function generateBlessingChoices(chosenPath, ownedIds = [], curioEffects = {}, opts = {}) {
  const diff = getDifficulty(opts.difficultyId || DEFAULT_DIFFICULTY_ID);
  const pathRate = 0.50 + (curioEffects.pathBlessingRate || 0);
  const tierUpBonus = (curioEffects.blessingTierUp || 0) + (diff.blessingTierUp || 0);

  const pool = ALL_BLESSINGS.filter(b => !ownedIds.includes(b.id));
  if (pool.length === 0) return [];

  const choices = [];
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    const usePathPool = chance(pathRate);
    let candidate;
    if (usePathPool) {
      const pathPool = pool.filter(b => b.path === chosenPath);
      candidate = pathPool.length > 0 ? pickRandom(pathPool) : pickRandom(pool);
    } else {
      candidate = pickRandom(pool);
    }
    // 档位提升
    if (candidate.tier === BLESSING_TIERS.NORMAL && chance(0.15 + tierUpBonus)) {
      const rarePool = pool.filter(b => b.tier === BLESSING_TIERS.RARE && b.path === candidate.path);
      if (rarePool.length > 0) candidate = pickRandom(rarePool);
    }
    choices.push(candidate);
    const idx = pool.indexOf(candidate);
    if (idx >= 0) pool.splice(idx, 1);
  }
  return choices;
}

/**
 * 聚合所有祝福效果为一个 buffs 对象
 * @param {Array} blessings - 当前 run 拥有的祝福列表
 * @param {number} blessingAmp - 奇物"祝福放大器"加成
 */
export function aggregateBlessingEffects(blessings, blessingAmp = 0) {
  const agg = {};
  const amp = 1 + blessingAmp;
  for (const b of blessings) {
    if (!b.effects) continue;
    for (const [key, val] of Object.entries(b.effects)) {
      if (typeof val === 'number') {
        agg[key] = (agg[key] || 0) + val * amp;
      } else if (typeof val === 'boolean') {
        agg[key] = val;
      }
    }
  }
  return agg;
}

/**
 * 统计各命途祝福数量
 */
export function countBlessingsByPath(blessings) {
  const counts = {};
  for (const b of blessings) {
    counts[b.path] = (counts[b.path] || 0) + 1;
  }
  return counts;
}

/**
 * 获取随机祝福（按类型）
 * @param {'random_normal'|'random_rare'|'path_normal'|'path_rare'|'path_core'} type
 * @param {string} chosenPath
 * @param {string[]} ownedIds
 */
export function getRandomBlessing(type, chosenPath, ownedIds = []) {
  let pool;
  if (type === 'random_normal') {
    pool = ALL_BLESSINGS.filter(b => b.tier === BLESSING_TIERS.NORMAL && !ownedIds.includes(b.id));
  } else if (type === 'random_rare') {
    pool = ALL_BLESSINGS.filter(b => b.tier === BLESSING_TIERS.RARE && !ownedIds.includes(b.id));
  } else if (type === 'path_normal') {
    pool = getBlessingsForPath(chosenPath, BLESSING_TIERS.NORMAL).filter(b => !ownedIds.includes(b.id));
  } else if (type === 'path_rare') {
    pool = getBlessingsForPath(chosenPath, BLESSING_TIERS.RARE).filter(b => !ownedIds.includes(b.id));
  } else if (type === 'path_core') {
    pool = getBlessingsForPath(chosenPath, BLESSING_TIERS.CORE).filter(b => !ownedIds.includes(b.id));
  } else {
    pool = ALL_BLESSINGS.filter(b => !ownedIds.includes(b.id));
  }
  return pool.length > 0 ? pickRandom(pool) : null;
}
