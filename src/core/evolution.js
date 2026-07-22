/**
 * 进化系统核心逻辑
 */

import { RARITY, EVOLUTION_REQUIREMENTS } from '../config/game.config.js';
import { calcLevelFromExpForPet } from './experience.js';
import { t } from '../i18n/index.js';

const RARITY_ORDER = [
  RARITY.COMMON,
  RARITY.RARE,
  RARITY.SR,
  RARITY.EPIC,
  RARITY.LEGENDARY,
  RARITY.MYTHIC,
];

/**
 * 获取下一个稀有度
 */
export function getNextRarity(currentRarity) {
  const idx = RARITY_ORDER.indexOf(currentRarity);
  if (idx === -1 || idx >= RARITY_ORDER.length - 1) return null;
  return RARITY_ORDER[idx + 1];
}

/**
 * 检查宠物是否满足进化条件
 * @param {object} pet - 宠物数据
 * @returns {{ canEvolve: boolean, missing: string[] }}
 */
export function checkEvolutionRequirements(pet) {
  const nextRarity = getNextRarity(pet.rarity);
  if (!nextRarity) {
    return { canEvolve: false, missing: [t('svc.evolution.maxRarity')] };
  }

  const req = EVOLUTION_REQUIREMENTS[pet.rarity];
  if (!req) return { canEvolve: false, missing: [t('svc.evolution.unknownReq')] };

  const { level } = calcLevelFromExpForPet(pet);
  const missing = [];

  if (level < req.level) missing.push(t('svc.evolution.levelInsufficient', { required: req.level, current: level }));
  if ((pet.intimacy || 0) < req.intimacy) missing.push(t('svc.evolution.intimacyInsufficient', { required: req.intimacy, current: pet.intimacy || 0 }));
  if ((pet.battleCount || 0) < req.battleCount) missing.push(t('svc.evolution.battleInsufficient', { required: req.battleCount, current: pet.battleCount || 0 }));
  if ((pet.trainingCount || 0) < req.trainingCount) missing.push(t('svc.evolution.trainingInsufficient', { required: req.trainingCount, current: pet.trainingCount || 0 }));
  if ((pet.chatCount || 0) < req.chatCount) missing.push(t('svc.evolution.chatInsufficient', { required: req.chatCount, current: pet.chatCount || 0 }));
  if ((pet.companionDays || 0) < req.companionDays) missing.push(t('svc.evolution.companionInsufficient', { required: req.companionDays, current: pet.companionDays || 0 }));
  if ((pet.loyalty || 0) < req.loyalty) missing.push(t('svc.evolution.loyaltyInsufficient', { required: req.loyalty, current: pet.loyalty || 0 }));

  return { canEvolve: missing.length === 0, missing, nextRarity };
}

/**
 * 执行进化，返回更新后的宠物数据
 */
export function evolvePet(pet, template) {
  const { canEvolve, nextRarity } = checkEvolutionRequirements(pet);
  if (!canEvolve) return null;

  return {
    ...pet,
    rarity: nextRarity,
    // 进化后名称变为进化形态名（如果是最终形态）
    evolutionStage: (pet.evolutionStage || 0) + 1,
  };
}
