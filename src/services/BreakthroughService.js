/**
 * 突破与觉醒系统
 *
 * 突破：6阶，每阶提升全属性倍率，消耗突破材料 + Boss徽记
 * 觉醒：需突破3阶+，解锁特殊被动，消耗觉醒核心
 */

import { ResourceService } from './ResourceService.js';

// ── 突破配置 ──────────────────────────────────────────────────────────────────

export const BREAKTHROUGH_STAGES = [
  { stage: 1, statBonus: 0.05, cost: { breakthroughMats: 3,  bossTokens: 5  }, desc: '全属性 +5%'  },
  { stage: 2, statBonus: 0.10, cost: { breakthroughMats: 5,  bossTokens: 10 }, desc: '全属性 +10%' },
  { stage: 3, statBonus: 0.15, cost: { breakthroughMats: 8,  bossTokens: 15 }, desc: '全属性 +15%' },
  { stage: 4, statBonus: 0.20, cost: { breakthroughMats: 12, bossTokens: 25 }, desc: '全属性 +20%' },
  { stage: 5, statBonus: 0.25, cost: { breakthroughMats: 20, bossTokens: 40 }, desc: '全属性 +25%' },
  { stage: 6, statBonus: 0.30, cost: { breakthroughMats: 30, bossTokens: 60 }, desc: '全属性 +30%' },
];

// ── 觉醒被动池 ────────────────────────────────────────────────────────────────

export const AWAKENING_PASSIVES = [
  {
    id: 'battle_shield',
    name: '战意护盾',
    desc: '战斗开始时获得最大HP 15% 的护盾',
    condition: '突破3阶 + 当前宠物装备5星遗器',
  },
  {
    id: 'crit_lifesteal',
    name: '暴击汲取',
    desc: '暴击时回复造成伤害的 8% 为HP',
    condition: '突破3阶 + 当前宠物装备光锥叠影2阶以上',
  },
  {
    id: 'boss_slayer',
    name: '讨伐者',
    desc: '对Boss伤害额外 +20%',
    condition: '突破4阶 + 累计击败等级Boss 5次',
  },
  {
    id: 'chain_momentum',
    name: '连战势头',
    desc: '连续战斗每场额外 +3% 攻击力（最高 +30%）',
    condition: '突破4阶 + 累计连战胜利 10 场',
  },
];

// ── 突破逻辑 ──────────────────────────────────────────────────────────────────

export function getBreakthroughInfo(pet) {
  const stage = pet.breakthroughStage || 0;
  const current = BREAKTHROUGH_STAGES.find(s => s.stage === stage) || null;
  const next = BREAKTHROUGH_STAGES.find(s => s.stage === stage + 1) || null;
  return { stage, current, next, maxStage: BREAKTHROUGH_STAGES.length };
}

export function breakthrough(pet, resources) {
  const { stage, next } = getBreakthroughInfo(pet);
  if (!next) return { success: false, message: '已达最高突破阶段' };
  if (!ResourceService.hasEnough(resources, next.cost)) {
    return { success: false, message: `材料不足：${buildShortageMsg(resources, next.cost)}` };
  }
  return {
    success: true,
    updatedPet: { ...pet, breakthroughStage: stage + 1 },
    newResources: ResourceService.deduct(resources, next.cost),
    newStage: stage + 1,
    message: `突破成功！${pet.name} 达到突破 ${stage + 1} 阶，${next.desc}`,
  };
}

export function getBreakthroughBonus(pet) {
  const stage = pet.breakthroughStage || 0;
  const config = BREAKTHROUGH_STAGES.find(s => s.stage === stage);
  return config ? config.statBonus : 0;
}

// ── 觉醒逻辑 ──────────────────────────────────────────────────────────────────

/**
 * 获取当前宠物已装备的遗器实体列表（只认已装备，不扫全库存）
 */
function getEquippedRelicEntities(pet, inventory) {
  if (!pet.equippedRelics || !inventory?.relics) return [];
  return Object.values(pet.equippedRelics)
    .filter(Boolean)
    .map(id => inventory.relics.find(r => r.id === id))
    .filter(Boolean);
}

/**
 * 获取当前宠物已装备的光锥实体
 */
function getEquippedLightConeEntity(pet, inventory) {
  if (!pet.equippedLightCone || !inventory?.lightCones) return null;
  return inventory.lightCones.find(lc => lc.id === pet.equippedLightCone) || null;
}

/**
 * 检查觉醒前置条件
 * @param {object} pet
 * @param {object} inventory
 * @param {object} [stats] - { levelBossWins, chainWins }
 */
export function checkAwakeningCondition(pet, inventory, stats = {}) {
  const stage = pet.breakthroughStage || 0;
  if (stage < 3) return { eligible: false, reason: '需要突破3阶以上', availablePassives: [] };
  if (pet.awakeningPassive) return { eligible: false, reason: '已觉醒', availablePassives: [] };

  const equippedRelics = getEquippedRelicEntities(pet, inventory);
  const equippedLC = getEquippedLightConeEntity(pet, inventory);

  const has5StarRelic = equippedRelics.some(r => r.stars === 5);
  const hasHighLC = equippedLC !== null && equippedLC.superimposition >= 2;
  const levelBossWins = stats.levelBossWins || 0;
  const chainWins = stats.chainWins || 0;

  const availablePassives = AWAKENING_PASSIVES.filter(p => {
    if (p.id === 'battle_shield')  return has5StarRelic;
    if (p.id === 'crit_lifesteal') return hasHighLC;
    if (p.id === 'boss_slayer')    return stage >= 4 && levelBossWins >= 5;
    if (p.id === 'chain_momentum') return stage >= 4 && chainWins >= 10;
    return false;
  });

  if (availablePassives.length === 0) {
    const missing = [];
    if (!has5StarRelic) missing.push('当前宠物需装备5星遗器（战意护盾）');
    if (!hasHighLC)     missing.push('当前宠物需装备叠影2阶以上光锥（暴击汲取）');
    if (stage >= 4) {
      if (levelBossWins < 5)  missing.push(`累计击败等级Boss ${levelBossWins}/5 次（讨伐者）`);
      if (chainWins < 10)     missing.push(`累计连战胜利 ${chainWins}/10 场（连战势头）`);
    } else {
      missing.push('突破4阶以上可解锁更多被动（讨伐者/连战势头）');
    }
    return { eligible: false, reason: missing.join('；'), availablePassives: [] };
  }

  return { eligible: true, reason: '', availablePassives };
}

/**
 * 执行觉醒
 */
export function awaken(pet, resources, inventory, stats = {}) {
  const check = checkAwakeningCondition(pet, inventory, stats);
  if (!check.eligible) return { success: false, message: check.reason };

  const cost = { awakeningCores: 1 };
  if (!ResourceService.hasEnough(resources, cost)) {
    return { success: false, message: '觉醒核心不足（需要1个）' };
  }

  const candidates = check.availablePassives;
  const passive = candidates[Math.floor(Math.random() * candidates.length)];
  return {
    success: true,
    updatedPet: { ...pet, awakeningPassive: passive.id },
    newResources: ResourceService.deduct(resources, cost),
    passive,
    message: `觉醒成功！${pet.name} 获得被动「${passive.name}」`,
  };
}

export function getAwakeningPassive(pet) {
  if (!pet.awakeningPassive) return null;
  return AWAKENING_PASSIVES.find(p => p.id === pet.awakeningPassive) || null;
}

// ── 工具 ──────────────────────────────────────────────────────────────────────

function buildShortageMsg(resources, cost) {
  const labels = { breakthroughMats: '突破材料', bossTokens: 'Boss徽记', awakeningCores: '觉醒核心' };
  return Object.entries(cost)
    .filter(([k, v]) => (resources[k] || 0) < v)
    .map(([k, v]) => `${labels[k] || k} 需要${v}，当前${resources[k] || 0}`)
    .join('，');
}
