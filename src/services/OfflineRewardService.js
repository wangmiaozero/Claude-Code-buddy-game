/**
 * 离线挂机收益服务
 */

import { OFFLINE_REWARD_CAP_HOURS, MOOD_MULTIPLIER } from '../config/game.config.js';
import { hoursBetween, now, formatDuration } from '../utils/time.js';
import { addExpForPet, calcLevelFromExpForPet } from '../core/experience.js';
import { randInt, chance } from '../utils/random.js';
import { calcPlayerOfflineExp } from './PlayerProgressionService.js';

export class OfflineRewardService {
  /** 启动时累计离线时长，避免进入其他菜单后的自动保存覆盖待领取收益。 */
  static collectOfflineTime(saveData, currentTime = now()) {
    const pending = Math.max(0, saveData.offlineRewardMillis || 0);
    const elapsed = saveData.lastExitTime ? Math.max(0, currentTime - saveData.lastExitTime) : 0;
    const offlineRewardMillis = pending + elapsed;
    return { ...saveData, lastExitTime: currentTime, offlineRewardMillis, offlineRewardPending: offlineRewardMillis > 0 };
  }

  /**
   * 计算并结算离线收益
   * @param {object} pet - 宠物数据
   * @param {number} lastExitTime - 上次退出时间戳
   * @returns {{ rewards, updatedPet, offlineHours }}
   */
  static calculate(pet, lastExitTime, currentTime = now()) {
    const offlineMs = Math.max(0, currentTime - lastExitTime);
    const rawHours = offlineMs / (1000 * 60 * 60);

    // 最多结算 OFFLINE_REWARD_CAP_HOURS 小时
    const cappedHours = Math.min(rawHours, OFFLINE_REWARD_CAP_HOURS);

    if (cappedHours < 0.05) {
      // 少于3分钟不结算
      return { rewards: null, updatedPet: pet, offlineHours: rawHours };
    }

    const { level } = calcLevelFromExpForPet(pet);

    // 基础收益（每小时）— 前期加速，让玩家在前100级有充足的成长感
    const baseExpPerHour = 15 + level * 3;
    const baseGoldPerHour = 5 + level;
    const baseFoodPerHour = 0.5;

    // 稀有度加成
    const rarityBonus = { common: 1.0, rare: 1.2, sr: 1.5, epic: 2.0, legendary: 3.0, mythic: 5.0 };
    const rarityMult = rarityBonus[pet.rarity] || 1.0;

    // 心情加成
    const moodMult = MOOD_MULTIPLIER[pet.mood] || 1.0;

    // 天赋加成
    const idleTalent = pet.talents?.find(t => t.id === 'idle_bonus');
    const talentMult = idleTalent ? 1 + idleTalent.value : 1.0;

    const totalMult = rarityMult * moodMult * talentMult;

    // 计算总收益
    const expGained = Math.floor(baseExpPerHour * cappedHours * totalMult);
    const goldGained = Math.floor(baseGoldPerHour * cappedHours * totalMult);
    const foodGained = Math.floor(baseFoodPerHour * cappedHours * totalMult);

    // 低概率掉落材料
    const crystalsGained = chance(cappedHours * 0.05) ? 1 : 0;

    const rewards = {
      exp: expGained,
      playerExp: calcPlayerOfflineExp(expGained),
      gold: goldGained,
      food: foodGained,
      crystals: crystalsGained,
      offlineHours: cappedHours,
      cappedAt: rawHours > OFFLINE_REWARD_CAP_HOURS,
      rawHours,
    };

    // 更新宠物经验
    const { newTotalExp, leveledUp, newLevel } = addExpForPet(pet, expGained);
    const updatedPet = {
      ...pet,
      totalExp: newTotalExp,
      level: newLevel,
    };

    return { rewards, updatedPet, offlineHours: rawHours, leveledUp, newLevel };
  }

  /**
   * 格式化收益展示文本
   */
  static formatRewards(rewards) {
    if (!rewards) return '离线时间太短，没有收益';
    const lines = [
      `离线时长：${formatDuration(rewards.offlineHours * 3600 * 1000)}${rewards.cappedAt ? `（已达上限 ${OFFLINE_REWARD_CAP_HOURS} 小时）` : ''}`,
      `经验：+${rewards.exp}`,
      `开拓者经验：+${rewards.playerExp || 0}`,
      `金币：+${rewards.gold}`,
    ];
    if (rewards.food > 0) lines.push(`食物：+${rewards.food}`);
    if (rewards.crystals > 0) lines.push(`星琼：+${rewards.crystals} ✨`);
    return lines.join('\n');
  }
}
