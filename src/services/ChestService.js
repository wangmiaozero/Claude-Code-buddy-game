/**
 * 宝箱服务
 */

import { chance, randInt, weightedRandom } from '../utils/random.js';
import { ResourceService } from './ResourceService.js';

const CHEST_REWARD_POOL = [
  { key: 'gold', range: [120, 260], weight: 34 },
  { key: 'food', range: [3, 8], weight: 16 },
  { key: 'trainingTickets', range: [1, 3], weight: 12 },
  { key: 'crystals', range: [1, 3], weight: 8 },
  { key: 'potions', range: [1, 2], weight: 7 },
  { key: 'skillBooks', range: [1, 1], weight: 7 },
  { key: 'evolutionStones', range: [1, 2], weight: 6 },
  { key: 'lightConeCores', range: [1, 3], weight: 5 },
  { key: 'relicDust', range: [6, 16], weight: 5 },
];

const CHEST_BONUS_POOL = [
  { key: 'gold', range: [50, 120], weight: 30 },
  { key: 'food', range: [1, 3], weight: 10 },
  { key: 'trainingTickets', range: [1, 1], weight: 10 },
  { key: 'crystals', range: [1, 1], weight: 10 },
  { key: 'potions', range: [1, 1], weight: 10 },
  { key: 'skillBooks', range: [1, 1], weight: 8 },
  { key: 'evolutionStones', range: [1, 1], weight: 8 },
  { key: 'lightConeCores', range: [1, 2], weight: 7 },
  { key: 'relicDust', range: [4, 10], weight: 7 },
];

const PRIMARY_ITEMS = CHEST_REWARD_POOL.map(item => item);
const PRIMARY_WEIGHTS = CHEST_REWARD_POOL.map(item => item.weight);
const BONUS_ITEMS = CHEST_BONUS_POOL.map(item => item);
const BONUS_WEIGHTS = CHEST_BONUS_POOL.map(item => item.weight);

function addReward(totalRewards, reward) {
  totalRewards[reward.key] = (totalRewards[reward.key] || 0) + reward.amount;
}

function rollReward(item) {
  return {
    key: item.key,
    amount: randInt(item.range[0], item.range[1]),
  };
}

function openSingleChest() {
  const rewards = {};
  const primary = weightedRandom(PRIMARY_ITEMS, PRIMARY_WEIGHTS);
  addReward(rewards, rollReward(primary));

  if (chance(0.2)) {
    const bonus = weightedRandom(BONUS_ITEMS, BONUS_WEIGHTS);
    addReward(rewards, rollReward(bonus));
  }

  if (chance(0.05)) {
    rewards.mythicFragments = (rewards.mythicFragments || 0) + 1;
  }

  return rewards;
}

export const ChestService = {
  open(resources, count = 1) {
    const chests = resources?.chests || 0;
    const actualCount = Math.max(0, Math.min(count, chests));
    if (actualCount <= 0) {
      return {
        success: false,
        message: '没有可开启的宝箱',
      };
    }

    const totalRewards = {};
    for (let i = 0; i < actualCount; i += 1) {
      const rewards = openSingleChest();
      for (const [key, amount] of Object.entries(rewards)) {
        totalRewards[key] = (totalRewards[key] || 0) + amount;
      }
    }

    const afterOpen = ResourceService.deduct(resources, { chests: actualCount });
    const newResources = ResourceService.add(afterOpen, totalRewards);

    return {
      success: true,
      message: `开启了 ${actualCount} 个宝箱`,
      opened: actualCount,
      rewards: totalRewards,
      newResources,
    };
  },
};
