/**
 * 宠物服务 - 喂食、训练、状态更新等
 */

import {
  FEED_FOOD_COST,
  TRAIN_TICKET_COST,
  MOOD,
  INTIMACY_LEVELS,
} from '../config/game.config.js';
import { PET_TEMPLATES } from '../config/pets.config.js';
import { getPathForSpecies, getPathLabel } from '../config/paths.config.js';
import { addExpForPet, calcLevelFromExpForPet } from '../core/experience.js';
import { ResourceService } from './ResourceService.js';
import { todayStr, now } from '../utils/time.js';
import { randInt, chance } from '../utils/random.js';
import { t } from '../i18n/index.js';

export class PetService {
  /**
   * 喂食宠物
   * @returns {{ success, message, expGained, intimacyGained, moodChange }}
   */
  static feed(pet, resources) {
    if (!ResourceService.hasEnough(resources, { food: FEED_FOOD_COST })) {
      return { success: false, message: t('svc.pet.foodInsufficient') };
    }

    const newResources = ResourceService.deduct(resources, { food: FEED_FOOD_COST });

    // 喂食收益
    const expGained = randInt(10, 25);
    const intimacyGained = randInt(2, 5);
    let moodChange = null;

    // 心情变化
    const moodMap = {
      [MOOD.SAD]: MOOD.CALM,
      [MOOD.TIRED]: MOOD.CALM,
      [MOOD.CALM]: chance(0.3) ? MOOD.HAPPY : MOOD.CALM,
      [MOOD.HAPPY]: chance(0.2) ? MOOD.EXCITED : MOOD.HAPPY,
      [MOOD.EXCITED]: MOOD.EXCITED,
    };
    const newMood = moodMap[pet.mood] || pet.mood;
    if (newMood !== pet.mood) moodChange = newMood;

    const { newTotalExp, leveledUp, newLevel } = addExpForPet(pet, expGained);

    const updatedPet = {
      ...pet,
      totalExp: newTotalExp,
      level: newLevel,
      intimacy: (pet.intimacy || 0) + intimacyGained,
      mood: newMood,
      lastInteractAt: now(),
    };

    return {
      success: true,
      message: getFeedMessage(pet),
      expGained,
      intimacyGained,
      moodChange,
      leveledUp,
      newLevel,
      updatedPet,
      newResources,
    };
  }

  /**
   * 训练宠物
   * @returns {{ success, message, expGained, loyaltyChange }}
   */
  static train(pet, resources) {
    // 检查训练券（考虑训练折扣天赋）
    const discountTalent = pet.talents?.find(t => t.id === 'train_discount');
    const discount = discountTalent ? discountTalent.value : 0;
    const ticketCost = Math.max(1, Math.floor(TRAIN_TICKET_COST * (1 - discount)));

    if (!ResourceService.hasEnough(resources, { trainingTickets: ticketCost })) {
      return { success: false, message: t('svc.pet.ticketInsufficient') };
    }

    if (pet.mood === MOOD.TIRED || pet.mood === MOOD.SAD) {
      return {
        success: false,
        message: t('svc.pet.badMoodTrain', { name: pet.name }),
      };
    }

    const newResources = ResourceService.deduct(resources, { trainingTickets: ticketCost });

    // 训练收益（受心情影响）
    const moodMult = pet.mood === MOOD.EXCITED ? 1.3 : pet.mood === MOOD.HAPPY ? 1.1 : 1.0;
    const expGained = Math.floor(randInt(30, 55) * moodMult);
    const intimacyGained = randInt(1, 3);

    // 训练后心情变化（训练消耗心情）
    const moodAfterTrain = {
      [MOOD.EXCITED]: MOOD.HAPPY,
      [MOOD.HAPPY]: chance(0.4) ? MOOD.CALM : MOOD.HAPPY,
      [MOOD.CALM]: chance(0.2) ? MOOD.TIRED : MOOD.CALM,
    };
    const newMood = moodAfterTrain[pet.mood] || pet.mood;

    const { newTotalExp, leveledUp, newLevel } = addExpForPet(pet, expGained);

    const updatedPet = {
      ...pet,
      totalExp: newTotalExp,
      level: newLevel,
      intimacy: (pet.intimacy || 0) + intimacyGained,
      mood: newMood,
      trainingCount: (pet.trainingCount || 0) + 1,
      lastInteractAt: now(),
    };

    return {
      success: true,
      message: getTrainMessage(pet),
      expGained,
      intimacyGained,
      leveledUp,
      newLevel,
      updatedPet,
      newResources,
    };
  }

  /**
   * 更新宠物陪伴天数（每天首次登录时调用）
   */
  static updateCompanionDays(pet, lastLoginDate) {
    const today = todayStr();
    if (lastLoginDate !== today) {
      return {
        ...pet,
        companionDays: (pet.companionDays || 0) + 1,
      };
    }
    return pet;
  }

  /**
   * 获取亲密度等级标签
   */
  static getIntimacyLabel(intimacy) {
    for (const level of INTIMACY_LEVELS) {
      if (intimacy >= level.min && intimacy <= level.max) {
        return level.label;
      }
    }
    return t('svc.pet.defaultIntimacy');
  }

  /**
   * 获取宠物当前等级信息
   */
  static getLevelInfo(pet) {
    return calcLevelFromExpForPet(pet);
  }
}

function getFeedMessage(pet) {
  const template = PET_TEMPLATES[pet.speciesId];
  if (template?.series === 'warp_lane') {
    const pathLabel = getPathLabel(pet.battlePath || template.battlePath || getPathForSpecies(pet.speciesId));
    const keys = ['svc.pet.feed.warp.1', 'svc.pet.feed.warp.2', 'svc.pet.feed.warp.3'];
    return t(keys[Math.floor(Math.random() * keys.length)], { name: pet.name, path: pathLabel });
  }

  const p = pet.personality || 'calm';
  const idx = Math.floor(Math.random() * 2) + 1;
  return t(`svc.pet.feed.${p}.${idx}`, { name: pet.name });
}

function getTrainMessage(pet) {
  const template = PET_TEMPLATES[pet.speciesId];
  if (template?.series === 'warp_lane') {
    const pathLabel = getPathLabel(pet.battlePath || template.battlePath || getPathForSpecies(pet.speciesId));
    const keys = ['svc.pet.train.warp.1', 'svc.pet.train.warp.2', 'svc.pet.train.warp.3'];
    return t(keys[Math.floor(Math.random() * keys.length)], { name: pet.name, path: pathLabel });
  }

  const p = pet.personality || 'calm';
  const idx = Math.floor(Math.random() * 2) + 1;
  return t(`svc.pet.train.${p}.${idx}`, { name: pet.name });
}
