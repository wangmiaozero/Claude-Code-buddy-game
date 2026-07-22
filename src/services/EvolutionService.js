/**
 * 进化服务
 */

import { checkEvolutionRequirements, getNextRarity, evolvePet } from '../core/evolution.js';
import { getPetRarityDisplayName } from '../utils/petDisplayRarity.js';
import { PET_TEMPLATES } from '../config/pets.config.js';
import { ResourceService } from './ResourceService.js';
import { t } from '../i18n/index.js';

const EVOLUTION_CRYSTAL_COST = {
  common: 0,
  rare: 2,
  sr: 5,
  epic: 10,
  legendary: 20,
};

export class EvolutionService {
  /**
   * 检查进化条件
   */
  static check(pet) {
    return checkEvolutionRequirements(pet);
  }

  /**
   * 执行进化
   * @returns {{ success, message, updatedPet, newResources }}
   */
  static evolve(pet, resources) {
    const { canEvolve, missing, nextRarity } = checkEvolutionRequirements(pet);

    if (!canEvolve) {
      return {
        success: false,
        message: t('svc.evolution.notMet') + '\n' + missing.join('\n'),
      };
    }

    // 检查星琼消耗
    const crystalCost = EVOLUTION_CRYSTAL_COST[pet.rarity] || 0;
    if (crystalCost > 0 && !ResourceService.hasEnough(resources, { crystals: crystalCost })) {
      return {
        success: false,
        message: t('svc.evolution.crystalInsufficient', { cost: crystalCost }),
      };
    }

    const newResources = crystalCost > 0
      ? ResourceService.deduct(resources, { crystals: crystalCost })
      : resources;

    const template = PET_TEMPLATES[pet.speciesId];
    const updatedPet = evolvePet(pet, template);

    if (!updatedPet) {
      return { success: false, message: t('svc.evolution.failed') };
    }

    const oldRarityName = getPetRarityDisplayName(pet);
    const newRarityName = t(`rarity.${nextRarity}`);

    return {
      success: true,
      message: t('svc.evolution.success', { name: pet.name, oldRarity: oldRarityName, newRarity: newRarityName }),
      updatedPet,
      newResources,
      oldRarity: pet.rarity,
      newRarity: nextRarity,
    };
  }

  /**
   * 获取进化所需星琼数量
   */
  static getCrystalCost(rarity) {
    return EVOLUTION_CRYSTAL_COST[rarity] || 0;
  }
}
